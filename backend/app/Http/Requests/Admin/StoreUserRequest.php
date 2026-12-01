<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StoreUserRequest extends FormRequest
{
    // The route is already limited to admins, so anyone who gets here may create users.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'regex:/^(\+251|0)[79]\d{8}$/', 'unique:users,phone'],
            'role' => ['required', Rule::enum(UserRole::class)],
            'city' => ['nullable', 'string', 'max:100'],

            // A starting password. The admin gives it to the new person privately.
            'password' => ['required', Password::min(8)->letters()->numbers()],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex' => __('Enter an Ethiopian phone number, for example 0911234567.'),
        ];
    }
}
