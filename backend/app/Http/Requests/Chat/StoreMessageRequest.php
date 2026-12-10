<?php

namespace App\Http\Requests\Chat;

use Illuminate\Foundation\Http\FormRequest;

class StoreMessageRequest extends FormRequest
{
    // The controller checks that the user belongs to the chat.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // A message needs text, a photo, or both.
            'body' => ['required_without:photo', 'nullable', 'string', 'max:2000'],

            // One photo per message. The browser makes it smaller first, so this is rarely reached.
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ];
    }

    public function messages(): array
    {
        return [
            'body.required_without' => __('Write a message first.'),
            'body.max' => __('A message can be at most :max characters.'),
        ];
    }
}
