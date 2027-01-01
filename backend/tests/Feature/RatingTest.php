<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

// From an in-person order to "sold", "I received it", and the rating.
class RatingTest extends TestCase
{
    use RefreshDatabase;

    private User $seller;

    private User $buyer;

    private Listing $listing;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seller = User::factory()->create(['name' => 'Hanna Tesfaye']);
        $this->buyer = User::factory()->create(['name' => 'Meron Alemu']);
        $this->listing = Listing::factory()->approved()->create(['seller_id' => $this->seller->id, 'price' => 1000, 'quantity' => 3]);
    }

    private function order(OrderStatus $status = OrderStatus::Pending, int $quantity = 1): Order
    {
        $order = new Order([
            'order_number' => 'RL-TEST-'.Order::count(),
            'buyer_id' => $this->buyer->id,
            'seller_id' => $this->seller->id,
            'total' => 1000 * $quantity,
        ]);
        $order->status = $status;
        $order->save();
        $order->items()->create(['listing_id' => $this->listing->id, 'title' => 'Chair', 'price' => 1000, 'quantity' => $quantity]);

        return $order;
    }

    private function rate(Order $order, int $stars = 5, ?string $comment = 'Great seller')
    {
        return $this->actingAs($this->buyer)->putJson("/api/orders/{$order->id}/rating", ['stars' => $stars, 'comment' => $comment]);
    }

    public function test_seller_can_mark_an_in_person_order_as_sold_and_undo_it(): void
    {
        $order = $this->order(quantity: 3);

        $this->actingAs($this->seller)->getJson('/api/orders?as=selling')->assertJsonPath('data.0.can_mark_sold', true);

        $this->postJson("/api/orders/{$order->id}/sale")
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.can_mark_sold', false)
            ->assertJsonPath('data.can_undo_sale', true);

        $this->assertSame('sold', $this->listing->fresh()->status->value);
        $this->postJson("/api/orders/{$order->id}/sale")->assertStatus(409);

        $this->deleteJson("/api/orders/{$order->id}/sale")->assertOk()->assertJsonPath('data.status', 'cancelled');

        $this->assertSame('approved', $this->listing->fresh()->status->value);
        $this->assertSame(3, $this->listing->fresh()->quantity);
    }

    public function test_an_order_is_not_sold_when_one_of_its_items_is_gone(): void
    {
        $order = $this->order();
        $gone = Listing::factory()->create(['seller_id' => $this->seller->id]);
        $order->items()->create(['listing_id' => $gone->id, 'title' => 'Table', 'price' => 1000, 'quantity' => 1]);

        $this->actingAs($this->seller)->postJson("/api/orders/{$order->id}/sale")->assertStatus(409);

        // Nothing was taken from the first item either.
        $this->assertSame(3, $this->listing->fresh()->quantity);
        $this->assertSame(OrderStatus::Pending, $order->fresh()->status);
    }

    public function test_each_step_belongs_to_the_right_person(): void
    {
        $order = $this->order();
        $stranger = User::factory()->create();

        $this->actingAs($this->buyer)->postJson("/api/orders/{$order->id}/sale")->assertForbidden();
        $this->actingAs($this->seller)->postJson("/api/orders/{$order->id}/received")->assertForbidden();
        $this->actingAs($this->seller)->putJson("/api/orders/{$order->id}/rating", ['stars' => 5])->assertForbidden();

        $this->actingAs($stranger)->postJson("/api/orders/{$order->id}/sale")->assertForbidden();
        $this->actingAs($stranger)->deleteJson("/api/orders/{$order->id}/sale")->assertForbidden();
        $this->actingAs($stranger)->postJson("/api/orders/{$order->id}/received")->assertForbidden();
        $this->actingAs($stranger)->putJson("/api/orders/{$order->id}/rating", ['stars' => 5])->assertForbidden();

        $worker = User::factory()->worker()->create();
        $this->actingAs($worker)->putJson("/api/orders/{$order->id}/rating", ['stars' => 5])->assertForbidden();
    }

    public function test_buyer_confirms_receipt_and_then_rates(): void
    {
        $order = $this->order(OrderStatus::Confirmed);

        $this->rate($order)->assertStatus(409);

        $this->postJson("/api/orders/{$order->id}/received")
            ->assertOk()
            ->assertJsonPath('data.status', 'completed')
            ->assertJsonPath('data.can_rate', true);

        $this->rate($order, 4)->assertOk()->assertJsonPath('data.rating.stars', 4);

        $this->assertDatabaseHas('activity_logs', ['action' => 'order.received']);
        $this->assertDatabaseHas('activity_logs', ['action' => 'rating.created']);

        // The sale is final now.
        $this->actingAs($this->seller)->deleteJson("/api/orders/{$order->id}/sale")->assertStatus(409);
    }

    public function test_seller_can_still_mark_as_sold_after_the_buyer_confirmed(): void
    {
        $order = $this->order();
        $this->actingAs($this->buyer)->postJson("/api/orders/{$order->id}/received")->assertOk();

        // The buyer's click does not touch the seller's stock.
        $this->assertSame(3, $this->listing->fresh()->quantity);

        $this->actingAs($this->seller)->postJson("/api/orders/{$order->id}/sale")
            ->assertOk()
            ->assertJsonPath('data.status', 'completed');
        $this->assertSame(2, $this->listing->fresh()->quantity);

        $this->postJson("/api/orders/{$order->id}/sale")->assertStatus(409);
    }

    public function test_the_chat_uses_an_order_the_buyer_already_confirmed(): void
    {
        $order = $this->order(OrderStatus::Completed);
        $chat = Conversation::create([
            'listing_id' => $this->listing->id, 'buyer_id' => $this->buyer->id, 'seller_id' => $this->seller->id,
        ]);

        $this->actingAs($this->seller)
            ->postJson("/api/conversations/{$chat->id}/sale", ['price' => 900, 'quantity' => 1])
            ->assertCreated()
            ->assertJsonPath('data.sale.id', $order->id)
            ->assertJsonPath('data.sale.can_undo', false);
    }

    public function test_cancelled_and_unpaid_online_orders_cannot_be_received(): void
    {
        $cancelled = $this->order(OrderStatus::Cancelled);

        $unpaid = $this->order();
        $payment = Payment::create(['tx_ref' => 'RLP-TEST', 'buyer_id' => $this->buyer->id, 'amount' => 1000, 'commission' => 10]);
        $unpaid->payment()->associate($payment);
        $unpaid->save();

        $this->actingAs($this->buyer);
        $this->postJson("/api/orders/{$cancelled->id}/received")->assertStatus(409);
        $this->postJson("/api/orders/{$unpaid->id}/received")->assertStatus(409);
    }

    public function test_a_paid_online_order_can_be_received_but_not_marked_as_sold(): void
    {
        $order = $this->order(OrderStatus::Confirmed);
        $payment = Payment::create(['tx_ref' => 'RLP-TEST', 'buyer_id' => $this->buyer->id, 'amount' => 1000, 'commission' => 10]);
        $payment->status = PaymentStatus::Paid;
        $payment->save();
        $order->payment()->associate($payment);
        $order->save();

        // The units were taken at checkout, and the money was already paid.
        $this->actingAs($this->seller)->postJson("/api/orders/{$order->id}/sale")->assertStatus(409);
        $this->deleteJson("/api/orders/{$order->id}/sale")->assertStatus(409);

        $this->actingAs($this->buyer)->postJson("/api/orders/{$order->id}/received")->assertOk();
    }

    public function test_a_rating_can_be_changed_for_seven_days(): void
    {
        $order = $this->order(OrderStatus::Completed);
        $this->rate($order, 2, null)->assertOk();

        $this->travel(6)->days();
        $this->rate($order, 5)->assertOk()->assertJsonPath('data.rating.stars', 5);
        $this->assertDatabaseCount('ratings', 1);

        $this->travel(2)->days();
        $this->rate($order, 1)->assertStatus(409);
        $this->getJson('/api/orders')->assertJsonPath('data.0.can_rate', false);
        $this->assertDatabaseHas('ratings', ['stars' => 5]);
    }

    public function test_stars_and_comment_are_checked(): void
    {
        $order = $this->order(OrderStatus::Completed);

        $this->rate($order, 0)->assertJsonValidationErrors('stars');
        $this->rate($order, 6)->assertJsonValidationErrors('stars');
        $this->rate($order, 5, str_repeat('a', 501))->assertJsonValidationErrors('comment');
    }

    public function test_seller_can_reply_once(): void
    {
        $order = $this->order(OrderStatus::Completed);
        $ratingId = $this->rate($order)->json('data.rating.id');
        $url = "/api/ratings/{$ratingId}/reply";

        $this->postJson($url, ['reply' => 'Hello'])->assertForbidden();

        $this->actingAs($this->seller)->postJson($url, ['reply' => ''])->assertJsonValidationErrors('reply');
        $this->postJson($url, ['reply' => 'Thank you'])->assertOk()->assertJsonPath('data.rating.reply', 'Thank you');
        $this->postJson($url, ['reply' => 'Changed'])->assertStatus(409);
    }

    public function test_ratings_are_public_without_private_details(): void
    {
        $this->rate($this->order(OrderStatus::Completed), 5);
        $this->rate($this->order(OrderStatus::Completed), 4);
        $this->app['auth']->forgetGuards();

        $this->getJson("/api/sellers/{$this->seller->id}")
            ->assertOk()
            ->assertJsonPath('data.rating.average', 4.5)
            ->assertJsonPath('data.rating.count', 2)
            ->assertJsonMissingPath('data.email')
            ->assertJsonMissingPath('data.phone');

        $this->getJson("/api/sellers/{$this->seller->id}/ratings")
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.stars', 4)
            ->assertJsonPath('data.0.buyer_name', 'Meron');

        // The same numbers are on the product cards and the product page.
        $this->getJson('/api/listings')->assertJsonPath('data.0.seller.rating.average', 4.5);
        $this->getJson("/api/listings/{$this->listing->id}")->assertJsonPath('data.seller.rating.count', 2);
    }

    public function test_seller_page_shows_only_that_sellers_items(): void
    {
        Listing::factory()->approved()->create();

        $this->getJson("/api/sellers/{$this->seller->id}")->assertJsonPath('data.rating', null);
        $this->getJson("/api/listings?seller={$this->seller->id}")
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $this->listing->id);
    }

    public function test_buyers_staff_and_suspended_people_have_no_seller_page(): void
    {
        $suspended = User::factory()->suspended()->create();
        Listing::factory()->approved()->create(['seller_id' => $suspended->id]);

        foreach ([$this->buyer, User::factory()->admin()->create(), $suspended] as $person) {
            $this->getJson("/api/sellers/{$person->id}")->assertNotFound();
        }
    }
}
