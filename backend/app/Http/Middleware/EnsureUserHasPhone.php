<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// Buyers and sellers call each other, so a phone number is needed before
// buying, selling or saving. Only people who signed up with Google can be missing one.
class EnsureUserHasPhone
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user()->hasPhone()) {
            abort(403, __('Add your phone number first.'));
        }

        return $next($request);
    }
}
