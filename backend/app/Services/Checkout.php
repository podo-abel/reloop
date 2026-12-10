<?php

namespace App\Services;

use App\Enums\ListingStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Exceptions\ChapaException;
use App\Models\Listing;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

// Turns one seller's items in the cart into an order, paid online through Chapa
// or in person when the buyer meets the seller. It also settles online payments
// once Chapa says they were paid or failed.
//
// Online, the items are held for the buyer while they pay, so two people cannot pay
// for the last chair. If the payment fails or is never finished, they go back on sale.
class Checkout
{
    public function __construct(private Chapa $chapa) {}

    // Pay now with telebirr, CBE Birr, M-Pesa or a card. Chapa sends the money
    // straight to the seller and keeps Reloop's commission.
    // Returns the payment with the Chapa page to send the buyer to.
    public function startOnline(User $buyer, User $seller, ?string $note = null): Payment
    {
        if (! $seller->acceptsOnlinePayment()) {
            abort(422, __('This seller does not take online payments yet. Choose to pay in person.'));
        }

        return DB::transaction(function () use ($buyer, $seller, $note) {
            [$lines, $listings] = $this->lockCartLines($buyer, $seller);

            $amount = $this->total($lines, $listings);

            $payment = Payment::create([
                'tx_ref' => 'RLP-'.Str::ulid(),
                'buyer_id' => $buyer->id,
                'amount' => $amount,
                'commission' => $this->commission($amount),
            ]);

            $order = $this->createOrder($buyer, $seller, $lines, $listings, $note);
            $order->payment()->associate($payment);
            $order->save();

            // Hold the units for this buyer. The last one makes the listing sold.
            foreach ($lines as $line) {
                $listing = $listings[$line->listing_id];
                $listing->quantity -= $line->quantity;

                if ($listing->quantity === 0) {
                    $listing->status = ListingStatus::Sold;
                }

                $listing->save();
            }

            // If Chapa refuses, the exception undoes everything above.
            $payment->checkout_url = $this->chapa->initialize($this->chapaPayload($payment, $buyer, $seller));
            $payment->save();

            return $payment;
        });
    }

    // Order now, and pay the seller when you meet. Nothing is held, because
    // the buyer may not show up. The seller marks the item sold after the meeting.
    public function placeInPerson(User $buyer, User $seller, ?string $note = null): Order
    {
        return DB::transaction(function () use ($buyer, $seller, $note) {
            [$lines, $listings] = $this->lockCartLines($buyer, $seller);

            $order = $this->createOrder($buyer, $seller, $lines, $listings, $note);

            // The order now has these items, so they leave the cart.
            $buyer->cartItems()->whereIn('listing_id', $lines->pluck('listing_id'))->delete();

            return $order;
        });
    }

    // This seller's items in the buyer's cart, with their listings locked, so nobody
    // else can buy the same units at the same time. Stops if something is wrong.
    private function lockCartLines(User $buyer, User $seller): array
    {
        $lines = $buyer->cartItems()->get();

        $listings = Listing::whereIn('id', $lines->pluck('listing_id'))
            ->where('seller_id', $seller->id)
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        // Other sellers' items stay in the cart. Items that were sold or removed
        // since they were added are left out, like on the cart page.
        $lines = $lines->filter(fn ($line) => $listings->get($line->listing_id)?->status === ListingStatus::Approved);

        if ($lines->isEmpty()) {
            abort(422, __('Your cart is empty.'));
        }

        foreach ($lines as $line) {
            $listing = $listings[$line->listing_id];

            if ($line->quantity > $listing->quantity) {
                abort(422, __('Only :count left of ":title". Change the amount in your cart.', [
                    'count' => $listing->quantity,
                    'title' => $listing->title,
                ]));
            }
        }

        return [$lines, $listings];
    }

    private function createOrder(User $buyer, User $seller, $lines, $listings, ?string $note): Order
    {
        $order = new Order([
            // Replaced with the readable number below, once the id is known.
            'order_number' => 'TMP-'.Str::uuid(),
            'buyer_id' => $buyer->id,
            'seller_id' => $seller->id,
            'total' => $this->total($lines, $listings),
            'buyer_note' => $note,
        ]);
        $order->status = OrderStatus::Pending;
        $order->save();

        $order->update(['order_number' => sprintf('RL-%d-%06d', now()->year, $order->id)]);

        foreach ($lines as $line) {
            $listing = $listings[$line->listing_id];

            // Copy the title and price, so the order stays the same if the listing changes.
            $order->items()->create([
                'listing_id' => $listing->id,
                'title' => $listing->title,
                'price' => $listing->price,
                'quantity' => $line->quantity,
            ]);
        }

        return $order;
    }

    private function total($lines, $listings): int
    {
        return $lines->sum(fn ($line) => $listings[$line->listing_id]->price * $line->quantity);
    }

    // Reloop's share in whole Birr. 1% of 19,550 Birr is 196 Birr.
    private function commission(int $amount): int
    {
        return (int) round($amount * config('services.chapa.commission_percent') / 100);
    }

    // Asks Chapa about a pending payment and records the answer.
    // With $giveUp, a payment that is still not paid is closed and its items go back on sale.
    public function settle(Payment $payment, bool $giveUp = false): Payment
    {
        if ($payment->status !== PaymentStatus::Pending) {
            return $payment;
        }

        // Never trust what the browser or a callback says. Ask Chapa directly.
        $result = $this->chapa->verify($payment->tx_ref);
        $chapaStatus = $result['status'] ?? null;

        return DB::transaction(function () use ($payment, $result, $chapaStatus, $giveUp) {
            // Another request may have settled it while we were waiting for Chapa.
            $payment = Payment::lockForUpdate()->findOrFail($payment->id);

            if ($payment->status !== PaymentStatus::Pending) {
                return $payment;
            }

            if ($chapaStatus === 'success' && $this->matches($payment, $result)) {
                $this->markPaid($payment, $result);
            } elseif ($chapaStatus === 'success') {
                // Paid, but not what we asked for. Someone needs to look at it.
                Log::error('Chapa payment does not match the order', [
                    'tx_ref' => $payment->tx_ref,
                    'expected' => $payment->amount.' '.$payment->currency,
                    'received' => ($result['amount'] ?? '?').' '.($result['currency'] ?? '?'),
                ]);
            } elseif (in_array($chapaStatus, ['failed', 'cancelled', 'failed/cancelled'], true) || $giveUp) {
                $this->markFailed($payment);
            }

            return $payment;
        });
    }

    // Closes checkouts the buyer started but never paid for, so the items go back on sale.
    // Runs every few minutes from the scheduler.
    public function expireAbandoned(): int
    {
        $minutes = config('services.chapa.expires_after_minutes');
        $closed = 0;

        Payment::where('status', PaymentStatus::Pending)
            ->where('created_at', '<', now()->subMinutes($minutes))
            ->each(function (Payment $payment) use (&$closed) {
                try {
                    if ($this->settle($payment, giveUp: true)->status === PaymentStatus::Failed) {
                        $closed++;
                    }
                } catch (ChapaException) {
                    // Chapa is down. Try again next time rather than give away items that may be paid.
                    Log::warning('Could not check an old payment with Chapa', ['tx_ref' => $payment->tx_ref]);
                }
            });

        return $closed;
    }

    private function matches(Payment $payment, array $result): bool
    {
        return ($result['tx_ref'] ?? null) === $payment->tx_ref
            && strtoupper($result['currency'] ?? '') === $payment->currency
            && (float) ($result['amount'] ?? 0) >= $payment->amount;
    }

    private function markPaid(Payment $payment, array $result): void
    {
        $payment->status = PaymentStatus::Paid;
        $payment->paid_at = now();
        $payment->chapa_reference = $result['reference'] ?? null;
        $payment->payment_method = $result['method'] ?? $result['payment_method'] ?? null;
        $payment->save();

        $listingIds = [];

        foreach ($payment->orders()->with('items')->get() as $order) {
            $order->status = OrderStatus::Confirmed;
            $order->save();

            array_push($listingIds, ...$order->items->pluck('listing_id'));
        }

        // The bought items leave the buyer's cart.
        $payment->buyer->cartItems()->whereIn('listing_id', $listingIds)->delete();
    }

    private function markFailed(Payment $payment): void
    {
        $payment->status = PaymentStatus::Failed;
        $payment->save();

        foreach ($payment->orders()->with('items')->get() as $order) {
            $order->status = OrderStatus::Cancelled;
            $order->cancellation_reason = 'The payment was not completed.';
            $order->save();

            // Put the held units back on sale.
            foreach ($order->items as $item) {
                $listing = Listing::lockForUpdate()->find($item->listing_id);

                if (! $listing) {
                    continue;
                }

                $listing->quantity += $item->quantity;

                if ($listing->status === ListingStatus::Sold) {
                    $listing->status = ListingStatus::Approved;
                }

                $listing->save();
            }
        }
    }

    private function chapaPayload(Payment $payment, User $buyer, User $seller): array
    {
        [$firstName, $lastName] = array_pad(explode(' ', trim($buyer->name), 2), 2, '');

        $payload = [
            'amount' => (string) $payment->amount,
            'currency' => $payment->currency,
            'tx_ref' => $payment->tx_ref,
            'first_name' => $firstName,
            'last_name' => $lastName,
            // Chapa adds nothing to this address, so the reference goes in it.
            'return_url' => config('app.frontend_url').'/checkout/return?tx_ref='.$payment->tx_ref,
            // The money goes to the seller's subaccount. Chapa keeps Reloop's percentage.
            'subaccounts' => [
                'id' => $seller->chapa_subaccount_id,
                'split_type' => 'percentage',
                'split_value' => config('services.chapa.commission_percent') / 100,
            ],
            // Chapa limits the title to a few characters and the description to plain letters.
            'customization' => [
                'title' => 'Reloop',
                'description' => 'Payment for Reloop order '.$payment->id,
            ],
        ];

        if ($buyer->email) {
            $payload['email'] = $buyer->email;
        }

        // Chapa wants 10 digits, like 0911234567. Reloop also stores +251911234567.
        $phone = preg_replace('/^\+251/', '0', (string) $buyer->phone);

        if (preg_match('/^0[79]\d{8}$/', $phone)) {
            $payload['phone_number'] = $phone;
        }

        if ($callbackUrl = config('services.chapa.callback_url')) {
            $payload['callback_url'] = $callbackUrl;
        }

        return $payload;
    }
}
