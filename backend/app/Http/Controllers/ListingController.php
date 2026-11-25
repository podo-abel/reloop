<?php

namespace App\Http\Controllers;

use App\Enums\ListingCondition;
use App\Http\Resources\ListingResource;
use App\Models\Category;
use App\Models\Listing;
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
            'sort' => ['nullable', Rule::in(['newest', 'price_asc', 'price_desc'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:48'],
        ]);

        $query = Listing::published()->with(['category', 'coverImage']);

        if (! empty($filters['q'])) {
            $search = '%'.$filters['q'].'%';

            $query->where(function ($inner) use ($search) {
                $inner->where('title', 'like', $search)
                    ->orWhere('description', 'like', $search);
            });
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

    // One public listing. Listings that are not approved return "not found".
    public function show(Listing $listing): ListingResource
    {
        abort_unless($listing->status->value === 'approved', 404);

        $listing->load(['category.parent', 'images', 'seller']);

        return new ListingResource($listing);
    }
}
