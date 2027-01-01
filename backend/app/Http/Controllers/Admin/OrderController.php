<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminOrderResource;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

// The admin can look at every order, but only the buyer and seller can change one.
class OrderController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::enum(OrderStatus::class)],
            'payment' => ['nullable', Rule::in(['online', 'in_person'])],
        ]);

        $query = Order::with(['items', 'buyer', 'seller', 'payment', 'rating'])->latest('id');

        if (! empty($filters['q'])) {
            $search = '%'.$filters['q'].'%';

            $query->where(function ($inner) use ($search) {
                $inner->where('order_number', 'like', $search)
                    ->orWhereHas('buyer', fn ($buyer) => $buyer->where('name', 'like', $search))
                    ->orWhereHas('seller', fn ($seller) => $seller->where('name', 'like', $search))
                    ->orWhereHas('items', fn ($items) => $items->where('title', 'like', $search));
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        // Orders without a Chapa payment are paid in person.
        match ($filters['payment'] ?? null) {
            'online' => $query->whereNotNull('payment_id'),
            'in_person' => $query->whereNull('payment_id'),
            default => null,
        };

        return AdminOrderResource::collection($query->paginate(20)->withQueryString());
    }
}
