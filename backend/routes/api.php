<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\ConversationController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\ListingController;
use App\Http\Controllers\MessageController;
use App\Http\Controllers\MyListingController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PayoutController;
use App\Http\Controllers\ProfilePhotoController;
use App\Http\Controllers\RatingController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\SellerController;
use App\Http\Controllers\Worker;
use Illuminate\Support\Facades\Route;

// Public: anyone can browse without an account.
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/listings', [ListingController::class, 'index']);
Route::get('/listings/{listing}', [ListingController::class, 'show']);
Route::get('/sellers/{seller}', [SellerController::class, 'show'])->whereNumber('seller');
Route::get('/sellers/{seller}/ratings', [SellerController::class, 'ratings'])->whereNumber('seller');

// Sign in, sign up and forgot password. Limited to 6 tries a minute to slow down password guessing.
Route::middleware('throttle:6,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [PasswordResetController::class, 'sendLink']);
    Route::post('/reset-password', [PasswordResetController::class, 'reset']);
});

// Chapa tells us a payment finished. Public, because Chapa has no account here.
// It only names the payment; the controller asks Chapa for the real result.
Route::post('/payments/chapa/webhook', [PaymentController::class, 'webhook'])
    ->middleware('throttle:60,1');

// Everything below needs a signed-in, active account.
Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::patch('/user/phone', [AuthController::class, 'updatePhone']);
    Route::put('/user/password', [AuthController::class, 'updatePassword'])->middleware('throttle:6,1');
    Route::post('/user/photo', [ProfilePhotoController::class, 'update'])->middleware('throttle:10,1');
    Route::delete('/user/photo', [ProfilePhotoController::class, 'destroy']);

    // Buying and saving. Staff accounts are for work only, so only customers can do this.
    Route::middleware(['role:customer', 'phone'])->group(function () {
        Route::get('/cart', [CartController::class, 'index']);
        Route::post('/cart/{listing}', [CartController::class, 'store']);
        Route::patch('/cart/{listing}', [CartController::class, 'update']);
        Route::delete('/cart/{listing}', [CartController::class, 'destroy']);

        // Checkout, one seller at a time: pay online with Chapa or in person.
        // Limited, because every online try holds the items for a while.
        Route::post('/checkout', [CheckoutController::class, 'store'])->middleware('throttle:6,1');
        Route::get('/payments/{payment:tx_ref}', [PaymentController::class, 'show']);
        Route::get('/orders', [OrderController::class, 'index']);

        // In person: the seller marks the order as sold. Then, or after paying online,
        // the buyer confirms receipt and can rate the seller. The OrderPolicy checks who is who.
        Route::post('/orders/{order}/sale', [OrderController::class, 'markSold']);
        Route::delete('/orders/{order}/sale', [OrderController::class, 'undoSale']);
        Route::post('/orders/{order}/received', [OrderController::class, 'received']);
        Route::put('/orders/{order}/rating', [RatingController::class, 'save'])->middleware('throttle:20,1');
        Route::post('/ratings/{rating}/reply', [RatingController::class, 'reply'])->middleware('throttle:20,1');

        // Where a seller receives online payments.
        Route::get('/payout', [PayoutController::class, 'show']);
        Route::get('/payout/banks', [PayoutController::class, 'banks']);
        Route::put('/payout', [PayoutController::class, 'update'])->middleware('throttle:6,1');

        Route::get('/favorites', [FavoriteController::class, 'index']);
        Route::post('/favorites/{listing}', [FavoriteController::class, 'store']);
        Route::delete('/favorites/{listing}', [FavoriteController::class, 'destroy']);

        // Selling. Limited to 10 new listings a minute, to stop spam.
        Route::get('/my/listings', [MyListingController::class, 'index']);
        Route::post('/my/listings', [MyListingController::class, 'store'])->middleware('throttle:10,1');
        Route::get('/my/listings/{listing}', [MyListingController::class, 'show']);
        Route::put('/my/listings/{listing}', [MyListingController::class, 'update']);
        Route::delete('/my/listings/{listing}', [MyListingController::class, 'destroy']);
        Route::post('/my/listings/{listing}/send-for-review', [MyListingController::class, 'sendForReview']);
        Route::post('/my/listings/{listing}/take-down', [MyListingController::class, 'takeDown']);

        // Chat between buyers and sellers. The ConversationPolicy keeps each chat private.
        Route::get('/conversations', [ConversationController::class, 'index']);
        Route::get('/conversations/unread-count', [ConversationController::class, 'unreadCount']);
        Route::get('/conversations/{conversation}', [ConversationController::class, 'show']);
        Route::post('/listings/{listing}/conversations', [ConversationController::class, 'store']);

        // Limited to 30 messages a minute, to stop spam.
        Route::get('/conversations/{conversation}/messages', [MessageController::class, 'index']);
        Route::post('/conversations/{conversation}/messages', [MessageController::class, 'store'])->middleware('throttle:30,1');
        Route::get('/conversations/{conversation}/messages/{message}/photo', [MessageController::class, 'photo']);

        // "Mark as sold to this buyer" in the chat. Only the seller can do it or undo it.
        Route::post('/conversations/{conversation}/sale', [SaleController::class, 'store']);
        Route::delete('/conversations/{conversation}/sale/{order}', [SaleController::class, 'destroy']);

        // Report a listing to our team. One report per listing, and at most 10 an hour, to stop spam.
        Route::post('/listings/{listing}/reports', [ReportController::class, 'store'])->middleware('throttle:10,60');
    });

    // Product moderators only.
    Route::middleware(['role:worker', 'own-password'])->prefix('worker')->group(function () {
        Route::get('/overview', Worker\OverviewController::class);

        Route::get('/listings/{listing}', [Worker\ReviewController::class, 'show']);
        Route::post('/listings/{listing}/decision', [Worker\ReviewController::class, 'decide']);

        Route::get('/reports', [Worker\ReportController::class, 'index']);
        Route::get('/reports/{report}', [Worker\ReportController::class, 'show']);
        Route::post('/reports/{report}/dismiss', [Worker\ReportController::class, 'dismiss']);
        Route::post('/reports/{report}/take-down', [Worker\ReportController::class, 'takeDown']);
    });

    // Admins only.
    Route::middleware(['role:admin', 'own-password'])->prefix('admin')->group(function () {
        Route::get('/overview', Admin\OverviewController::class);
        Route::get('/statistics', Admin\StatisticsController::class);

        Route::get('/users', [Admin\UserController::class, 'index']);
        Route::post('/users', [Admin\UserController::class, 'store']);
        Route::patch('/users/{user}/status', [Admin\UserController::class, 'updateStatus']);
        Route::delete('/users/{user}/photo', [Admin\UserController::class, 'removePhoto']);

        Route::get('/listings', [Admin\ListingController::class, 'index']);
        Route::get('/listings/{listing}', [Admin\ListingController::class, 'show']);
        Route::post('/listings/{listing}/remove', [Admin\ListingController::class, 'remove']);

        // Orders are read only here.
        Route::get('/orders', [Admin\OrderController::class, 'index']);

        Route::get('/categories', [Admin\CategoryController::class, 'index']);
        Route::post('/categories', [Admin\CategoryController::class, 'store']);
        Route::put('/categories/{category}', [Admin\CategoryController::class, 'update']);
        Route::post('/categories/{category}/move', [Admin\CategoryController::class, 'move']);
        Route::delete('/categories/{category}', [Admin\CategoryController::class, 'destroy']);

        Route::get('/activity', [Admin\ActivityController::class, 'index']);

        // Maintenance work. Backups are limited, because each try checks a password.
        Route::get('/system', [Admin\SystemController::class, 'show']);
        Route::put('/system/maintenance', [Admin\SystemController::class, 'maintenance']);
        Route::post('/system/clear-cache', [Admin\SystemController::class, 'clearCache']);
        Route::post('/system/backup', [Admin\SystemController::class, 'backup'])->middleware('throttle:6,1');
    });
});
