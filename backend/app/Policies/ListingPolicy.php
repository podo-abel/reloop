<?php

namespace App\Policies;

use App\Enums\ListingStatus;
use App\Models\Listing;
use App\Models\User;

// What a seller may do with their own listings. Nobody can touch someone else's.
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
}
