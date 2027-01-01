<?php

namespace App\Http\Controllers;

use App\Enums\ActivityAction;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Http\Resources\OrderResource;
use App\Models\ActivityLog;
use App\Models\Order;
use App\Services\Checkout;
use App\Services\Sales;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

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
            ->with(OrderResource::RELATIONS)
            ->latest()
            ->get();

        return OrderResource::collection($orders);
    }

    // The seller met the buyer and sold the items at the prices in the order.
    public function markSold(Order $order, Sales $sales): OrderResource
    {
        Gate::authorize('sell', $order);

        return new OrderResource($sales->markSold($order)->load(OrderResource::RELATIONS));
    }

    public function undoSale(Order $order, Sales $sales): OrderResource
    {
        Gate::authorize('sell', $order);

        return new OrderResource($sales->undo($order)->load(OrderResource::RELATIONS));
    }

    // The buyer's "I received it" button. After this the buyer can rate the seller.
    public function received(Order $order): OrderResource
    {
        Gate::authorize('receive', $order);

        DB::transaction(function () use ($order) {
            $order = Order::lockForUpdate()->findOrFail($order->id);

            if (! $order->canBeReceived()) {
                abort(409, __('This order cannot be confirmed.'));
            }

            $order->status = OrderStatus::Completed;
            $order->save();

            ActivityLog::record(
                ActivityAction::OrderReceived,
                "{$order->buyer->name} received order {$order->order_number} from {$order->seller->name}",
                $order,
            );
        });

        return new OrderResource($order->fresh(OrderResource::RELATIONS));
    }
}
