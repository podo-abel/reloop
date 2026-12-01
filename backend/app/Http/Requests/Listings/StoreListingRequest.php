<?php

namespace App\Http\Requests\Listings;

use App\Enums\ListingCondition;
use App\Models\Listing;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// The "Sell an item" form. The same rules apply to a draft and to a listing sent for review,
// so a draft can always be sent later without surprises.
class StoreListingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:3', 'max:120'],

            // Items go into a subcategory (like "Phones"), not a main one (like "Electronics").
            'category_id' => ['required', 'integer', Rule::exists('categories', 'id')->whereNotNull('parent_id')],

            'description' => ['required', 'string', 'min:20', 'max:5000'],
            'price' => ['required', 'integer', 'min:1', 'max:100000000'],
            'quantity' => ['required', 'integer', 'min:1', 'max:100'],
            'negotiable' => ['required', 'boolean'],
            'condition' => ['required', Rule::enum(ListingCondition::class)],
            'city' => ['required', Rule::in(Listing::CITIES)],
            'area' => ['nullable', 'string', 'max:100'],

            // The browser makes photos smaller before sending, so 2 MB each is plenty.
            'photos' => ['required', 'array', 'min:1', 'max:'.Listing::MAX_PHOTOS],
            'photos.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],

            // true means "send for review", false means "save as draft".
            'submit' => ['required', 'boolean'],
        ];
    }
}
