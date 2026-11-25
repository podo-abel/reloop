<?php

namespace App\Enums;

enum ListingStatus: string
{
    case Draft = 'draft';
    case PendingReview = 'pending_review';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case ChangesRequested = 'changes_requested';
    case Sold = 'sold';
    case Removed = 'removed';

    // The seller can edit and resubmit only in these states.
    public function canBeEditedBySeller(): bool
    {
        return in_array($this, [self::Draft, self::Rejected, self::ChangesRequested, self::Approved]);
    }
}
