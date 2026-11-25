<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // The person can type their email or their phone number in the same box.
            'login' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
        ];
    }

    // Tells us which database column to check.
    public function loginField(): string
    {
        return str_contains($this->input('login'), '@') ? 'email' : 'phone';
    }
}
