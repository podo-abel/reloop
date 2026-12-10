<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $payment = $this->payment;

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

            'items' => $this->items->map(fn ($item) => [
                'listing_id' => $item->listing_id,
                'title' => $item->title,
                'price' => $item->price,
                'quantity' => $item->quantity,
            ]),
        ];
    }
}
