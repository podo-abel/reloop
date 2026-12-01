<?php

namespace App\Http\Controllers;

use App\Enums\ActivityAction;
use App\Enums\ListingStatus;
use App\Http\Requests\Listings\StoreListingRequest;
use App\Http\Resources\ListingResource;
use App\Models\ActivityLog;
use Illuminate\Http\JsonResponse;

// Listings that belong to the signed-in seller.
class MyListingController extends Controller
{
    // Post a new listing, either as a draft or straight to the review queue.
    public function store(StoreListingRequest $request): JsonResponse
    {
        $user = $request->user();
        $sendForReview = $request->boolean('submit');

        $listing = $user->listings()->make($request->safe()->except(['photos', 'submit']));
        $listing->status = $sendForReview ? ListingStatus::PendingReview : ListingStatus::Draft;
        $listing->submitted_at = $sendForReview ? now() : null;
        $listing->save();

        // Photos are saved in the order the seller chose. Position 0 is the cover.
        foreach ($request->file('photos') as $position => $photo) {
            $listing->images()->create([
                'path' => $photo->store("listings/{$listing->id}", 'public'),
                'position' => $position,
            ]);
        }

        if ($sendForReview) {
            ActivityLog::record(ActivityAction::ListingSubmitted, "{$user->name} sent \"{$listing->title}\" for review", $listing);
        }

        $listing->load(['category', 'images']);

        return (new ListingResource($listing))->response()->setStatusCode(201);
    }
}
