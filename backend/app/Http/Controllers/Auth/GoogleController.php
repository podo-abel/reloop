<?php

namespace App\Http\Controllers\Auth;

use App\Enums\ActivityAction;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;
use Symfony\Component\HttpFoundation\RedirectResponse as SymfonyRedirect;
use Throwable;

// "Continue with Google". The browser leaves our site, the person picks a Google account,
// and Google sends them back to callback() with who they are.
class GoogleController extends Controller
{
    public function redirect(): SymfonyRedirect
    {
        return Socialite::driver('google')->redirect();
    }

    public function callback(Request $request): RedirectResponse
    {
        // This fails if the person pressed "Cancel" on Google, or the link was tampered with.
        try {
            $google = Socialite::driver('google')->user();
        } catch (Throwable) {
            return $this->backToSignIn('failed');
        }

        // Find the account by Google id first, then by email. Google has already checked
        // that the person owns this email, so linking the two accounts is safe.
        $user = User::where('google_id', $google->getId())->first()
            ?? User::where('email', $google->getEmail())->first();

        if ($user && ! $user->hasRole(UserRole::Customer)) {
            ActivityLog::record(ActivityAction::LoginBlocked, "{$user->name} tried to sign in to a staff account with Google", $user);

            return $this->backToSignIn('staff');
        }

        if ($user && ! $user->isActive()) {
            ActivityLog::record(ActivityAction::LoginBlocked, "{$user->name} tried to sign in with Google while suspended", $user);

            return $this->backToSignIn('suspended');
        }

        if (! $user) {
            $user = $this->createAccount($google->getName(), $google->getEmail());
        }

        // Remember the Google id for next time. This also links an older password account.
        if ($user->google_id === null) {
            $user->google_id = $google->getId();
            $user->email_verified_at ??= now();
            $user->save();
        }

        Auth::guard('web')->login($user, remember: true);
        $request->session()->regenerate();

        ActivityLog::record(ActivityAction::Login, "{$user->name} signed in with Google", $user, actor: $user);

        // New Google users still need to add a phone number.
        $page = $user->hasPhone() ? '/' : '/complete-profile';

        return redirect()->away(config('app.frontend_url').$page);
    }

    private function createAccount(?string $name, string $email): User
    {
        // New accounts are always customers, like the normal sign-up form.
        $user = User::create([
            'name' => $name ?: strstr($email, '@', true),
            'email' => $email,
        ]);

        ActivityLog::record(ActivityAction::Registered, "{$user->name} created an account with Google", $user, actor: $user);

        return $user;
    }

    // The sign-in page reads ?google=... and shows the right message.
    private function backToSignIn(string $reason): RedirectResponse
    {
        return redirect()->away(config('app.frontend_url').'/sign-in?google='.$reason);
    }
}
