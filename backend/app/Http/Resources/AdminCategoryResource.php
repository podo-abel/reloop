<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// For the admin Categories page, which needs the names in all three languages.
class AdminCategoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'name_am' => $this->name_am,
            'name_om' => $this->name_om,
            'slug' => $this->slug,
            'parent_id' => $this->parent_id,
            'listings_count' => $this->whenCounted('listings'),
            'children' => AdminCategoryResource::collection($this->whenLoaded('children')),
        ];
    }
}
