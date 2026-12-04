<?php

namespace App\Http\Requests\Worker;

use App\Enums\ModerationDecisionType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewListingRequest extends FormRequest
{
    // The route is already limited to workers.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // "Removed" is for admins taking down live listings, not for the review queue.
            'decision' => ['required', Rule::enum(ModerationDecisionType::class)->except([ModerationDecisionType::Removed])],

            // The seller reads this, so a rejection or change request must explain itself.
            'reason' => ['required_unless:decision,approved', 'nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required_unless' => __('Tell the seller why, so they know what to fix.'),
        ];
    }
}
