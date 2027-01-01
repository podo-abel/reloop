<?php

namespace App\Http\Requests\Admin;

use App\Models\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

// Used to add a category and to rename one.
class SaveCategoryRequest extends FormRequest
{
    // The route is already limited to admins.
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $category = $this->route('category');

        // A category stays where it was created, so a rename checks its own group.
        $parentId = $category ? $category->parent_id : $this->input('parent_id');

        $rules = [
            // Two groups can both have "Other", but one group cannot have it twice.
            'name' => [
                'required', 'string', 'max:60',
                Rule::unique('categories', 'name')->where('parent_id', $parentId)->ignore($category),
            ],

            // Without a translation, visitors see the English name.
            'name_am' => ['nullable', 'string', 'max:60'],
            'name_om' => ['nullable', 'string', 'max:60'],
        ];

        if (! $category) {
            // Only a main category can have subcategories, so there are never more than two levels.
            $rules['parent_id'] = ['nullable', 'integer', Rule::exists(Category::class, 'id')->whereNull('parent_id')];
        }

        return $rules;
    }

    public function messages(): array
    {
        return [
            'name.unique' => 'There is already a category with this name here.',
        ];
    }
}
