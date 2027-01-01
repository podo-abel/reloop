<?php

namespace App\Http\Requests\Chat;

use Illuminate\Foundation\Http\FormRequest;

// The "Mark as sold" box in the chat.
class StoreSaleRequest extends FormRequest
{
    // The controller checks that the user is the seller.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // What the buyer really paid for each item, in whole Birr.
            'price' => ['required', 'integer', 'min:1', 'max:100000000'],
            'quantity' => ['required', 'integer', 'min:1'],
        ];
    }
}
