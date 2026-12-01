<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['parent_id', 'name', 'name_am', 'name_om', 'slug', 'icon', 'position'])]
class Category extends Model
{
    use HasFactory;

    // The name in the visitor's language, or the English name if there is no translation.
    public function translatedName(): string
    {
        return match (app()->getLocale()) {
            'am' => $this->name_am ?? $this->name,
            'om' => $this->name_om ?? $this->name,
            default => $this->name,
        };
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(Category::class, 'parent_id')->orderBy('position');
    }

    public function listings(): HasMany
    {
        return $this->hasMany(Listing::class);
    }

    // The ids of this category and its subcategories.
    // Used so that "Electronics" also shows listings filed under "Phones".
    public function idsWithChildren(): array
    {
        return $this->children()->pluck('id')->push($this->id)->all();
    }
}
