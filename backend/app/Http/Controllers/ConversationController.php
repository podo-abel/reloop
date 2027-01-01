<?php

namespace App\Http\Controllers;

use App\Enums\ListingStatus;
use App\Http\Resources\ConversationResource;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\Message;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

// Chats between a buyer and a seller, each about one listing.
class ConversationController extends Controller
{
    // The user's chats, the one with the newest message first.
    public function index(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();

        $conversations = Conversation::visibleTo($user)
            ->with(['listing.coverImage', 'buyer', 'seller', 'latestMessage'])
            ->withCount(['messages as unread_count' => fn (Builder $query) => $query
                ->where('sender_id', '!=', $user->id)
                ->whereNull('read_at')])
            ->orderByDesc('last_message_at')
            ->latest()
            ->get();

        return ConversationResource::collection($conversations);
    }

    // One chat, for the top of the chat window.
    public function show(Conversation $conversation): ConversationResource
    {
        Gate::authorize('view', $conversation);

        return new ConversationResource($conversation->load(['listing.coverImage', 'buyer', 'seller', 'sale.items']));
    }

    // The "Chat with seller" button. Opens the chat this buyer already has
    // about the listing, or starts a new one.
    public function store(Request $request, Listing $listing): JsonResponse
    {
        $user = $request->user();

        $conversation = Conversation::where('listing_id', $listing->id)
            ->where('buyer_id', $user->id)
            ->first();

        // New chats can only start on live listings. An old chat
        // still opens after the item was sold or taken down.
        if (! $conversation) {
            abort_unless($listing->status === ListingStatus::Approved, 404);

            if ($listing->seller_id === $user->id) {
                abort(422, __('You cannot start a chat about your own listing.'));
            }

            $conversation = Conversation::create([
                'listing_id' => $listing->id,
                'buyer_id' => $user->id,
                'seller_id' => $listing->seller_id,
            ]);
        }

        $conversation->load(['listing.coverImage', 'buyer', 'seller']);

        return (new ConversationResource($conversation))
            ->response()
            ->setStatusCode($conversation->wasRecentlyCreated ? 201 : 200);
    }

    // The number on the chat icon in the top bar.
    public function unreadCount(Request $request): JsonResponse
    {
        $user = $request->user();

        $count = Message::where('sender_id', '!=', $user->id)
            ->whereNull('read_at')
            ->whereHas('conversation', fn (Builder $query) => $query->visibleTo($user))
            ->count();

        return response()->json(['data' => ['count' => $count]]);
    }
}
