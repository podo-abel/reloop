<?php

namespace App\Policies;

use App\Enums\ListingStatus;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Auth\Access\Response;

// What a seller may do with their own listings. Nobody can touch someone else's.
// Reporting is the other way round: only people who are not the seller can do it.
class ListingPolicy
{
    public function view(User $user, Listing $listing): bool
    {
        return $user->id === $listing->seller_id;
    }

    public function update(User $user, Listing $listing): bool
    {
        return $user->id === $listing->seller_id && $listing->status->canBeEditedBySeller();
    }

    public function sendForReview(User $user, Listing $listing): bool
    {
        return $user->id === $listing->seller_id && $listing->status->canBeSentForReview();
    }

    // Live listings are hidden with "take down" instead, so their history stays.
    public function delete(User $user, Listing $listing): bool
    {
        return $user->id === $listing->seller_id && $listing->status === ListingStatus::Draft;
    }

    public function takeDown(User $user, Listing $listing): bool
    {
        return $user->id === $listing->seller_id && $listing->status === ListingStatus::Approved;
    }

    // Any customer can report a live listing, except the seller.
    public function report(User $user, Listing $listing): Response
    {
        return $user->id === $listing->seller_id
            ? Response::deny(__('You cannot report your own listing.'))
            : Response::allow();
    }
}
