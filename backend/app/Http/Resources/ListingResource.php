<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ListingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'price' => $this->price,
            'quantity' => $this->quantity,
            'negotiable' => $this->negotiable,
            'condition' => $this->condition->value,
            'condition_label' => $this->condition->label(),
            'city' => $this->city,
            'area' => $this->area,
            'status' => $this->status->value,
            'published_at' => $this->published_at?->toIso8601String(),
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'seller_id' => $this->seller_id,

            'category' => new CategoryResource($this->whenLoaded('category')),
            'cover_image_url' => $this->whenLoaded('coverImage', fn () => $this->coverImage?->url),
            'images' => $this->whenLoaded('images', fn () => $this->images->map(fn ($image) => [
                'id' => $image->id,
                'url' => $image->url,
            ])),

            // The worker's last decision. The seller sees the reason on "My listings".
            'review' => $this->whenLoaded('latestDecision', fn () => $this->latestDecision ? [
                'decision' => $this->latestDecision->decision->value,
                'reason' => $this->latestDecision->reason,
                'decided_at' => $this->latestDecision->created_at?->toIso8601String(),
            ] : null),

            // Only public seller details. No email or phone number here.
            'seller' => $this->whenLoaded('seller', fn () => [
                'id' => $this->seller->id,
                'name' => $this->seller->name,
                'city' => $this->seller->city,
                'member_since' => $this->seller->created_at?->toIso8601String(),
            ]),
        ];
    }
}
