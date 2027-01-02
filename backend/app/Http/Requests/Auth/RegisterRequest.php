<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],

            // Ethiopian numbers, for example +251911234567 or 0911234567.
            'phone' => ['required', 'string', 'regex:/^(\+251|0)[79]\d{8}$/', 'unique:users,phone'],

            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
            'terms' => ['accepted'],

            // Optional. Same rules as on "My profile".
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex' => __('Enter an Ethiopian phone number, for example 0911234567.'),
            'terms.accepted' => __('You need to accept the terms to create an account.'),
        ];
    }
}
