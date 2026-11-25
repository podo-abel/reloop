<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ListingStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\ActivityLogResource;
use App\Http\Resources\UserResource;
use App\Models\ActivityLog;
use App\Models\Listing;
use App\Models\Order;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class OverviewController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'data' => [
                'stats' => [
                    'users' => User::where('role', UserRole::Customer)->count(),

                    // A seller is any customer who has listed at least one product.
                    'sellers' => Listing::distinct('seller_id')->count('seller_id'),

                    'workers' => User::where('role', UserRole::Worker)->count(),
                    'listings' => Listing::count(),
                    'published' => Listing::where('status', ListingStatus::Approved)->count(),
                    'pending' => Listing::where('status', ListingStatus::PendingReview)->count(),
                    'orders' => Order::count(),
                ],
                'recent_users' => UserResource::collection(User::latest('id')->limit(6)->get()),
                'recent_activity' => ActivityLogResource::collection(ActivityLog::with('user')->latest('id')->limit(8)->get()),
            ],
        ]);
    }
}
