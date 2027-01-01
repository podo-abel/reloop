<?php

use App\Http\Middleware\CheckMaintenance;
use App\Http\Middleware\EnsurePasswordIsChanged;
use App\Http\Middleware\EnsureUserHasPhone;
use App\Http\Middleware\EnsureUserHasRole;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\SetLocale;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Lets the React app sign in with a normal session cookie through Sanctum.
        $middleware->statefulApi();

        // Answer every API request in the language the visitor chose.
        // During maintenance, only staff get past the second one.
        $middleware->api(prepend: [SetLocale::class], append: [CheckMaintenance::class]);

        $middleware->alias([
            'role' => EnsureUserHasRole::class,
            'phone' => EnsureUserHasPhone::class,
            'own-password' => EnsurePasswordIsChanged::class,
            'active' => EnsureUserIsActive::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );
    })->create();
