<?php

namespace App\Http\Controllers\Worker;

use App\Enums\ActivityAction;
use App\Enums\ListingStatus;
use App\Enums\ModerationDecisionType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Worker\ReviewListingRequest;
use App\Http\Resources\ListingResource;
use App\Models\ActivityLog;
use App\Models\Listing;

// The worker checks a listing online and approves, rejects or asks for changes.
class ReviewController extends Controller
{
    // Everything the seller wrote, with all photos and the last decision,
    // so the worker can see what was asked for before.
    public function show(Listing $listing): ListingResource
    {
        $listing->load(['category.parent', 'images', 'seller', 'latestDecision']);

        return new ListingResource($listing);
    }

    public function decide(ReviewListingRequest $request, Listing $listing): ListingResource
    {
        // Another worker may have decided already, or the seller took it back.
        abort_unless($listing->status === ListingStatus::PendingReview, 409, __('This listing is no longer waiting for review.'));

        $decision = ModerationDecisionType::from($request->validated('decision'));
        $reason = $request->validated('reason');

        $listing->status = match ($decision) {
            ModerationDecisionType::Approved => ListingStatus::Approved,
            ModerationDecisionType::Rejected => ListingStatus::Rejected,
            ModerationDecisionType::ChangesRequested => ListingStatus::ChangesRequested,
        };

        if ($decision === ModerationDecisionType::Approved) {
            $listing->published_at = now();
        }

        $listing->save();

        $listing->moderationDecisions()->create([
            'moderator_id' => $request->user()->id,
            'decision' => $decision,
            'reason' => $reason,
        ]);

        $this->logDecision($decision, $listing, $request->user()->name, $reason);

        return new ListingResource($listing->load(['category', 'coverImage', 'latestDecision']));
    }

    private function logDecision(ModerationDecisionType $decision, Listing $listing, string $worker, ?string $reason): void
    {
        [$action, $verb] = match ($decision) {
            ModerationDecisionType::Approved => [ActivityAction::ListingApproved, 'approved'],
            ModerationDecisionType::Rejected => [ActivityAction::ListingRejected, 'rejected'],
            ModerationDecisionType::ChangesRequested => [ActivityAction::ListingChangesRequested, 'asked for changes to'],
        };

        $properties = $reason ? ['reason' => $reason] : [];

        ActivityLog::record($action, "{$worker} {$verb} \"{$listing->title}\"", $listing, $properties);
    }
}
