<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Http\Requests\Chat\StoreSaleRequest;
use App\Http\Resources\ConversationResource;
use App\Models\Conversation;
use App\Models\Order;
use App\Services\Sales;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

// "Mark as sold to this buyer" in the chat, and undoing it.
// The sale is saved as an order, so both people see it in My orders.
class SaleController extends Controller
{
    public function __construct(private Sales $sales) {}

    public function store(StoreSaleRequest $request, Conversation $conversation): JsonResponse
    {
        Gate::authorize('sell', $conversation);

        $price = $request->integer('price');
        $quantity = $request->integer('quantity');

        // If the item is not available, the order below is not saved either.
        DB::transaction(function () use ($conversation, $price, $quantity) {
            $order = $this->inPersonOrder($conversation) ?? $this->newOrder($conversation);
            $order->conversation()->associate($conversation);
            $order->total = $price * $quantity;
            $order->save();

            $order->items()->updateOrCreate(['listing_id' => $conversation->listing_id], [
                'title' => $conversation->listing->title,
                'price' => $price,
                'quantity' => $quantity,
            ]);

            $this->sales->markSold($order);
        });

        return $this->conversationResponse($conversation)->setStatusCode(201);
    }

    public function destroy(Conversation $conversation, Order $order): JsonResponse
    {
        Gate::authorize('sell', $conversation);
        abort_unless($order->conversation_id === $conversation->id, 404);

        $this->sales->undo($order);

        return $this->conversationResponse($conversation);
    }

    // The buyer may have ordered this item from the cart already, to pay in person.
    // That order is used for the sale, so the same deal is not listed twice.
    private function inPersonOrder(Conversation $conversation): ?Order
    {
        return Order::where('buyer_id', $conversation->buyer_id)
            ->where('seller_id', $conversation->seller_id)
            ->whereIn('status', [OrderStatus::Pending, OrderStatus::Completed])
            ->whereNull('payment_id')
            ->whereNull('sold_at')
            ->whereHas('items', fn ($query) => $query->where('listing_id', $conversation->listing_id))
            ->has('items', '=', 1)
            ->lockForUpdate()
            ->first();
    }

    private function newOrder(Conversation $conversation): Order
    {
        $order = new Order([
            // Replaced with the readable number below, once the id is known.
            'order_number' => 'TMP-'.Str::uuid(),
            'buyer_id' => $conversation->buyer_id,
            'seller_id' => $conversation->seller_id,
            'total' => 0,
        ]);
        $order->status = OrderStatus::Pending;
        $order->save();

        $order->update(['order_number' => $order->readableNumber()]);

        return $order;
    }

    // The chat as it is now, so the page can show the new state.
    private function conversationResponse(Conversation $conversation): JsonResponse
    {
        $conversation = $conversation->fresh(['listing.coverImage', 'buyer', 'seller', 'sale.items']);

        return (new ConversationResource($conversation))->response();
    }
}
