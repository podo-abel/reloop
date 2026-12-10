<?php

namespace App\Http\Controllers;

use App\Enums\PaymentStatus;
use App\Exceptions\ChapaException;
use App\Models\Payment;
use App\Services\Checkout;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class PaymentController extends Controller
{
    // The page the buyer lands on after Chapa asks how the payment went.
    // While it is still pending, Reloop asks Chapa again.
    public function show(Request $request, Payment $payment, Checkout $checkout): JsonResponse
    {
        // Buyers only see their own payments. Anyone else gets "not found".
        abort_unless($payment->buyer_id === $request->user()->id, 404);

        if ($payment->status === PaymentStatus::Pending) {
            try {
                $payment = $checkout->settle($payment);
            } catch (ChapaException $exception) {
                // Leave it pending. The page asks again in a few seconds.
                Log::warning('Could not check a payment with Chapa', ['tx_ref' => $payment->tx_ref, 'reason' => $exception->getMessage()]);
            }
        }

        $payment->load('orders.seller');

        return response()->json([
            'data' => [
                'tx_ref' => $payment->tx_ref,
                'status' => $payment->status,
                'amount' => $payment->amount,
                'currency' => $payment->currency,
                'paid_at' => $payment->paid_at,
                'orders' => $payment->orders->map(fn ($order) => [
                    'order_number' => $order->order_number,
                    'seller' => ['id' => $order->seller->id, 'name' => $order->seller->name],
                    'total' => $order->total,
                    'status' => $order->status,
                ]),
            ],
        ]);
    }

    // Chapa calls this when a payment finishes (the callback_url, and also the
    // webhook if it is set to the same address). Nothing in the request is trusted:
    // it only tells us which payment to check, and we ask Chapa ourselves.
    public function callback(Request $request, Checkout $checkout): JsonResponse
    {
        $txRef = $request->input('trx_ref') ?? $request->input('tx_ref');
        $payment = is_string($txRef) ? Payment::where('tx_ref', $txRef)->first() : null;

        if ($payment) {
            try {
                $checkout->settle($payment);
            } catch (ChapaException $exception) {
                // Chapa sends it again later, and the return page and the scheduler also check.
                Log::warning('Could not check a payment from the Chapa callback', ['tx_ref' => $txRef, 'reason' => $exception->getMessage()]);

                return response()->json(['received' => false], 503);
            }
        }

        // Always 200 for unknown references, so Chapa does not keep retrying.
        return response()->json(['received' => true]);
    }
}
