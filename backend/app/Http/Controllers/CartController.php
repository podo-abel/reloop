<?php

namespace App\Http\Controllers;

use App\Enums\ListingStatus;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class CartController extends Controller
{
    // Items in the signed-in person's cart, grouped by seller,
    // because checkout makes one order per seller.
    public function index(Request $request): JsonResponse
    {
        // Items that were sold or removed since they were added are left out.
        $items = $request->user()
            ->cartItems()
            ->whereHas('listing', fn ($query) => $query->published())
            ->with(['listing.coverImage', 'listing.seller', 'listing.category'])
            ->latest()
            ->get();

        $groups = $items->groupBy(fn ($item) => $item->listing->seller_id)
            ->map(fn ($sellerItems) => [
                'seller' => [
                    'id' => $sellerItems->first()->listing->seller->id,
                    'name' => $sellerItems->first()->listing->seller->name,
                    'accepts_online_payment' => $sellerItems->first()->listing->seller->acceptsOnlinePayment(),
                ],
                'items' => $sellerItems->map(fn ($item) => [
                    'listing' => new ListingResource($item->listing),
                    'quantity' => $item->quantity,
                ])->values(),
                'subtotal' => $sellerItems->sum(fn ($item) => $item->listing->price * $item->quantity),
            ])
            ->values();

        return response()->json([
            'data' => [
                'groups' => $groups,
                'item_count' => $items->sum('quantity'),
                'total' => $items->sum(fn ($item) => $item->listing->price * $item->quantity),
            ],
        ]);
    }

    // Add one more of a listing to the cart, but never more than the seller has.
    public function store(Request $request, Listing $listing): Response
    {
        abort_unless($listing->status === ListingStatus::Approved, 404);

        if ($listing->seller_id === $request->user()->id) {
            abort(422, __('You cannot add your own listing to your cart.'));
        }

        $item = $request->user()->cartItems()->firstOrNew(['listing_id' => $listing->id], ['quantity' => 0]);

        if ($item->quantity >= $listing->quantity) {
            abort(422, $this->onlyAvailableMessage($listing));
        }

        $item->quantity++;
        $item->save();

        return response()->noContent();
    }

    // Change the amount from the cart page (the - and + buttons).
    public function update(Request $request, Listing $listing): Response
    {
        $item = $request->user()->cartItems()->where('listing_id', $listing->id)->firstOrFail();

        $data = $request->validate(
            ['quantity' => ['required', 'integer', 'min:1', 'max:'.$listing->quantity]],
            ['quantity.max' => $this->onlyAvailableMessage($listing)],
        );

        $item->update(['quantity' => $data['quantity']]);

        return response()->noContent();
    }

    public function destroy(Request $request, Listing $listing): Response
    {
        $request->user()->cartItems()->where('listing_id', $listing->id)->delete();

        return response()->noContent();
    }

    private function onlyAvailableMessage(Listing $listing): string
    {
        return $listing->quantity === 1
            ? __('There is only 1 of this item, and it is already in your cart.')
            : __('The seller has only :count of this item.', ['count' => $listing->quantity]);
    }
}
