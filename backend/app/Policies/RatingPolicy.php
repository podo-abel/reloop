<?php

namespace App\Policies;

use App\Models\Rating;
use App\Models\User;

class RatingPolicy
{
    // Only the seller the rating is about can answer it.
    public function reply(User $user, Rating $rating): bool
    {
        return $user->id === $rating->seller_id;
    }
}
