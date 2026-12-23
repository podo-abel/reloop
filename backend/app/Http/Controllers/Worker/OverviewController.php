<?php

namespace App\Http\Controllers\Worker;

use App\Enums\ListingStatus;
use App\Enums\ModerationDecisionType;
use App\Enums\ReportStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ListingResource;
use App\Models\Listing;
use App\Models\ModerationDecision;
use App\Models\Report;
use Illuminate\Http\JsonResponse;

class OverviewController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $today = now()->startOfDay();

        $decisionsToday = fn (ModerationDecisionType $type) => ModerationDecision::where('decision', $type)
            ->where('created_at', '>=', $today)
            ->count();

        // Oldest submissions first, so nothing waits too long.
        $queue = Listing::where('status', ListingStatus::PendingReview)
            ->with(['seller', 'category', 'coverImage'])
            ->orderBy('submitted_at')
            ->limit(10)
            ->get();

        return response()->json([
            'data' => [
                'stats' => [
                    'pending' => Listing::where('status', ListingStatus::PendingReview)->count(),
                    'approved_today' => $decisionsToday(ModerationDecisionType::Approved),
                    'rejected_today' => $decisionsToday(ModerationDecisionType::Rejected),
                    'total_reviewed' => ModerationDecision::count(),
                    'open_reports' => Report::where('status', ReportStatus::Open)->count(),
                ],
                'queue' => ListingResource::collection($queue),
            ],
        ]);
    }
}
