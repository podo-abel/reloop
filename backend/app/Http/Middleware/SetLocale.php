<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

// The React app sends the visitor's language in the Accept-Language header.
// Laravel then answers in that language: error messages, category names and so on.
class SetLocale
{
    // English, Amharic and Afaan Oromo. The first one is the default.
    public const LANGUAGES = ['en', 'am', 'om'];

    public function handle(Request $request, Closure $next): Response
    {
        App::setLocale($request->getPreferredLanguage(self::LANGUAGES));

        return $next($request);
    }
}
