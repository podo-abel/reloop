<?php

namespace App\Enums;

enum ModerationDecisionType: string
{
    case Approved = 'approved';
    case Rejected = 'rejected';
    case ChangesRequested = 'changes_requested';
    case Removed = 'removed';

    // Every decision except approval must explain itself to the seller.
    public function needsReason(): bool
    {
        return $this !== self::Approved;
    }
}
