<?php

namespace App\Http\Controllers;

use App\Enums\ActivityAction;
use App\Enums\ListingStatus;
use App\Http\Requests\Reports\StoreReportRequest;
use App\Models\ActivityLog;
use App\Models\Listing;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

// A customer tells our team that something is wrong with a listing.
class ReportController extends Controller
{
    public function store(StoreReportRequest $request, Listing $listing): JsonResponse
    {
        $user = $request->user();

        // Only live listings can be reported. Others are hidden from buyers anyway.
        abort_unless($listing->status === ListingStatus::Approved, 404);

        Gate::authorize('report', $listing);

        // One report per person per listing, so nobody can flood the queue.
        $alreadyReported = $listing->reports()->where('reporter_id', $user->id)->exists();
        abort_if($alreadyReported, 409, __('You already reported this listing. Our team is checking it.'));

        $report = $listing->reports()->create([
            'reporter_id' => $user->id,
            'reason' => $request->validated('reason'),
            'details' => $request->validated('details'),
        ]);

        ActivityLog::record(
            ActivityAction::ReportCreated,
            "{$user->name} reported \"{$listing->title}\" ({$report->reason->label()})",
            $listing,
            ['report_id' => $report->id, 'reason' => $report->reason->value],
        );

        return response()->json([
            'message' => __('Thank you. Our team will check this listing.'),
        ], 201);
    }
}
