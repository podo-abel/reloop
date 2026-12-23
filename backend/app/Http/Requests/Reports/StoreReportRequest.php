<?php

namespace App\Http\Requests\Reports;

use App\Enums\ReportReason;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreReportRequest extends FormRequest
{
    // The controller checks the ListingPolicy, so the seller cannot report their own listing.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reason' => ['required', Rule::enum(ReportReason::class)],

            // A short note is optional. It helps the worker find the problem faster.
            'details' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => __('Pick a reason.'),
            'details.max' => __('The note can be at most :max characters.'),
        ];
    }
}
