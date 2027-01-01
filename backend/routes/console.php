<?php

use App\Services\Checkout;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Checkouts the buyer never paid for give their items back, so others can buy them.
Artisan::command('payments:expire', function (Checkout $checkout) {
    $closed = $checkout->expireAbandoned();
    $this->info("Closed {$closed} unpaid checkout(s).");
})->purpose('Put items from unpaid Chapa checkouts back on sale');

Schedule::command('payments:expire')->everyFiveMinutes();

// Old "forgot password" links.
Schedule::command('auth:clear-resets')->daily();
