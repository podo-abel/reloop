<?php

namespace Tests\Feature;

use App\Enums\ListingStatus;
use App\Enums\OrderStatus;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\Order;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SaleTest extends TestCase
{
    use RefreshDatabase;

    private User $seller;

    private User $buyer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seller = User::factory()->create();
        $this->buyer = User::factory()->create();
    }

    private function chat(array $listing = []): Conversation
    {
        $listing = Listing::factory()->approved()->create(['seller_id' => $this->seller->id, 'price' => 5000, ...$listing]);

        return Conversation::create([
            'listing_id' => $listing->id,
            'buyer_id' => $this->buyer->id,
            'seller_id' => $this->seller->id,
            'last_message_at' => now(),
        ]);
    }

    private function sell(Conversation $chat, int $price = 4500, int $quantity = 1)
    {
        return $this->actingAs($this->seller)
            ->postJson("/api/conversations/{$chat->id}/sale", ['price' => $price, 'quantity' => $quantity]);
    }

    public function test_seller_can_mark_an_item_as_sold_at_the_agreed_price(): void
    {
        $chat = $this->chat();

        $this->sell($chat)
            ->assertCreated()
            ->assertJsonPath('data.listing.status', 'sold')
            ->assertJsonPath('data.sale.total', 4500)
            ->assertJsonPath('data.sale.can_undo', true);

        $order = Order::sole();
        $this->assertSame(OrderStatus::Confirmed, $order->status);
        $this->assertSame($this->buyer->id, $order->buyer_id);
        $this->assertStringStartsWith('RL-', $order->order_number);

        // The asking price stays as it was. Only the sale has the agreed price.
        $this->assertSame(5000, $chat->listing->fresh()->price);
        $this->assertDatabaseHas('activity_logs', ['action' => 'listing.sold', 'user_id' => $this->seller->id]);
    }

    public function test_a_sold_item_leaves_search_and_carts(): void
    {
        $chat = $this->chat();
        $other = User::factory()->create();
        $other->cartItems()->create(['listing_id' => $chat->listing_id, 'quantity' => 1]);
        $this->buyer->cartItems()->create(['listing_id' => $chat->listing_id, 'quantity' => 1]);

        $this->sell($chat)->assertCreated();

        $this->getJson('/api/listings')->assertJsonCount(0, 'data');
        $this->assertSame(0, $this->buyer->cartItems()->count());
        $this->actingAs($other)->postJson('/api/checkout', ['seller_id' => $this->seller->id, 'payment_method' => 'in_person'])
            ->assertStatus(422)
            ->assertJsonPath('message', 'Your cart is empty.');
    }

    public function test_selling_some_units_keeps_the_rest_on_sale(): void
    {
        $chat = $this->chat(['quantity' => 4]);

        $this->sell($chat, 1000, 3)
            ->assertCreated()
            ->assertJsonPath('data.sale.total', 3000)
            ->assertJsonPath('data.listing.status', 'approved')
            ->assertJsonPath('data.listing.quantity', 1);
    }

    public function test_seller_cannot_sell_more_than_they_have(): void
    {
        $chat = $this->chat(['quantity' => 2]);

        $this->sell($chat, 1000, 3)->assertStatus(422);

        $this->assertSame(0, Order::count());
        $this->assertSame(2, $chat->listing->fresh()->quantity);
    }

    public function test_price_and_quantity_are_checked(): void
    {
        $this->sell($this->chat(), 0, 0)->assertJsonValidationErrors(['price', 'quantity']);
    }

    public function test_an_item_cannot_be_sold_twice(): void
    {
        $chat = $this->chat();

        $this->sell($chat)->assertCreated();
        $this->sell($chat)->assertStatus(409);

        $this->assertSame(1, Order::count());
    }

    public function test_only_the_seller_can_mark_or_undo_a_sale(): void
    {
        $chat = $this->chat();
        $url = "/api/conversations/{$chat->id}/sale";
        $data = ['price' => 4500, 'quantity' => 1];

        foreach ([$this->buyer, User::factory()->create(), User::factory()->worker()->create()] as $user) {
            $this->actingAs($user)->postJson($url, $data)->assertForbidden();
        }

        $this->sell($chat)->assertCreated();

        $this->actingAs($this->buyer)->deleteJson($url.'/'.Order::sole()->id)->assertForbidden();
    }

    public function test_undo_cancels_the_sale_and_puts_the_item_back(): void
    {
        $chat = $this->chat(['quantity' => 2]);
        $this->sell($chat, 1000, 2)->assertCreated();
        $url = "/api/conversations/{$chat->id}/sale/".Order::sole()->id;

        $this->actingAs($this->seller)->deleteJson($url)
            ->assertOk()
            ->assertJsonPath('data.listing.status', 'approved')
            ->assertJsonPath('data.listing.quantity', 2)
            ->assertJsonPath('data.sale', null);

        $this->assertSame(OrderStatus::Cancelled, Order::sole()->status);
        $this->assertDatabaseHas('activity_logs', ['action' => 'listing.sale_undone']);

        // Pressing undo again must not add the units a second time.
        $this->deleteJson($url)->assertStatus(409);
        $this->assertSame(2, $chat->listing->fresh()->quantity);
    }

    public function test_undo_does_not_bring_back_a_removed_listing(): void
    {
        $chat = $this->chat();
        $this->sell($chat)->assertCreated();

        $listing = $chat->listing->fresh();
        $listing->status = ListingStatus::Removed;
        $listing->save();

        $this->deleteJson("/api/conversations/{$chat->id}/sale/".Order::sole()->id)
            ->assertOk()
            ->assertJsonPath('data.listing.status', 'removed');
    }

    public function test_a_completed_sale_cannot_be_undone(): void
    {
        $chat = $this->chat();
        $this->sell($chat)->assertCreated();

        $order = Order::sole();
        $order->status = OrderStatus::Completed;
        $order->save();

        $this->deleteJson("/api/conversations/{$chat->id}/sale/{$order->id}")->assertStatus(409);
    }

    public function test_an_order_from_another_chat_cannot_be_undone_here(): void
    {
        $chat = $this->chat();
        $otherChat = $this->chat();
        $this->sell($chat)->assertCreated();

        $this->deleteJson("/api/conversations/{$otherChat->id}/sale/".Order::sole()->id)->assertNotFound();
    }

    public function test_an_in_person_order_from_the_cart_is_used_for_the_sale(): void
    {
        $chat = $this->chat();
        $this->buyer->cartItems()->create(['listing_id' => $chat->listing_id, 'quantity' => 1]);
        $this->actingAs($this->buyer)
            ->postJson('/api/checkout', ['seller_id' => $this->seller->id, 'payment_method' => 'in_person'])
            ->assertSuccessful();

        $this->sell($chat)->assertCreated();

        $order = Order::sole();
        $this->assertSame(OrderStatus::Confirmed, $order->status);
        $this->assertSame(4500, $order->total);
        $this->assertSame(4500, $order->items()->sole()->price);
    }
}
