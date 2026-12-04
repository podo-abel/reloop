<?php

namespace App\Rules;

use App\Models\Listing;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Validator;

// When editing, each photo is either a new upload or the id of a photo
// the listing already has. This checks both kinds.
class ListingPhoto implements ValidationRule
{
    public function __construct(private Listing $listing)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        // A new upload follows the same rules as on the "Sell an item" form.
        if ($value instanceof UploadedFile) {
            $check = Validator::make(
                [$attribute => $value],
                [$attribute => ['image', 'mimes:jpg,jpeg,png,webp', 'max:2048']],
            );

            if ($check->fails()) {
                $fail($check->errors()->first($attribute));
            }

            return;
        }

        // An old photo must really belong to this listing.
        if (! $this->listing->images()->whereKey($value)->exists()) {
            $fail('validation.exists')->translate();
        }
    }
}
