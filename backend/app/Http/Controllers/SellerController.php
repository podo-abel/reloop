<?php

namespace App\Http\Controllers;

use App\Enums\UserStatus;
use App\Http\Resources\RatingResource;
use App\Http\Resources\SellerResource;
use App\Models\User;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

// The public page of a seller. Anyone can open it without an account.
// Their items come from the normal listings address, with ?seller=...
class SellerController extends Controller
{
    public function show(int $seller): SellerResource
    {
        return new SellerResource($this->findSeller($seller));
    }

    public function ratings(int $seller): AnonymousResourceCollection
    {
        $ratings = $this->findSeller($seller)
            ->ratingsReceived()
            ->with('buyer')
            ->latest('id')
            ->paginate(10);

        return RatingResource::collection($ratings);
    }

    // Only people who have had an item on the site have a page.
    // People who only buy, and suspended accounts, are "not found".
    private function findSeller(int $id): User
    {
        return User::withRating()
            ->where('status', UserStatus::Active)
            ->whereHas('listings', fn ($query) => $query->whereNotNull('published_at'))
            ->findOrFail($id);
    }
}
