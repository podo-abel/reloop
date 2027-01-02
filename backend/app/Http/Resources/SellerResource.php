<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// What everyone can see about a seller. No email or phone number here.
class SellerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'avatar_url' => $this->photoUrl(),
            'city' => $this->city,
            'member_since' => $this->created_at?->toIso8601String(),

            // Empty for a new seller without ratings.
            'rating' => $this->ratings_received_count ? [
                'average' => round((float) $this->ratings_received_avg_stars, 1),
                'count' => $this->ratings_received_count,
            ] : null,
        ];
    }
}
