<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\ListingController;
use App\Http\Controllers\Worker;
use Illuminate\Support\Facades\Route;

// Public: anyone can browse without an account.
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/listings', [ListingController::class, 'index']);
Route::get('/listings/{listing}', [ListingController::class, 'show']);

// Sign in and sign up. Limited to 6 tries a minute to slow down password guessing.
Route::middleware('throttle:6,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Everything below needs a signed-in, active account.
Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/cart', [CartController::class, 'index']);

    // Product moderators only.
    Route::middleware('role:worker')->prefix('worker')->group(function () {
        Route::get('/overview', Worker\OverviewController::class);
    });

    // Admins only.
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/overview', Admin\OverviewController::class);

        Route::get('/users', [Admin\UserController::class, 'index']);
        Route::post('/users', [Admin\UserController::class, 'store']);
        Route::patch('/users/{user}/status', [Admin\UserController::class, 'updateStatus']);

        Route::get('/activity', [Admin\ActivityController::class, 'index']);
    });
});
