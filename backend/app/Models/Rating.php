<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// A buyer's stars and comment about a seller, for one order.
#[Fillable(['stars', 'comment'])]
class Rating extends Model
{
    // After this many days the buyer can no longer change it.
    public const EDIT_DAYS = 7;

    protected function casts(): array
    {
        return [
            'stars' => 'integer',
            'replied_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    public function canBeEdited(): bool
    {
        return $this->created_at->gt(now()->subDays(self::EDIT_DAYS));
    }
}
