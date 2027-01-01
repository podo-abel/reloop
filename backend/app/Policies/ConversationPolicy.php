<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\User;

// Only the buyer and the seller of a chat may read it or write in it.
class ConversationPolicy
{
    public function view(User $user, Conversation $conversation): bool
    {
        return $conversation->includes($user);
    }

    // "Mark as sold to this buyer", and undoing it.
    public function sell(User $user, Conversation $conversation): bool
    {
        return $user->id === $conversation->seller_id;
    }

    // Chats stay open after the item is sold or taken down,
    // so both people can still arrange the meeting.
    public function sendMessage(User $user, Conversation $conversation): bool
    {
        return $conversation->includes($user);
    }
}
