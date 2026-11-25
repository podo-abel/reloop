<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'icon' => $this->icon,
            'parent_id' => $this->parent_id,

            // Only filled in when the controller counts public listings.
            'listing_count' => $this->when(isset($this->listing_count), fn () => $this->listing_count),

            'children' => CategoryResource::collection($this->whenLoaded('children')),
        ];
    }
}
