<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Use it on routes like this: ->middleware('role:worker') or ->middleware('role:admin,worker')
class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        $allowed = array_map(fn (string $role) => UserRole::from($role), $roles);

        if (! $user || ! $user->hasRole(...$allowed)) {
            abort(403, __('You do not have access to this page.'));
        }

        return $next($request);
    }
}
