<?php

namespace App\Models;

use App\Enums\OrderStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

// One order belongs to one seller. A checkout with items from
// two sellers creates two orders.
#[Fillable(['order_number', 'buyer_id', 'seller_id', 'total', 'buyer_note'])]
class Order extends Model
{
    protected function casts(): array
    {
        return [
            'total' => 'integer',
            'status' => OrderStatus::class,
            'sold_at' => 'datetime',
        ];
    }

    // Orders without a Chapa payment are paid when the buyer meets the seller.
    public function isPaidInPerson(): bool
    {
        return $this->payment_id === null;
    }

    public function canBeMarkedSold(): bool
    {
        return $this->isPaidInPerson()
            && $this->sold_at === null
            && in_array($this->status, [OrderStatus::Pending, OrderStatus::Completed]);
    }

    // Once the buyer has confirmed receipt, the sale is final.
    public function saleCanBeUndone(): bool
    {
        return $this->isPaidInPerson() && $this->status === OrderStatus::Confirmed;
    }

    // An online order is confirmed once it is paid, so an unpaid one cannot be received.
    public function canBeReceived(): bool
    {
        return $this->status === OrderStatus::Confirmed
            || ($this->isPaidInPerson() && $this->status === OrderStatus::Pending);
    }

    public function rating(): HasOne
    {
        return $this->hasOne(Rating::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(Payment::class);
    }

    // The chat where the sale was agreed. Empty for orders from the cart.
    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class);
    }

    // The number shown to people, like RL-2026-000123. Needs a saved order.
    public function readableNumber(): string
    {
        return sprintf('RL-%d-%06d', now()->year, $this->id);
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }
}
