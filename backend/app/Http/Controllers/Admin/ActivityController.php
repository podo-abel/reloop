<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ActivityAction;
use App\Http\Controllers\Controller;
use App\Http\Resources\ActivityLogResource;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class ActivityController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'group' => ['nullable', Rule::in(['auth', 'user', 'listing', 'report', 'order', 'rating', 'category', 'system'])],
            'action' => ['nullable', Rule::enum(ActivityAction::class)],
            'q' => ['nullable', 'string', 'max:100'],
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $query = ActivityLog::with('user')->latest('id');

        if (! empty($filters['group'])) {
            $query->where('action', 'like', $filters['group'].'.%');
        }

        if (! empty($filters['action'])) {
            $query->where('action', $filters['action']);
        }

        if (! empty($filters['q'])) {
            $query->where('description', 'like', '%'.$filters['q'].'%');
        }

        if (! empty($filters['user_id'])) {
            $query->where('user_id', $filters['user_id']);
        }

        return ActivityLogResource::collection($query->paginate(25)->withQueryString());
    }
}
