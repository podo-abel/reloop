<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminOrderTest extends TestCase
{
    use RefreshDatabase;

    private function order(string $number, string $buyerName, OrderStatus $status = OrderStatus::Pending): Order
    {
        $listing = Listing::factory()->approved()->create(['title' => "Item of {$number}"]);

        $order = new Order([
            'order_number' => $number,
            'buyer_id' => User::factory()->create(['name' => $buyerName])->id,
            'seller_id' => $listing->seller_id,
            'total' => 5000,
        ]);
        $order->status = $status;
        $order->save();
        $order->items()->create(['listing_id' => $listing->id, 'title' => $listing->title, 'price' => 5000, 'quantity' => 1]);

        return $order;
    }

    public function test_only_admins_can_see_all_orders(): void
    {
        $this->getJson('/api/admin/orders')->assertUnauthorized();

        foreach ([User::factory()->create(), User::factory()->worker()->create()] as $user) {
            $this->actingAs($user)->getJson('/api/admin/orders')->assertForbidden();
        }
    }

    public function test_orders_can_be_searched_and_filtered(): void
    {
        $this->order('RL-2027-000001', 'Meron Alemu', OrderStatus::Completed);

        // An online order that is not paid yet. Buyer and seller don't see it, the admin does.
        $online = $this->order('RL-2027-000002', 'Yonas Bekele');
        $online->payment()->associate(Payment::create([
            'tx_ref' => 'RLP-TEST', 'buyer_id' => $online->buyer_id, 'amount' => 5000, 'commission' => 50,
        ]));
        $online->save();

        $this->actingAs(User::factory()->admin()->create());

        $this->getJson('/api/admin/orders')
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.order_number', 'RL-2027-000002')
            ->assertJsonPath('data.0.payment.status', 'pending')
            ->assertJsonPath('data.0.payment.commission', 50)
            ->assertJsonPath('data.1.payment', null);

        $firstNumber = fn (string $query) => $this->getJson('/api/admin/orders?'.$query)
            ->assertJsonCount(1, 'data')
            ->json('data.0.order_number');

        $this->assertSame('RL-2027-000001', $firstNumber('q=meron alemu'));
        $this->assertSame('RL-2027-000002', $firstNumber('q=000002'));
        $this->assertSame('RL-2027-000001', $firstNumber('status=completed'));
        $this->assertSame('RL-2027-000002', $firstNumber('payment=online'));
        $this->assertSame('RL-2027-000001', $firstNumber('payment=in_person'));

        $this->getJson('/api/admin/orders?payment=cash')->assertJsonValidationErrors('payment');
    }
}
