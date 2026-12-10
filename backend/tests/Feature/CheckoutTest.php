<?php

namespace Tests\Feature;

use App\Enums\ListingStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

// Chapa is never called for real in tests. Http::fake answers instead.
class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    private const INITIALIZE = 'api.chapa.co/v1/transaction/initialize';

    private const VERIFY = 'api.chapa.co/v1/transaction/verify/*';

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.chapa.secret_key' => 'CHASECK_TEST-not-a-real-key']);
    }

    public function test_online_checkout_pays_one_seller_and_splits_off_the_commission(): void
    {
        $this->fakeChapa();
        $buyer = User::factory()->create(['phone' => '+251911223344']);
        $seller = $this->sellerWithPayout();
        $chairs = Listing::factory()->approved()->create(['seller_id' => $seller->id, 'price' => 3500, 'quantity' => 4]);
        $lamp = Listing::factory()->approved()->create(['seller_id' => $seller->id, 'price' => 9050]);
        $otherSellersCamera = Listing::factory()->approved()->create(['price' => 20000]);
        $buyer->cartItems()->create(['listing_id' => $chairs->id, 'quantity' => 3]);
        $buyer->cartItems()->create(['listing_id' => $lamp->id, 'quantity' => 1]);
        $buyer->cartItems()->create(['listing_id' => $otherSellersCamera->id, 'quantity' => 1]);

        $response = $this->actingAs($buyer)->postJson('/api/checkout', $this->onlineFor($seller))
            ->assertCreated()
            ->assertJsonPath('data.checkout_url', 'https://checkout.chapa.co/checkout/payment/test');

        // Only this seller's items: 3 x 3,500 + 9,050 = 19,550 Birr. 1% of it is 196 Birr.
        $payment = Payment::firstOrFail();
        $this->assertSame($response->json('data.tx_ref'), $payment->tx_ref);
        $this->assertSame(19550, $payment->amount);
        $this->assertSame(196, $payment->commission);
        $this->assertSame(PaymentStatus::Pending, $payment->status);

        $this->assertSame(1, Order::count());
        $this->assertSame($seller->id, Order::first()->seller_id);
        $this->assertMatchesRegularExpression('/^RL-\d{4}-\d{6}$/', Order::first()->order_number);

        // The units are held for the buyer. The lamp was the last one, so it is sold.
        // The other seller's camera is untouched and still in the cart.
        $this->assertSame(1, $chairs->fresh()->quantity);
        $this->assertSame(ListingStatus::Sold, $lamp->fresh()->status);
        $this->assertSame(1, $otherSellersCamera->fresh()->quantity);
        $this->assertSame(3, $buyer->cartItems()->count());

        // The money goes to the seller's subaccount, and Chapa keeps 1% for Reloop.
        Http::assertSent(fn (Request $request) => $request->url() === 'https://'.self::INITIALIZE
            && $request->hasHeader('Authorization', 'Bearer CHASECK_TEST-not-a-real-key')
            && $request['amount'] === '19550'
            && $request['currency'] === 'ETB'
            && $request['tx_ref'] === $payment->tx_ref
            && $request['phone_number'] === '0911223344'
            && $request['subaccounts']['id'] === $seller->chapa_subaccount_id
            && $request['subaccounts']['split_type'] === 'percentage'
            && $request['subaccounts']['split_value'] == 0.01
            && str_ends_with($request['return_url'], '/checkout/return?tx_ref='.$payment->tx_ref));
    }

    public function test_a_seller_without_payout_details_cannot_be_paid_online(): void
    {
        $this->fakeChapa();
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $buyer->cartItems()->create(['listing_id' => $listing->id]);

        $this->actingAs($buyer)->postJson('/api/checkout', $this->onlineFor($listing->seller))->assertStatus(422);

        $this->assertSame(0, Order::count());
        Http::assertNothingSent();
    }

    public function test_pay_in_person_places_the_order_without_chapa_and_holds_nothing(): void
    {
        $this->fakeChapa();
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['price' => 4000]);
        $otherSellersItem = Listing::factory()->approved()->create();
        $buyer->cartItems()->create(['listing_id' => $listing->id]);
        $buyer->cartItems()->create(['listing_id' => $otherSellersItem->id]);

        $this->actingAs($buyer)->postJson('/api/checkout', [
            'seller_id' => $listing->seller_id,
            'payment_method' => 'in_person',
            'note' => 'I can meet in Bole on Saturday.',
        ])->assertCreated()->assertJsonPath('data.order_number', fn ($number) => str_starts_with($number, 'RL-'));

        $order = Order::firstOrFail();
        $this->assertNull($order->payment_id);
        $this->assertSame(4000, $order->total);
        $this->assertSame('I can meet in Bole on Saturday.', $order->buyer_note);

        // Still for sale until the seller marks it sold after the meeting.
        $this->assertSame(ListingStatus::Approved, $listing->fresh()->status);

        // Only this seller's item left the cart.
        $this->assertSame([$otherSellersItem->id], $buyer->cartItems()->pluck('listing_id')->all());
        Http::assertNothingSent();
    }

    public function test_buyer_and_seller_see_the_order_and_the_seller_sees_the_commission(): void
    {
        [$buyer, $payment, $listing] = $this->startCheckout();

        // Not in the lists until it is paid.
        $this->actingAs($buyer)->getJson('/api/orders?as=buying')->assertJsonCount(0, 'data');

        $this->fakeChapa(verify: $this->chapaResult($payment, 'success'));
        $this->actingAs($buyer)->getJson("/api/payments/{$payment->tx_ref}");

        $this->actingAs($buyer)->getJson('/api/orders?as=buying')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.payment_method', 'online')
            ->assertJsonPath('data.0.payment_status', 'paid');

        // 5,000 Birr: Reloop keeps 50, the seller receives 4,950.
        $this->actingAs($listing->seller)->getJson('/api/orders?as=selling')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.commission', 50)
            ->assertJsonPath('data.0.seller_receives', 4950)
            ->assertJsonPath('data.0.buyer.name', $buyer->name)
            ->assertJsonMissingPath('data.0.buyer.email');

        // Someone else sees nothing.
        $this->actingAs(User::factory()->create())->getJson('/api/orders?as=selling')->assertJsonCount(0, 'data');
    }

    public function test_a_paid_payment_confirms_the_orders_and_empties_the_cart(): void
    {
        [$buyer, $payment] = $this->startCheckout();
        $this->fakeChapa(verify: $this->chapaResult($payment, 'success'));

        $this->actingAs($buyer)->getJson("/api/payments/{$payment->tx_ref}")
            ->assertOk()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.orders.0.status', 'confirmed');

        $payment->refresh();
        $this->assertSame(PaymentStatus::Paid, $payment->status);
        $this->assertSame('APtest123', $payment->chapa_reference);
        $this->assertSame(0, $buyer->cartItems()->count());
    }

    public function test_a_failed_payment_cancels_the_orders_and_puts_the_items_back_on_sale(): void
    {
        [$buyer, $payment, $listing] = $this->startCheckout();
        $this->assertSame(ListingStatus::Sold, $listing->fresh()->status);
        $this->fakeChapa(verify: $this->chapaResult($payment, 'failed'));

        $this->actingAs($buyer)->getJson("/api/payments/{$payment->tx_ref}")
            ->assertJsonPath('data.status', 'failed');

        $this->assertSame(OrderStatus::Cancelled, $payment->orders()->first()->status);
        $this->assertSame(ListingStatus::Approved, $listing->fresh()->status);
        $this->assertSame(1, $listing->fresh()->quantity);

        // The cart is kept, so the buyer can try again.
        $this->assertSame(1, $buyer->cartItems()->count());
    }

    public function test_a_payment_for_the_wrong_amount_is_not_accepted(): void
    {
        [$buyer, $payment] = $this->startCheckout();
        $this->fakeChapa(verify: ['amount' => 1] + $this->chapaResult($payment, 'success'));

        $this->actingAs($buyer)->getJson("/api/payments/{$payment->tx_ref}")
            ->assertJsonPath('data.status', 'pending');
    }

    public function test_the_callback_is_not_trusted_and_chapa_is_asked_instead(): void
    {
        [, $payment] = $this->startCheckout();

        // Someone calls the callback saying "success", but Chapa says it is not paid.
        $this->fakeChapa(verify: null);
        $this->getJson("/api/payments/chapa/callback?trx_ref={$payment->tx_ref}&status=success")->assertOk();
        $this->assertSame(PaymentStatus::Pending, $payment->fresh()->status);

        // Chapa calls it for real after the payment.
        $this->fakeChapa(verify: $this->chapaResult($payment, 'success'));
        $this->postJson('/api/payments/chapa/callback', ['tx_ref' => $payment->tx_ref, 'status' => 'success'])->assertOk();
        $this->assertSame(PaymentStatus::Paid, $payment->fresh()->status);
    }

    public function test_buyers_cannot_see_other_peoples_payments(): void
    {
        [, $payment] = $this->startCheckout();

        $this->actingAs(User::factory()->create())->getJson("/api/payments/{$payment->tx_ref}")->assertNotFound();
    }

    public function test_nothing_is_saved_when_chapa_refuses_the_payment(): void
    {
        Http::fake([self::INITIALIZE => Http::response(['message' => 'Invalid API Key', 'status' => 'failed'], 401)]);
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['seller_id' => $this->sellerWithPayout()->id]);
        $buyer->cartItems()->create(['listing_id' => $listing->id]);

        $this->actingAs($buyer)->postJson('/api/checkout', $this->onlineFor($listing->seller))->assertStatus(503);

        $this->assertSame(0, Payment::count());
        $this->assertSame(0, Order::count());
        $this->assertSame(ListingStatus::Approved, $listing->fresh()->status);
        $this->assertSame(1, $listing->fresh()->quantity);
    }

    public function test_checkout_stops_when_the_seller_has_fewer_left_than_the_cart_asks_for(): void
    {
        $this->fakeChapa();
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['seller_id' => $this->sellerWithPayout()->id, 'quantity' => 3]);
        $buyer->cartItems()->create(['listing_id' => $listing->id, 'quantity' => 3]);
        $listing->update(['quantity' => 2]);

        $this->actingAs($buyer)->postJson('/api/checkout', $this->onlineFor($listing->seller))->assertStatus(422);
        $this->assertSame(0, Order::count());
    }

    public function test_an_empty_cart_cannot_be_checked_out(): void
    {
        $this->fakeChapa();

        $this->actingAs(User::factory()->create())
            ->postJson('/api/checkout', $this->onlineFor($this->sellerWithPayout()))
            ->assertStatus(422);
        Http::assertNothingSent();
    }

    public function test_staff_cannot_check_out(): void
    {
        $this->actingAs(User::factory()->worker()->create())
            ->postJson('/api/checkout', $this->onlineFor($this->sellerWithPayout()))
            ->assertForbidden();
    }

    public function test_unpaid_checkouts_give_their_items_back_after_a_while(): void
    {
        [, $payment, $listing] = $this->startCheckout();
        $this->fakeChapa(verify: null);

        // Still within the time limit: nothing happens.
        $this->artisan('payments:expire')->assertSuccessful();
        $this->assertSame(PaymentStatus::Pending, $payment->fresh()->status);

        $this->travel(31)->minutes();
        $this->artisan('payments:expire')->assertSuccessful();

        $this->assertSame(PaymentStatus::Failed, $payment->fresh()->status);
        $this->assertSame(ListingStatus::Approved, $listing->fresh()->status);
    }

    public function test_an_old_checkout_that_was_paid_is_not_given_back(): void
    {
        [, $payment, $listing] = $this->startCheckout();
        $this->fakeChapa(verify: $this->chapaResult($payment, 'success'));

        $this->travel(31)->minutes();
        $this->artisan('payments:expire')->assertSuccessful();

        $this->assertSame(PaymentStatus::Paid, $payment->fresh()->status);
        $this->assertSame(ListingStatus::Sold, $listing->fresh()->status);
    }

    // A buyer who checked out one item and has not paid yet.
    private function startCheckout(): array
    {
        $this->fakeChapa();
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['seller_id' => $this->sellerWithPayout()->id, 'price' => 5000]);
        $buyer->cartItems()->create(['listing_id' => $listing->id]);

        $this->actingAs($buyer)->postJson('/api/checkout', $this->onlineFor($listing->seller))->assertCreated();

        return [$buyer, Payment::firstOrFail(), $listing];
    }

    // A seller who added where to receive online payments.
    private function sellerWithPayout(): User
    {
        $seller = User::factory()->create();
        $seller->chapa_subaccount_id = 'sub-seller-'.$seller->id;
        $seller->save();

        return $seller;
    }

    private function onlineFor(User $seller): array
    {
        return ['seller_id' => $seller->id, 'payment_method' => 'online'];
    }

    // $verify is what Chapa answers about a payment. null means "not paid yet" (404).
    private function fakeChapa(?array $verify = null): void
    {
        // Start from a clean fake, so a test can change Chapa's answer halfway.
        $this->app->forgetInstance(Factory::class);
        Http::clearResolvedInstances();

        Http::fake([
            self::INITIALIZE => Http::response([
                'message' => 'Hosted Link',
                'status' => 'success',
                'data' => ['checkout_url' => 'https://checkout.chapa.co/checkout/payment/test'],
            ]),
            self::VERIFY => $verify
                ? Http::response(['message' => 'Payment details', 'status' => 'success', 'data' => $verify])
                : Http::response(['message' => 'Payment not paid yet', 'status' => 'failed', 'data' => null], 404),
        ]);
    }

    private function chapaResult(Payment $payment, string $status): array
    {
        return [
            'tx_ref' => $payment->tx_ref,
            'amount' => $payment->amount.'.00',
            'currency' => 'ETB',
            'status' => $status,
            'reference' => 'APtest123',
            'method' => 'telebirr',
            'mode' => 'test',
        ];
    }
}
