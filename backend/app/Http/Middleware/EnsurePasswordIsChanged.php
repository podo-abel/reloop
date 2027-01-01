<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// The admin knows the starting password of new staff, so staff
// choose their own before they can do any work.
class EnsurePasswordIsChanged
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()->must_change_password) {
            abort(403, __('Change your starting password first.'));
        }

        return $next($request);
    }
}
