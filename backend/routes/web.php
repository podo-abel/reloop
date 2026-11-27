<?php

use Illuminate\Support\Facades\Route;

// This server only serves the API. The website itself is the React app.
Route::get('/', function () {
    return response()->json([
        'name' => 'Reloop API',
        'status' => 'ok',
    ]);
});
