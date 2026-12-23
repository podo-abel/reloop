<?php

namespace App\Http\Requests\Worker;

use Illuminate\Foundation\Http\FormRequest;

// Used for both "dismiss" and "take down". Either way the worker must say why.
class HandleReportRequest extends FormRequest
{
    // The route is already limited to workers.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => __('Write a short reason.'),
        ];
    }
}
