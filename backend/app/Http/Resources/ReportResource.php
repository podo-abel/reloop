<?php

namespace App\Http\Resources;

use App\Enums\ReportStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

// A report as the worker sees it. Only workers get this, so the reporter's name is fine here.
class ReportResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $handled = $this->status !== ReportStatus::Open;

        return [
            'id' => $this->id,
            'reason' => $this->reason->value,
            'details' => $this->details,
            'status' => $this->status->value,
            'created_at' => $this->created_at?->toIso8601String(),

            'reporter' => $this->whenLoaded('reporter', fn () => [
                'id' => $this->reporter->id,
                'name' => $this->reporter->name,
            ]),

            'listing' => new ListingResource($this->whenLoaded('reportable')),

            // Filled in once a worker has dismissed it or taken the listing down.
            'handled_by' => $this->whenLoaded('handler', fn () => $this->handler?->name),
            'handled_at' => $handled ? $this->updated_at?->toIso8601String() : null,
            'resolution_note' => $this->resolution_note,
        ];
    }
}
