<?php

namespace App\Http\Controllers;

use App\Enums\ListingStatus;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

// The heart button: listings a customer saved to look at later.
class FavoriteController extends Controller
{
    // Saved listings, newest saved first. Listings that were sold or
    // removed since then are left out.
    public function index(Request $request): AnonymousResourceCollection
    {
        $listings = $request->user()
            ->favoriteListings()
            ->published()
            ->with(['category', 'coverImage', 'seller' => fn ($seller) => $seller->withRating()])
            ->orderByPivot('created_at', 'desc')
            ->get();

        return ListingResource::collection($listings);
    }

    public function store(Request $request, Listing $listing): Response
    {
        abort_unless($listing->status === ListingStatus::Approved, 404);

        // Saves it only once, even if the heart is clicked twice.
        $request->user()->favoriteListings()->syncWithoutDetaching([$listing->id]);

        return response()->noContent();
    }

    public function destroy(Request $request, Listing $listing): Response
    {
        $request->user()->favoriteListings()->detach($listing->id);

        return response()->noContent();
    }
}
