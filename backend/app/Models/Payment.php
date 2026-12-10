<?php

namespace App\Models;

use App\Enums\PaymentStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

// One Chapa payment for one seller's order. The money goes straight to the seller,
// and Chapa keeps Reloop's commission.
// Status is not fillable: it only changes after Reloop asks Chapa directly.
#[Fillable(['tx_ref', 'buyer_id', 'amount', 'commission', 'currency'])]
class Payment extends Model
{
    protected $attributes = [
        'status' => 'pending',
        'currency' => 'ETB',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'commission' => 'integer',
            'status' => PaymentStatus::class,
            'paid_at' => 'datetime',
        ];
    }

    public function buyer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'buyer_id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}
