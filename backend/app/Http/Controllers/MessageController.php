<?php

namespace App\Http\Controllers;

use App\Http\Requests\Chat\StoreMessageRequest;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

// The messages inside one chat.
class MessageController extends Controller
{
    // The open chat asks for new messages every few seconds. It sends the id
    // of the last message it has as "after", so only newer ones come back.
    public function index(Request $request, Conversation $conversation): AnonymousResourceCollection
    {
        Gate::authorize('view', $conversation);

        $user = $request->user();

        $messages = $conversation->messages()
            ->when($request->integer('after'), fn ($query, $after) => $query->where('id', '>', $after))
            ->get();

        // The user has the chat open, so the other person's messages are now read.
        $conversation->messages()
            ->where('sender_id', '!=', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        // The newest of this user's messages that the other person has read,
        // so the chat can show "Seen" under it.
        $readUpTo = $conversation->messages()
            ->where('sender_id', $user->id)
            ->whereNotNull('read_at')
            ->max('id');

        return MessageResource::collection($messages)->additional([
            'meta' => ['read_up_to' => $readUpTo],
        ]);
    }

    public function store(StoreMessageRequest $request, Conversation $conversation): JsonResponse
    {
        Gate::authorize('sendMessage', $conversation);

        $message = $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'body' => $request->validated('body'),
        ]);

        // Moves the chat to the top of both people's lists.
        $conversation->update(['last_message_at' => $message->created_at]);

        return (new MessageResource($message))->response()->setStatusCode(201);
    }
}
