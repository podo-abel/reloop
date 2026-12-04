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

    // The seller hid a live listing. Only an admin uses Removed.
    case TakenDown = 'taken_down';
    case Removed = 'removed';

    // The seller can edit only in these states.
    public function canBeEditedBySeller(): bool
    {
        return in_array($this, [self::Draft, self::Rejected, self::ChangesRequested, self::Approved, self::TakenDown]);
    }

    // The seller can send the listing to the review queue from these states.
    public function canBeSentForReview(): bool
    {
        return in_array($this, [self::Draft, self::Rejected, self::ChangesRequested, self::TakenDown]);
    }
}
