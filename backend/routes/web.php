<?php

use App\Http\Controllers\Auth\GoogleController;
use App\Http\Middleware\CheckMaintenance;
use Illuminate\Support\Facades\Route;

// This server only serves the API. The website itself is the React app.
Route::get('/', function () {
    return response()->json([
        'name' => 'Reloop API',
        'status' => 'ok',
    ]);
});

// "Continue with Google". These are web routes, not API routes, because Google sends the browser
// back here directly, and the sign-in session only starts on web routes for that kind of visit.
// They still start with /api so the React dev server passes them on to Laravel.
Route::middleware(CheckMaintenance::class)->group(function () {
    Route::get('/api/auth/google/redirect', [GoogleController::class, 'redirect']);
    Route::get('/api/auth/google/callback', [GoogleController::class, 'callback']);
});
