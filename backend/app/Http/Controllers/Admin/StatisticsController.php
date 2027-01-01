<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ListingStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Listing;
use App\Models\User;
use App\Services\Statistics;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

// How Reloop is doing over time: the last 30 days by day, or the last 12 months by month.
class StatisticsController extends Controller
{
    public function __invoke(Request $request, Statistics $statistics): JsonResponse
    {
        $filters = $request->validate([
            'period' => ['nullable', Rule::in(['30d', '12m'])],
        ]);

        $period = $filters['period'] ?? '30d';
        $byMonth = $period === '12m';

        // Days and months start at midnight in Ethiopia, not in UTC.
        $now = now(Statistics::TIMEZONE);
        $from = $byMonth
            ? $now->copy()->startOfMonth()->subMonths(11)
            : $now->copy()->startOfDay()->subDays(29);

        // The same stretch of time just before, so a half finished month
        // is not compared with a full one.
        $previousFrom = $byMonth ? $from->copy()->subYear() : $from->copy()->subDays(30);
        $previousTo = $byMonth ? $now->copy()->subYearNoOverflow() : $now->copy()->subDays(30);

        $sales = $statistics->sales($from, $now);
        $customers = $statistics->createdDates(User::where('role', UserRole::Customer), $from, $now);
        $listings = $statistics->createdDates(Listing::where('status', '!=', ListingStatus::Draft), $from, $now);

        $previousSales = $statistics->sales($previousFrom, $previousTo);
        $previousCustomers = $statistics->createdDates(User::where('role', UserRole::Customer), $previousFrom, $previousTo);
        $previousListings = $statistics->createdDates(Listing::where('status', '!=', ListingStatus::Draft), $previousFrom, $previousTo);

        $waiting = Listing::where('status', ListingStatus::PendingReview);

        return response()->json([
            'data' => [
                'period' => $period,
                'totals' => [
                    'sales_amount' => ['now' => $sales->sum('total'), 'before' => $previousSales->sum('total')],
                    'sales' => ['now' => $sales->count(), 'before' => $previousSales->count()],
                    'commission' => ['now' => $sales->sum('commission'), 'before' => $previousSales->sum('commission')],
                    'customers' => ['now' => $customers->count(), 'before' => $previousCustomers->count()],
                    'listings' => ['now' => $listings->count(), 'before' => $previousListings->count()],
                ],
                'series' => $statistics->series($from, $now, $byMonth, $sales, $customers, $listings),
                'categories' => $statistics->topCategories($sales),

                // How things are right now. The period does not change these.
                'review' => [
                    'waiting' => $waiting->count(),
                    'oldest_submitted_at' => $waiting->oldest('submitted_at')->first()?->submitted_at?->toIso8601String(),
                ],
            ],
        ]);
    }
}
