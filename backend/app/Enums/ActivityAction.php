<?php

namespace App\Enums;

enum ActivityAction: string
{
    case Login = 'auth.login';
    case LoginFailed = 'auth.login_failed';
    case LoginBlocked = 'auth.login_blocked';
    case Logout = 'auth.logout';
    case Registered = 'auth.registered';

    case UserCreated = 'user.created';
    case UserSuspended = 'user.suspended';
    case UserReactivated = 'user.reactivated';

    case ListingSubmitted = 'listing.submitted';
    case ListingTakenDown = 'listing.taken_down';
    case ListingDeleted = 'listing.deleted';
    case ListingApproved = 'listing.approved';
    case ListingRejected = 'listing.rejected';
    case ListingChangesRequested = 'listing.changes_requested';

    case ReportCreated = 'report.created';
    case ReportDismissed = 'report.dismissed';
    case ReportListingRemoved = 'report.listing_removed';

    // Groups used by the filter on the admin Activity page.
    public function group(): string
    {
        return explode('.', $this->value)[0];
    }

    public function label(): string
    {
        return match ($this) {
            self::Login => 'Signed in',
            self::LoginFailed => 'Failed sign-in',
            self::LoginBlocked => 'Blocked sign-in',
            self::Logout => 'Signed out',
            self::Registered => 'Signed up',
            self::UserCreated => 'User created',
            self::UserSuspended => 'User suspended',
            self::UserReactivated => 'User reactivated',
            self::ListingSubmitted => 'Sent for review',
            self::ListingTakenDown => 'Taken down by seller',
            self::ListingDeleted => 'Draft deleted',
            self::ListingApproved => 'Listing approved',
            self::ListingRejected => 'Listing rejected',
            self::ListingChangesRequested => 'Changes requested',
            self::ReportCreated => 'Listing reported',
            self::ReportDismissed => 'Report dismissed',
            self::ReportListingRemoved => 'Taken down after a report',
        };
    }
}
