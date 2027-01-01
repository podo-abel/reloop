<?php

namespace App\Policies;

use App\Models\Order;
use App\Models\User;

// The seller marks an order as sold. The buyer confirms receipt and rates.
// Whether the order is ready for that step is checked separately.
class OrderPolicy
{
    public function sell(User $user, Order $order): bool
    {
        return $user->id === $order->seller_id;
    }

    public function receive(User $user, Order $order): bool
    {
        return $user->id === $order->buyer_id;
    }

    public function rate(User $user, Order $order): bool
    {
        return $user->id === $order->buyer_id;
    }
}
