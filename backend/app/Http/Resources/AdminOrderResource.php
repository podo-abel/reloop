<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// An order as the admin sees it. It also has unpaid and failed online orders,
// which the buyer and seller never see.
class AdminOrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status->value,
            'total' => $this->total,
            'buyer_note' => $this->buyer_note,
            'cancellation_reason' => $this->cancellation_reason,
            'created_at' => $this->created_at?->toIso8601String(),
            'sold_at' => $this->sold_at?->toIso8601String(),

            'buyer' => ['id' => $this->buyer->id, 'name' => $this->buyer->name],
            'seller' => ['id' => $this->seller->id, 'name' => $this->seller->name],

            // Empty for orders paid in person.
            'payment' => $this->payment ? [
                'status' => $this->payment->status->value,
                'reference' => $this->payment->tx_ref,
                'method' => $this->payment->payment_method,
                'commission' => $this->payment->commission,
                'paid_at' => $this->payment->paid_at?->toIso8601String(),
            ] : null,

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
