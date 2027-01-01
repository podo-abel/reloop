<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $otherPerson = $this->otherPerson($user);

        return [
            'id' => $this->id,

            // Whether the signed-in user is buying or selling in this chat.
            'my_role' => $user->id === $this->buyer_id ? 'buyer' : 'seller',

            // Only the name. No email or phone number here.
            'other_person' => [
                'id' => $otherPerson->id,
                'name' => $otherPerson->name,
            ],

            // The status lets the chat show "Sold" or "No longer available".
            'listing' => [
                'id' => $this->listing->id,
                'title' => $this->listing->title,
                'price' => $this->listing->price,
                'quantity' => $this->listing->quantity,
                'negotiable' => $this->listing->negotiable,
                'status' => $this->listing->status->value,
                'cover_image_url' => $this->listing->coverImage?->url,
            ],

            // What was sold to this buyer. A finished sale cannot be undone.
            'sale' => $this->whenLoaded('sale', fn () => $this->sale ? [
                'id' => $this->sale->id,
                'order_number' => $this->sale->order_number,
                'total' => $this->sale->total,
                'quantity' => (int) $this->sale->items->sum('quantity'),
                'can_undo' => $this->sale->saleCanBeUndone(),
            ] : null),

            'last_message' => $this->whenLoaded('latestMessage', fn () => $this->latestMessage ? [
                'body' => $this->latestMessage->body,
                'has_photo' => $this->latestMessage->photo_path !== null,
                'is_mine' => $this->latestMessage->sender_id === $user->id,
                'created_at' => $this->latestMessage->created_at?->toIso8601String(),
            ] : null),

            // Messages from the other person that this user has not opened yet.
            'unread_count' => (int) ($this->unread_count ?? 0),
            'last_message_at' => $this->last_message_at?->toIso8601String(),
        ];
    }
}
