<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ActivityAction;
use App\Enums\ListingStatus;
use App\Enums\ReportStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\ListingResource;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Listing;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

// The admin sees every listing in every status, and can remove a bad one.
// Approving is the worker's job, so there is no approve button here.
class ListingController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::enum(ListingStatus::class)],
            'category' => ['nullable', 'integer', 'exists:categories,id'],
        ]);

        $query = Listing::with(['category', 'coverImage', 'seller'])
            ->withCount(['reports as open_reports_count' => fn ($reports) => $reports->where('status', ReportStatus::Open)])
            ->latest('id');

        if (! empty($filters['q'])) {
            $search = '%'.$filters['q'].'%';

            $query->where(function ($inner) use ($search) {
                $inner->where('title', 'like', $search)
                    ->orWhereHas('seller', fn ($seller) => $seller->where('name', 'like', $search));
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['category'])) {
            $query->whereIn('category_id', Category::findOrFail($filters['category'])->idsWithChildren());
        }

        return ListingResource::collection($query->paginate(20)->withQueryString());
    }

    // One listing with all photos and everything the staff decided about it.
    public function show(Listing $listing): ListingResource
    {
        return $this->details($listing);
    }

    // Hides the listing for good and tells the seller why.
    public function remove(Request $request, Listing $listing): ListingResource
    {
        $data = $request->validate(
            ['reason' => ['required', 'string', 'max:1000']],
            ['reason.required' => __('Write a short reason.')],
        );

        $admin = $request->user();
        $closedReports = $listing->removeByStaff($admin, $data['reason']);

        ActivityLog::record(
            ActivityAction::ListingRemoved,
            "{$admin->name} removed \"{$listing->title}\"",
            $listing,
            ['reason' => $data['reason'], 'reports_closed' => $closedReports],
        );

        return $this->details($listing->fresh());
    }

    private function details(Listing $listing): ListingResource
    {
        $listing->load(['category.parent', 'images', 'seller', 'moderationDecisions.moderator'])
            ->loadCount(['reports as open_reports_count' => fn ($reports) => $reports->where('status', ReportStatus::Open)]);

        return new ListingResource($listing);
    }
}
