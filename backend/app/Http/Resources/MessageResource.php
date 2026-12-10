<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'body' => $this->body,

            // Chat photos are private, so they are shown through a route that checks who is asking.
            'photo_url' => $this->photo_path
                ? "/api/conversations/{$this->conversation_id}/messages/{$this->id}/photo"
                : null,

            'is_mine' => $this->sender_id === $request->user()->id,
            'read_at' => $this->read_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
