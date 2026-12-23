<?php

namespace App\Http\Controllers\Worker;

use App\Enums\ActivityAction;
use App\Enums\ListingStatus;
use App\Enums\ModerationDecisionType;
use App\Enums\ReportStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Worker\HandleReportRequest;
use App\Http\Resources\ReportResource;
use App\Models\ActivityLog;
use App\Models\Listing;
use App\Models\Report;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

// The worker reads reports about listings and either dismisses them or takes the listing down.
class ReportController extends Controller
{
    // Open reports about listings, oldest first, so nothing waits too long.
    public function index(): AnonymousResourceCollection
    {
        $reports = Report::where('status', ReportStatus::Open)
            ->whereMorphedTo('reportable', Listing::class)
            ->with(['reporter', 'reportable.coverImage', 'reportable.seller'])
            ->oldest()
            ->paginate(20);

        return ReportResource::collection($reports);
    }

    // One report with the whole listing, so the worker can judge it.
    public function show(Report $report): ReportResource
    {
        $this->ensureAboutListing($report);

        $report->load(['reporter', 'handler', 'reportable.images', 'reportable.category.parent', 'reportable.seller']);

        // How many other people reported the same listing. Many reports is a strong sign.
        $otherOpenReports = Report::whereMorphedTo('reportable', $report->reportable)
            ->where('status', ReportStatus::Open)
            ->whereKeyNot($report->id)
            ->count();

        return (new ReportResource($report))->additional([
            'meta' => ['other_open_reports' => $otherOpenReports],
        ]);
    }

    // Nothing wrong with the listing. It stays live.
    public function dismiss(HandleReportRequest $request, Report $report): ReportResource
    {
        $this->ensureOpen($report);

        $report->status = ReportStatus::Dismissed;
        $report->handled_by = $request->user()->id;
        $report->resolution_note = $request->validated('reason');
        $report->save();

        $listing = $report->reportable;

        ActivityLog::record(
            ActivityAction::ReportDismissed,
            "{$request->user()->name} dismissed a report about \"{$listing->title}\"",
            $listing,
            ['report_id' => $report->id, 'reason' => $report->resolution_note],
        );

        return new ReportResource($report->load(['reporter', 'handler', 'reportable']));
    }

    // The listing breaks the rules. Hide it from buyers and tell the seller why.
    public function takeDown(HandleReportRequest $request, Report $report): ReportResource
    {
        $this->ensureOpen($report);

        $worker = $request->user();
        $reason = $request->validated('reason');
        $listing = $report->reportable;

        $closedReports = DB::transaction(function () use ($listing, $worker, $reason) {
            $listing->status = ListingStatus::Removed;
            $listing->save();

            // Saved as a moderation decision, so the seller sees the reason on "My listings".
            $listing->moderationDecisions()->create([
                'moderator_id' => $worker->id,
                'decision' => ModerationDecisionType::Removed,
                'reason' => $reason,
            ]);

            // Close this report and any other open report about the same listing.
            return $listing->reports()
                ->where('status', ReportStatus::Open)
                ->update([
                    'status' => ReportStatus::Resolved->value,
                    'handled_by' => $worker->id,
                    'resolution_note' => $reason,
                    'updated_at' => now(),
                ]);
        });

        ActivityLog::record(
            ActivityAction::ReportListingRemoved,
            "{$worker->name} took down \"{$listing->title}\" after a report",
            $listing,
            ['report_id' => $report->id, 'reason' => $reason, 'reports_closed' => $closedReports],
        );

        return new ReportResource($report->fresh(['reporter', 'handler', 'reportable']));
    }

    // Another worker may have handled it a moment ago.
    private function ensureOpen(Report $report): void
    {
        $this->ensureAboutListing($report);

        abort_unless($report->status === ReportStatus::Open, 409, __('This report was already handled.'));
    }

    // Reports about users can be added later. This page only handles listings.
    private function ensureAboutListing(Report $report): void
    {
        abort_unless($report->reportable instanceof Listing, 404);
    }
}
