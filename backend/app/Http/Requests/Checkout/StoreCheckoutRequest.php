<?php

namespace App\Http\Requests\Checkout;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCheckoutRequest extends FormRequest
{
    // The route is already limited to customers.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // Checkout is one seller at a time, because each payment goes to one seller.
            'seller_id' => ['required', 'integer', Rule::exists('users', 'id')],
            'payment_method' => ['required', Rule::in(['online', 'in_person'])],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
