<?php

namespace App\Http\Controllers;

use App\Enums\ListingCondition;
use App\Http\Resources\ListingResource;
use App\Models\Category;
use App\Models\Listing;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class ListingController extends Controller
{
    // Public product list with search, filters, sorting and pages.
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'exists:categories,slug'],
            'city' => ['nullable', 'string', 'max:100'],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
            'condition' => ['nullable', Rule::enum(ListingCondition::class)],
            'seller' => ['nullable', 'integer'],
            'sort' => ['nullable', Rule::in(['newest', 'price_asc', 'price_desc'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:48'],
        ]);

        $query = Listing::published()->with(['category', 'coverImage', 'seller' => fn ($seller) => $seller->withRating()]);

        if (! empty($filters['q'])) {
            $this->applySearch($query, $filters['q']);
        }

        if (! empty($filters['category'])) {
            $category = Category::where('slug', $filters['category'])->first();
            $query->whereIn('category_id', $category->idsWithChildren());
        }

        if (! empty($filters['city'])) {
            $query->where('city', $filters['city']);
        }

        if (isset($filters['min_price'])) {
            $query->where('price', '>=', $filters['min_price']);
        }

        if (isset($filters['max_price'])) {
            $query->where('price', '<=', $filters['max_price']);
        }

        if (! empty($filters['seller'])) {
            $query->where('seller_id', $filters['seller']);
        }

        if (! empty($filters['condition'])) {
            $query->where('condition', $filters['condition']);
        }

        match ($filters['sort'] ?? 'newest') {
            'price_asc' => $query->orderBy('price'),
            'price_desc' => $query->orderByDesc('price'),
            default => $query->orderByDesc('published_at')->orderByDesc('id'),
        };

        return ListingResource::collection(
            $query->paginate($filters['per_page'] ?? 12)->withQueryString()
        );
    }

    // Every word must appear somewhere in the listing, so "leica camera"
    // finds the Leica in Cameras even though the title has no "camera".
    private function applySearch(Builder $query, string $text): void
    {
        $words = preg_split('/\s+/u', trim($text), -1, PREG_SPLIT_NO_EMPTY);

        foreach ($words as $word) {
            // "chairs" should still find "chair", so drop a plural "s".
            if (mb_strlen($word) > 3 && str_ends_with(mb_strtolower($word), 's')) {
                $word = mb_substr($word, 0, -1);
            }

            $search = '%'.$word.'%';

            $matchesCategoryName = function ($category) use ($search) {
                $category->where('name', 'like', $search)
                    ->orWhere('name_am', 'like', $search)
                    ->orWhere('name_om', 'like', $search);
            };

            $query->where(function ($inner) use ($search, $matchesCategoryName) {
                $inner->where('title', 'like', $search)
                    ->orWhere('description', 'like', $search)
                    ->orWhere('city', 'like', $search)
                    ->orWhere('area', 'like', $search)
                    ->orWhereHas('category', $matchesCategoryName)
                    ->orWhereHas('category.parent', $matchesCategoryName);
            });
        }
    }

    // One public listing. Listings that are not approved return "not found".
    public function show(Listing $listing): ListingResource
    {
        abort_unless($listing->status->value === 'approved', 404);

        $listing->load(['category.parent', 'images', 'seller' => fn ($seller) => $seller->withRating()]);

        return new ListingResource($listing);
    }
}
