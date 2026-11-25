<?php

namespace App\Models;

use App\Enums\ModerationDecisionType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['listing_id', 'moderator_id', 'decision', 'reason'])]
class ModerationDecision extends Model
{
    protected function casts(): array
    {
        return [
            'decision' => ModerationDecisionType::class,
        ];
    }

    public function listing(): BelongsTo
    {
        return $this->belongsTo(Listing::class);
    }

    public function moderator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderator_id');
    }
}
