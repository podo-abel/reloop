<?php

namespace App\Http\Controllers;

use App\Enums\PaymentStatus;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\Checkout;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class OrderController extends Controller
{
    // The orders this user placed (?as=buying), or received as a seller (?as=selling).
    // Orders still waiting for an online payment are left out until it is paid.
    public function index(Request $request, Checkout $checkout): AnonymousResourceCollection
    {
        if ($request->query('as') !== 'selling') {
            $checkout->settlePendingFor($request->user());
        }

        $column = $request->query('as') === 'selling' ? 'seller_id' : 'buyer_id';

        $orders = Order::where($column, $request->user()->id)
            ->where(fn ($query) => $query
                ->whereNull('payment_id')
                ->orWhereHas('payment', fn ($query) => $query->where('status', PaymentStatus::Paid)))
            ->with(['items', 'buyer', 'seller', 'payment'])
            ->latest()
            ->get();

        return OrderResource::collection($orders);
    }
}
