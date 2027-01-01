<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

#[Fillable(['listing_id', 'buyer_id', 'seller_id', 'last_message_at'])]
class Conversation extends Model
{
    protected function casts(): array
    {
        return [
            'last_message_at' => 'datetime',
        ];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    // Oldest first. Sorted by id, so two messages sent in the same second keep their order.
    public function messages(): HasMany
    {
        return $this->hasMany(Message::class)->orderBy('id');
    }

    // The newest message, shown under each chat in the list.
    public function latestMessage(): HasOne
    {
        return $this->hasOne(Message::class)->latestOfMany();
    }

    // The newest sale made in this chat. Cancelled ones don't count.
    public function sale(): HasOne
    {
        return $this->hasOne(Order::class)->ofMany(['id' => 'max'], fn (Builder $query) => $query
            ->whereIn('status', [OrderStatus::Confirmed, OrderStatus::Completed]));
    }

    public function includes(User $user): bool
    {
        return $user->id === $this->buyer_id || $user->id === $this->seller_id;
    }

    // The person on the other side of the chat.
    public function otherPerson(User $user): User
    {
        return $user->id === $this->buyer_id ? $this->seller : $this->buyer;
    }

    // Chats this user can see. The seller only sees a chat once the buyer
    // has written something, so empty chats don't show up in their list.
    public function scopeVisibleTo(Builder $query, User $user): void
    {
        $query->where(fn ($query) => $query
            ->where('buyer_id', $user->id)
            ->orWhere(fn ($query) => $query
                ->where('seller_id', $user->id)
                ->whereNotNull('last_message_at')));
    }
}
