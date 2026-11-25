<?php

namespace App\Http\Controllers;

use App\Http\Resources\ListingResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CartController extends Controller
{
    // Items in the signed-in person's cart, grouped by seller,
    // because checkout makes one order per seller.
    public function index(Request $request): JsonResponse
    {
        $items = $request->user()
            ->cartItems()
            ->with(['listing.coverImage', 'listing.seller', 'listing.category'])
            ->latest()
            ->get();

        $groups = $items->groupBy(fn ($item) => $item->listing->seller_id)
            ->map(fn ($sellerItems) => [
                'seller' => [
                    'id' => $sellerItems->first()->listing->seller->id,
                    'name' => $sellerItems->first()->listing->seller->name,
                ],
                'items' => ListingResource::collection($sellerItems->pluck('listing')),
                'subtotal' => $sellerItems->sum(fn ($item) => $item->listing->price),
            ])
            ->values();

        return response()->json([
            'data' => [
                'groups' => $groups,
                'item_count' => $items->count(),
                'total' => $items->sum(fn ($item) => $item->listing->price),
            ],
        ]);
    }
}
