<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Category;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class AdminStatisticsTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $buyer;

    private Listing $listing;

    protected function setUp(): void
    {
        parent::setUp();

        // People and listings from long ago, so they are in none of the periods.
        $this->travelTo('2020-01-01 09:00:00');

        $electronics = Category::factory()->create(['name' => 'Electronics']);
        $phones = Category::factory()->create(['name' => 'Phones', 'parent_id' => $electronics->id]);

        $this->admin = User::factory()->admin()->create();
        $this->buyer = User::factory()->create();
        $this->listing = Listing::factory()->approved()->create(['category_id' => $phones->id]);

        $this->travelTo('2027-03-15 09:00:00');
    }

    private function order(int $total, OrderStatus $status, ?string $soldAt = null, ?Payment $payment = null): Order
    {
        $order = new Order([
            'order_number' => fake()->unique()->uuid(),
            'buyer_id' => $this->buyer->id,
            'seller_id' => $this->listing->seller_id,
            'total' => $total,
        ]);
        $order->status = $status;
        $order->sold_at = $soldAt ? Carbon::parse($soldAt) : null;
        $order->payment()->associate($payment);
        $order->save();
        $order->items()->create(['listing_id' => $this->listing->id, 'title' => 'Phone', 'price' => $total, 'quantity' => 1]);

        return $order;
    }

    private function payment(int $amount, PaymentStatus $status, ?string $paidAt = null): Payment
    {
        $payment = new Payment([
            'tx_ref' => fake()->unique()->numerify('RLP-########'),
            'buyer_id' => $this->buyer->id,
            'amount' => $amount,
            'commission' => intdiv($amount, 100),
        ]);
        $payment->status = $status;
        $payment->paid_at = $paidAt ? Carbon::parse($paidAt) : null;
        $payment->save();

        return $payment;
    }

    private function statistics(string $period = '30d'): array
    {
        return $this->actingAs($this->admin)
            ->getJson("/api/admin/statistics?period={$period}")
            ->assertOk()
            ->json('data');
    }

    public function test_only_admins_can_see_statistics(): void
    {
        $this->getJson('/api/admin/statistics')->assertUnauthorized();
        $this->actingAs($this->buyer)->getJson('/api/admin/statistics')->assertForbidden();
        $this->actingAs(User::factory()->worker()->create())->getJson('/api/admin/statistics')->assertForbidden();
        $this->actingAs($this->admin)->getJson('/api/admin/statistics?period=1y')->assertJsonValidationErrors('period');
    }

    public function test_only_real_sales_are_counted(): void
    {
        $this->order(1000, OrderStatus::Confirmed, '2027-03-10 10:00:00');
        $this->order(2000, OrderStatus::Confirmed, null, $this->payment(2000, PaymentStatus::Paid, '2027-03-12 10:00:00'));

        // The buyer said "I received it", but the seller never marked it as sold.
        $this->order(400, OrderStatus::Completed);

        // None of these are sales.
        $this->order(9000, OrderStatus::Pending);
        $this->order(9000, OrderStatus::Cancelled, '2027-03-10 10:00:00');
        $this->order(9000, OrderStatus::Pending, null, $this->payment(9000, PaymentStatus::Pending));

        $data = $this->statistics();

        $this->assertSame(3400, $data['totals']['sales_amount']['now']);
        $this->assertSame(3, $data['totals']['sales']['now']);
        $this->assertSame(20, $data['totals']['commission']['now']);

        $days = collect($data['series'])->keyBy('date');
        $this->assertCount(30, $days);
        $this->assertSame(1000, $days['2027-03-10']['sales_amount']);
        $this->assertSame(20, $days['2027-03-12']['commission']);
        $this->assertSame(400, $days['2027-03-15']['sales_amount']);
        $this->assertSame(0, $days['2027-03-11']['sales']);

        $this->assertSame([['name' => 'Electronics', 'amount' => 3400, 'items' => 3]], $data['categories']);
    }

    public function test_it_compares_with_the_same_time_before(): void
    {
        $this->order(1000, OrderStatus::Confirmed, '2027-03-01 10:00:00');
        $this->order(500, OrderStatus::Confirmed, '2027-02-01 10:00:00');

        $this->assertSame(['now' => 1000, 'before' => 500], $this->statistics()['totals']['sales_amount']);

        // March of last year, but later in the month than today, so it is not compared.
        $this->order(70, OrderStatus::Confirmed, '2026-03-10 10:00:00');
        $this->order(800, OrderStatus::Confirmed, '2026-03-20 10:00:00');

        $year = $this->statistics('12m');
        $this->assertSame(['now' => 1500, 'before' => 70], $year['totals']['sales_amount']);
        $this->assertCount(12, $year['series']);
        $this->assertSame('2026-04-01', $year['series'][0]['date']);
        $this->assertSame('2027-03-01', $year['series'][11]['date']);
        $this->assertSame(1000, $year['series'][11]['sales_amount']);
    }

    public function test_days_follow_ethiopian_time(): void
    {
        // 22:30 in UTC is already 01:30 the next day in Addis Ababa.
        $this->order(1000, OrderStatus::Confirmed, '2027-03-09 22:30:00');

        $days = collect($this->statistics()['series'])->keyBy('date');

        $this->assertSame(0, $days['2027-03-09']['sales']);
        $this->assertSame(1, $days['2027-03-10']['sales']);
    }

    public function test_new_customers_and_listings_leave_out_staff_and_drafts(): void
    {
        $seller = User::factory()->create();
        User::factory()->worker()->create();
        Listing::factory()->for($seller, 'seller')->create();
        Listing::factory()->for($seller, 'seller')->pending()->create(['submitted_at' => '2027-03-13 09:00:00']);

        $data = $this->statistics();

        $this->assertSame(1, $data['totals']['customers']['now']);
        $this->assertSame(1, $data['totals']['listings']['now']);
        $this->assertSame(1, $data['review']['waiting']);
        $this->assertStringStartsWith('2027-03-13T09:00:00', $data['review']['oldest_submitted_at']);
    }
}
