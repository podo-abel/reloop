<?php

namespace App\Http\Controllers\Auth;

use App\Enums\ActivityAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Account\UpdatePasswordRequest;
use App\Http\Requests\Account\UpdatePhoneRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        // New accounts are always customers. Role is not fillable, so it cannot be sent in.
        $user = User::create($request->safe()->only(['name', 'email', 'phone', 'password']));

        if ($request->hasFile('photo')) {
            $user->changePhoto($request->file('photo'));
        }

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        ActivityLog::record(ActivityAction::Registered, "{$user->name} created an account", $user, actor: $user);

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    public function login(LoginRequest $request): UserResource
    {
        $credentials = [
            $request->loginField() => $request->input('login'),
            'password' => $request->input('password'),
        ];

        if (! Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            // Log what was typed as the login, never the password.
            $known = User::where($request->loginField(), $request->input('login'))->first();

            ActivityLog::record(
                ActivityAction::LoginFailed,
                $known ? "Wrong password for {$known->name}" : 'Sign-in with an unknown email or phone',
                $known,
                ['login' => $request->input('login')],
            );

            throw ValidationException::withMessages([
                'login' => __('The email, phone number or password is not correct.'),
            ]);
        }

        $user = Auth::guard('web')->user();

        // Suspended people know their password, but they still cannot get in.
        if (! $user->isActive()) {
            Auth::guard('web')->logout();

            ActivityLog::record(ActivityAction::LoginBlocked, "{$user->name} tried to sign in while suspended", $user);

            throw ValidationException::withMessages([
                'login' => __('This account has been suspended. Contact support for help.'),
            ]);
        }

        // A new session id after login protects against session fixation.
        $request->session()->regenerate();

        ActivityLog::record(ActivityAction::Login, "{$user->name} signed in", $user, actor: $user);

        return new UserResource($user);
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();
        ActivityLog::record(ActivityAction::Logout, "{$user->name} signed out", $user, actor: $user);

        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json(['message' => __('Signed out.')]);
    }

    // The React app calls this on page load to find out who is signed in.
    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    // Add or change the phone number. Needed after signing up with Google.
    public function updatePhone(UpdatePhoneRequest $request): UserResource
    {
        $user = $request->user();
        $user->update(['phone' => $request->validated('phone')]);

        return new UserResource($user);
    }

    // New staff must do this before they can work, because the admin knows their starting password.
    public function updatePassword(UpdatePasswordRequest $request): UserResource
    {
        $user = $request->user();
        $user->password = $request->validated('password');
        $user->must_change_password = false;

        // "Remember me" on other devices stops working with the old password.
        $user->setRememberToken(Str::random(60));
        $user->save();

        ActivityLog::record(ActivityAction::PasswordChanged, "{$user->name} changed their password", $user, actor: $user);

        return new UserResource($user);
    }
}
