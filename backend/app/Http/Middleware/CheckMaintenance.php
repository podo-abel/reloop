<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

// While maintenance mode is on, visitors and customers get a "back soon" answer.
// Staff can still work. Laravel's own "down" command would lock staff out too.
class CheckMaintenance
{
    // Needed for staff to sign in, and for Chapa to tell us about payments
    // that were started before maintenance.
    private const ALWAYS_OPEN = [
        'api/login',
        'api/logout',
        'api/forgot-password',
        'api/reset-password',
        'api/user',
        'api/payments/chapa/webhook',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->is(self::ALWAYS_OPEN) || ! Setting::maintenanceIsOn() || $request->user()?->role->isStaff()) {
            return $next($request);
        }

        // The browser opens the Google pages directly, so it needs a page and not JSON.
        if ($request->is('api/auth/google/*')) {
            return redirect(config('app.frontend_url').'/');
        }

        return response()->json([
            'message' => __('Reloop is under maintenance. Please come back soon.'),
            'maintenance' => true,
        ], 503);
    }
}
