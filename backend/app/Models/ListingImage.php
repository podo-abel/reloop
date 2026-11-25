<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

#[Fillable(['path', 'position'])]
class ListingImage extends Model
{
    protected $appends = ['url'];

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
    }

    // Full web address of the image, for the frontend.
    // Some sample listings point to an outside image address, so we return those as they are.
    public function getUrlAttribute(): string
    {
        if (str_starts_with($this->path, 'http')) {
            return $this->path;
        }

        return Storage::disk('public')->url($this->path);
    }
}
