<?php

namespace App\Enums;

enum ActivityAction: string
{
    case Login = 'auth.login';
    case LoginFailed = 'auth.login_failed';
    case LoginBlocked = 'auth.login_blocked';
    case Logout = 'auth.logout';
    case PasswordChanged = 'auth.password_changed';
    case PasswordReset = 'auth.password_reset';
    case Registered = 'auth.registered';

    case UserCreated = 'user.created';
    case UserSuspended = 'user.suspended';
    case UserReactivated = 'user.reactivated';
    case UserPhotoRemoved = 'user.photo_removed';

    case ListingSubmitted = 'listing.submitted';
    case ListingTakenDown = 'listing.taken_down';
    case ListingDeleted = 'listing.deleted';
    case ListingSold = 'listing.sold';
    case ListingSaleUndone = 'listing.sale_undone';
    case ListingApproved = 'listing.approved';
    case ListingRejected = 'listing.rejected';
    case ListingChangesRequested = 'listing.changes_requested';
    case ListingRemoved = 'listing.removed';

    case ReportCreated = 'report.created';
    case ReportDismissed = 'report.dismissed';
    case ReportListingRemoved = 'report.listing_removed';

    case CategoryCreated = 'category.created';
    case CategoryUpdated = 'category.updated';
    case CategoryDeleted = 'category.deleted';

    case OrderReceived = 'order.received';

    case RatingCreated = 'rating.created';
    case RatingUpdated = 'rating.updated';
    case RatingReplied = 'rating.replied';

    case MaintenanceOn = 'system.maintenance_on';
    case MaintenanceOff = 'system.maintenance_off';
    case CacheCleared = 'system.cache_cleared';
    case BackupDownloaded = 'system.backup_downloaded';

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
            self::PasswordChanged => 'Password changed',
            self::PasswordReset => 'Password reset',
            self::Registered => 'Signed up',
            self::UserCreated => 'User created',
            self::UserSuspended => 'User suspended',
            self::UserReactivated => 'User reactivated',
            self::UserPhotoRemoved => 'Profile photo removed',
            self::ListingSubmitted => 'Sent for review',
            self::ListingTakenDown => 'Taken down by seller',
            self::ListingDeleted => 'Draft deleted',
            self::ListingSold => 'Marked as sold',
            self::ListingSaleUndone => 'Sale undone',
            self::ListingApproved => 'Listing approved',
            self::ListingRejected => 'Listing rejected',
            self::ListingChangesRequested => 'Changes requested',
            self::ListingRemoved => 'Removed by an admin',
            self::MaintenanceOn => 'Maintenance on',
            self::MaintenanceOff => 'Maintenance off',
            self::CacheCleared => 'Cache cleared',
            self::BackupDownloaded => 'Backup downloaded',
            self::ReportCreated => 'Listing reported',
            self::ReportDismissed => 'Report dismissed',
            self::ReportListingRemoved => 'Taken down after a report',
            self::CategoryCreated => 'Category added',
            self::CategoryUpdated => 'Category changed',
            self::CategoryDeleted => 'Category deleted',
            self::OrderReceived => 'Order received',
            self::RatingCreated => 'Seller rated',
            self::RatingUpdated => 'Rating changed',
            self::RatingReplied => 'Rating answered',
        };
    }
}
