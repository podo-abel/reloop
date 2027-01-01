<?php

namespace App\Http\Requests\Ratings;

use Illuminate\Foundation\Http\FormRequest;

class ReplyToRatingRequest extends FormRequest
{
    // The controller checks that the rating is about this seller.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reply' => ['required', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'reply.required' => __('Write a reply first.'),
            'reply.max' => __('The reply can be at most :max characters.'),
        ];
    }
}
