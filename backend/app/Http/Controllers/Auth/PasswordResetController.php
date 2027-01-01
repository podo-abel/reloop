<?php

namespace App\Http\Controllers\Auth;

use App\Enums\ActivityAction;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

use function Illuminate\Support\defer;

// "Forgot password": first we email a link, then the person chooses a new password with it.
// Laravel makes the link, keeps it in password_reset_tokens and checks that it is not too old.
class PasswordResetController extends Controller
{
    public function sendLink(Request $request): JsonResponse
    {
        $email = $request->validate(['email' => ['required', 'string', 'email', 'max:255']])['email'];

        // Sent after the answer. Otherwise a slow answer would show that the account exists.
        // Suspended people get no link.
        defer(fn () => Password::sendResetLink(['email' => $email, 'status' => UserStatus::Active->value]));

        // The same answer for every email, so nobody can find out who has an account.
        return response()->json([
            'message' => __('If this email has an account, we sent a link to it.'),
        ]);
    }

    public function reset(ResetPasswordRequest $request): JsonResponse
    {
        $details = [
            ...$request->safe()->only(['email', 'token', 'password']),
            'status' => UserStatus::Active->value,
        ];

        $result = Password::reset($details, function (User $user, string $password) {
            $user->password = $password;
            $user->must_change_password = false;
            $user->setRememberToken(Str::random(60));
            $user->save();

            // Signs them out everywhere, in case someone else was using the account.
            DB::table('sessions')->where('user_id', $user->id)->delete();

            ActivityLog::record(ActivityAction::PasswordReset, "{$user->name} reset a forgotten password", $user, actor: $user);
        });

        if ($result !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'token' => __('This link does not work any more. Ask for a new one.'),
            ]);
        }

        return response()->json(['message' => __('Your password is changed.')]);
    }
}
