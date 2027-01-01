<?php

namespace App\Http\Resources;

use App\Enums\OrderStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    // What a page needs loaded to show an order.
    public const RELATIONS = ['items', 'buyer', 'seller', 'payment', 'rating'];

    public function toArray(Request $request): array
    {
        $payment = $this->payment;
        $isSeller = $request->user()->id === $this->seller_id;

        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status->value,
            'total' => $this->total,
            'buyer_note' => $this->buyer_note,
            'created_at' => $this->created_at?->toIso8601String(),

            // Orders without a Chapa payment are paid in person.
            'payment_method' => $payment ? 'online' : 'in_person',
            'payment_status' => $payment?->status->value,
            'paid_at' => $payment?->paid_at?->toIso8601String(),

            // What Reloop keeps and what the seller receives. Only online payments have a commission.
            'commission' => $payment?->commission ?? 0,
            'seller_receives' => $this->total - ($payment?->commission ?? 0),

            // Names only. Buyer and seller talk in the chat.
            'buyer' => ['id' => $this->buyer->id, 'name' => $this->buyer->name],
            'seller' => ['id' => $this->seller->id, 'name' => $this->seller->name],

            // Which buttons this person gets. Laravel checks the same rules again on every click.
            'can_mark_sold' => $isSeller && $this->canBeMarkedSold(),
            'can_undo_sale' => $isSeller && $this->saleCanBeUndone(),
            'can_confirm_receipt' => ! $isSeller && $this->canBeReceived(),
            'can_rate' => ! $isSeller && $this->status === OrderStatus::Completed
                && ($this->rating === null || $this->rating->canBeEdited()),
            'rating' => $this->rating ? new RatingResource($this->rating) : null,

            'items' => $this->items->map(fn ($item) => [
                'listing_id' => $item->listing_id,
                'title' => $item->title,
                'price' => $item->price,
                'quantity' => $item->quantity,
            ]),
        ];
    }
}
