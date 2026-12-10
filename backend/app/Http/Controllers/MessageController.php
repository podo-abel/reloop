<?php

namespace App\Http\Controllers;

use App\Http\Requests\Chat\StoreMessageRequest;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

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

        // The "local" disk is the private folder (storage/app/private). Nothing there has a public link.
        $photoPath = $request->file('photo')?->store("chat-photos/{$conversation->id}", 'local');

        $message = $conversation->messages()->create([
            'sender_id' => $request->user()->id,
            'body' => $request->validated('body'),
            'photo_path' => $photoPath,
        ]);

        // Moves the chat to the top of both people's lists.
        $conversation->update(['last_message_at' => $message->created_at]);

        return (new MessageResource($message))->response()->setStatusCode(201);
    }

    // Sends a chat photo, but only to the buyer or seller of that chat.
    public function photo(Conversation $conversation, Message $message): StreamedResponse
    {
        Gate::authorize('view', $conversation);

        // The message must belong to this chat, so a photo can't be reached through another chat.
        abort_unless($message->conversation_id === $conversation->id && $message->photo_path, 404);

        return Storage::disk('local')->response($message->photo_path);
    }
}
