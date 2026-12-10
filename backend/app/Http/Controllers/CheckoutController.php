<?php

namespace App\Http\Controllers;

use App\Exceptions\ChapaException;
use App\Http\Requests\Checkout\StoreCheckoutRequest;
use App\Models\User;
use App\Services\Checkout;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class CheckoutController extends Controller
{
    // Orders one seller's items from the cart. Online, the React app then
    // sends the buyer to checkout_url to pay on Chapa's page.
    public function store(StoreCheckoutRequest $request, Checkout $checkout): JsonResponse
    {
        $buyer = $request->user();
        $seller = User::findOrFail($request->validated('seller_id'));
        $note = $request->validated('note');

        if ($request->validated('payment_method') === 'in_person') {
            $order = $checkout->placeInPerson($buyer, $seller, $note);

            return response()->json(['data' => ['order_number' => $order->order_number]], 201);
        }

        try {
            $payment = $checkout->startOnline($buyer, $seller, $note);
        } catch (ChapaException $exception) {
            Log::warning('Checkout could not start a Chapa payment', ['reason' => $exception->getMessage()]);

            abort(503, __('Online payment is not available right now. Please try again in a few minutes.'));
        }

        return response()->json([
            'data' => [
                'tx_ref' => $payment->tx_ref,
                'checkout_url' => $payment->checkout_url,
            ],
        ], 201);
    }
}
