<?php

namespace App\Http\Requests\Payout;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePayoutRequest extends FormRequest
{
    // The route is already limited to customers.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // The short name (slug) of a bank or wallet from Chapa's list.
            'bank_code' => ['required', 'string', 'max:50'],

            // A bank account number, or a phone number for mobile wallets. Digits only.
            'account_number' => ['required', 'string', 'regex:/^\d{6,20}$/'],
            'account_name' => ['required', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'account_number.regex' => __('Enter only the digits of the account number.'),
        ];
    }
}
