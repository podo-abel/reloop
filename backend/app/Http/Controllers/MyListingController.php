<?php

namespace App\Http\Controllers;

use App\Enums\ActivityAction;
use App\Enums\ListingStatus;
use App\Http\Requests\Listings\StoreListingRequest;
use App\Http\Requests\Listings\UpdateListingRequest;
use App\Http\Resources\ListingResource;
use App\Models\ActivityLog;
use App\Models\Listing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

// Listings that belong to the signed-in seller. The ListingPolicy decides what they may do.
class MyListingController extends Controller
{
    // Every listing of this seller, newest change first.
    public function index(Request $request): AnonymousResourceCollection
    {
        $listings = $request->user()->listings()
            ->with(['category', 'coverImage', 'latestDecision'])
            ->latest('updated_at')
            ->get();

        return ListingResource::collection($listings);
    }

    // One listing with all its photos, for the edit form.
    public function show(Listing $listing): ListingResource
    {
        Gate::authorize('view', $listing);

        return new ListingResource($listing->load(['category', 'images', 'latestDecision']));
    }

    // Post a new listing, either as a draft or straight to the review queue.
    public function store(StoreListingRequest $request): JsonResponse
    {
        $user = $request->user();
        $sendForReview = $request->boolean('submit');

        $listing = $user->listings()->make($request->safe()->except(['photos', 'submit']));
        $listing->status = $sendForReview ? ListingStatus::PendingReview : ListingStatus::Draft;
        $listing->submitted_at = $sendForReview ? now() : null;
        $listing->save();

        $this->savePhotos($listing, $request->file('photos'));

        if ($sendForReview) {
            $this->logSentForReview($listing);
        }

        $listing->load(['category', 'images']);

        return (new ListingResource($listing))->response()->setStatusCode(201);
    }

    public function update(UpdateListingRequest $request, Listing $listing): ListingResource
    {
        Gate::authorize('update', $listing);

        $listing->fill($request->safe()->except(['photos', 'submit']));

        // A live listing always goes back to review after a change, so nobody can
        // swap in a different item after it was approved.
        $sendForReview = $request->boolean('submit') || $listing->status === ListingStatus::Approved;

        if ($sendForReview) {
            $listing->status = ListingStatus::PendingReview;
            $listing->submitted_at = now();
        }

        $listing->save();

        // The form sends old photos as ids and new photos as files, in the chosen order.
        $this->savePhotos($listing, $request->input('photos', []) + $request->file('photos', []));

        if ($sendForReview) {
            $this->logSentForReview($listing);
        }

        return new ListingResource($listing->load(['category', 'images', 'latestDecision']));
    }

    // Send a draft, or a listing that came back from review, to the review queue.
    public function sendForReview(Listing $listing): ListingResource
    {
        Gate::authorize('sendForReview', $listing);

        // Status is not fillable on purpose, so it is set directly.
        $listing->status = ListingStatus::PendingReview;
        $listing->submitted_at = now();
        $listing->save();

        $this->logSentForReview($listing);

        return new ListingResource($listing->load(['category', 'coverImage', 'latestDecision']));
    }

    // Hide a live listing from buyers. It stays in "My listings" and can be sent for review again.
    public function takeDown(Request $request, Listing $listing): ListingResource
    {
        Gate::authorize('takeDown', $listing);

        $listing->status = ListingStatus::TakenDown;
        $listing->save();

        ActivityLog::record(ActivityAction::ListingTakenDown, "{$request->user()->name} took down \"{$listing->title}\"", $listing);

        return new ListingResource($listing->load(['category', 'coverImage', 'latestDecision']));
    }

    // Only drafts can be deleted. They were never public, so nothing is lost.
    public function destroy(Request $request, Listing $listing): Response
    {
        Gate::authorize('delete', $listing);

        ActivityLog::record(ActivityAction::ListingDeleted, "{$request->user()->name} deleted the draft \"{$listing->title}\"");

        Storage::disk('public')->deleteDirectory("listings/{$listing->id}");
        $listing->delete();

        return response()->noContent();
    }

    // Saves the photos in the given order. Position 0 is the cover.
    // Each item is a new file, or the id of a photo the listing already has.
    // Old photos that are not in the list are deleted.
    private function savePhotos(Listing $listing, array $photos): void
    {
        ksort($photos);

        $keptIds = array_filter($photos, fn ($photo) => ! $photo instanceof UploadedFile);

        foreach ($listing->images()->whereNotIn('id', $keptIds)->get() as $removed) {
            Storage::disk('public')->delete($removed->path);
            $removed->delete();
        }

        $position = 0;

        foreach ($photos as $photo) {
            if ($photo instanceof UploadedFile) {
                $listing->images()->create([
                    'path' => $photo->store("listings/{$listing->id}", 'public'),
                    'position' => $position,
                ]);
            } else {
                $listing->images()->whereKey($photo)->update(['position' => $position]);
            }

            $position++;
        }
    }

    private function logSentForReview(Listing $listing): void
    {
        $name = $listing->seller->name;

        ActivityLog::record(ActivityAction::ListingSubmitted, "{$name} sent \"{$listing->title}\" for review", $listing);
    }
}
