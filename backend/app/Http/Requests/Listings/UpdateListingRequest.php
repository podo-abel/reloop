<?php

namespace App\Http\Requests\Listings;

use App\Rules\ListingPhoto;

// Editing uses the same rules as posting. The only difference is the photos:
// each one can be a new upload or a photo the listing already has.
class UpdateListingRequest extends StoreListingRequest
{
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'photos.*' => [new ListingPhoto($this->route('listing'))],
        ]);
    }
}
