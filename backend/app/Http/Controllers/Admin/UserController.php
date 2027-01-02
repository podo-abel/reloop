<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ActivityAction;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Resources\UserResource;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', Rule::enum(UserRole::class)],
            'status' => ['nullable', Rule::enum(UserStatus::class)],
        ]);

        $query = User::query()->latest('id');

        if (! empty($filters['q'])) {
            $search = '%'.$filters['q'].'%';

            $query->where(function ($inner) use ($search) {
                $inner->where('name', 'like', $search)
                    ->orWhere('email', 'like', $search)
                    ->orWhere('phone', 'like', $search);
            });
        }

        if (! empty($filters['role'])) {
            $query->where('role', $filters['role']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        return UserResource::collection($query->paginate(15)->withQueryString());
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        $user = User::create($request->safe()->only(['name', 'email', 'phone', 'password', 'city']));

        // Role is not fillable, so only this admin-only action can set it.
        $user->role = UserRole::from($request->input('role'));

        // Staff choose their own password the first time they sign in.
        $user->must_change_password = $user->role->isStaff();
        $user->save();

        ActivityLog::record(
            ActivityAction::UserCreated,
            "{$request->user()->name} created the {$user->role->value} account for {$user->name}",
            $user,
        );

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    public function updateStatus(Request $request, User $user): UserResource
    {
        $data = $request->validate([
            'status' => ['required', Rule::enum(UserStatus::class)],
        ]);

        // An admin cannot lock themselves out by mistake.
        abort_if($user->is($request->user()), 422, 'You cannot change the status of your own account.');

        $user->status = UserStatus::from($data['status']);
        $user->save();

        $suspended = $user->status === UserStatus::Suspended;

        ActivityLog::record(
            $suspended ? ActivityAction::UserSuspended : ActivityAction::UserReactivated,
            $suspended
                ? "{$request->user()->name} suspended {$user->name}"
                : "{$request->user()->name} reactivated {$user->name}",
            $user,
        );

        return new UserResource($user);
    }

    // For photos that are offensive or show somebody else.
    public function removePhoto(Request $request, User $user): UserResource
    {
        $user->changePhoto(null);

        ActivityLog::record(
            ActivityAction::UserPhotoRemoved,
            "{$request->user()->name} removed the profile photo of {$user->name}",
            $user,
        );

        return new UserResource($user);
    }
}
