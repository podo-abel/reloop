<?php

namespace App\Services;

use App\Enums\ActivityAction;
use App\Enums\ListingStatus;
use App\Enums\OrderStatus;
use App\Models\ActivityLog;
use App\Models\Listing;
use App\Models\Order;
use Illuminate\Support\Facades\DB;

// Sales paid in person. The chat and the My orders page both use this,
// so an item is sold, or put back on sale, in the same way from both places.
class Sales
{
    // Takes the sold units off the listings. Stops if something is no longer available.
    public function markSold(Order $order): Order
    {
        return DB::transaction(function () use ($order) {
            $order = Order::lockForUpdate()->findOrFail($order->id);

            if (! $order->canBeMarkedSold()) {
                abort(409, __('This order can no longer be marked as sold.'));
            }

            foreach ($order->items()->orderBy('listing_id')->get() as $item) {
                // Locked, so the same item cannot be sold twice at the same moment.
                $listing = Listing::lockForUpdate()->findOrFail($item->listing_id);

                if ($listing->status !== ListingStatus::Approved) {
                    abort(409, __('This item is not for sale any more.'));
                }

                if ($item->quantity > $listing->quantity) {
                    abort(422, __('You only have :count left.', ['count' => $listing->quantity]));
                }

                // When the last one is sold, the listing leaves search and other people's carts.
                $listing->quantity -= $item->quantity;

                if ($listing->quantity === 0) {
                    $listing->status = ListingStatus::Sold;
                }

                $listing->save();

                $order->buyer->cartItems()->where('listing_id', $listing->id)->delete();

                ActivityLog::record(
                    ActivityAction::ListingSold,
                    "{$order->seller->name} sold \"{$listing->title}\" to {$order->buyer->name}",
                    $listing,
                    ['order_number' => $order->order_number, 'price' => $item->price, 'quantity' => $item->quantity],
                );
            }

            $order->sold_at = now();

            // The buyer may have confirmed receipt already. Then the order stays completed.
            if ($order->status === OrderStatus::Pending) {
                $order->status = OrderStatus::Confirmed;
            }

            $order->save();

            return $order;
        });
    }

    // The deal fell through. The order is cancelled and the units go back on sale.
    public function undo(Order $order): Order
    {
        return DB::transaction(function () use ($order) {
            $order = Order::lockForUpdate()->findOrFail($order->id);

            if (! $order->saleCanBeUndone()) {
                abort(409, __('This sale can no longer be undone.'));
            }

            foreach ($order->items()->orderBy('listing_id')->get() as $item) {
                $listing = Listing::lockForUpdate()->findOrFail($item->listing_id);
                $listing->quantity += $item->quantity;

                // A listing that was taken down or sent to review since then keeps that status.
                if ($listing->status === ListingStatus::Sold) {
                    $listing->status = ListingStatus::Approved;
                }

                $listing->save();

                ActivityLog::record(
                    ActivityAction::ListingSaleUndone,
                    "{$order->seller->name} undid the sale of \"{$listing->title}\" to {$order->buyer->name}",
                    $listing,
                    ['order_number' => $order->order_number],
                );
            }

            $order->status = OrderStatus::Cancelled;
            $order->cancellation_reason = 'The seller undid the sale.';
            $order->save();

            return $order;
        });
    }
}
