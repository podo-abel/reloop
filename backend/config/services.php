<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    // "Continue with Google". The keys live in .env and are never committed.
    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI'),
    ],

    // Online payments at checkout. Test keys start with CHASECK_TEST-.
    // The key lives in .env and is never committed.
    'chapa' => [
        'secret_key' => env('CHAPA_SECRET_KEY'),
        'base_url' => env('CHAPA_BASE_URL', 'https://api.chapa.global/v2'),

        // Reloop's share of every online payment. Chapa only takes whole percents.
        // The rest goes straight to the seller.
        'commission_percent' => (int) env('CHAPA_COMMISSION_PERCENT', 1),

        // Unpaid checkouts give their items back after this many minutes.
        'expires_after_minutes' => (int) env('CHAPA_EXPIRES_AFTER_MINUTES', 30),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
