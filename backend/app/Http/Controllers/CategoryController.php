<?php

namespace App\Http\Controllers;

use App\Http\Resources\CategoryResource;
use App\Models\Category;
use App\Models\Listing;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CategoryController extends Controller
{
    // Main categories with their subcategories and how many public listings each has.
    public function index(): AnonymousResourceCollection
    {
        $categories = Category::whereNull('parent_id')
            ->with('children')
            ->orderBy('position')
            ->get();

        // Count public listings per category id in one query.
        $counts = Listing::published()
            ->selectRaw('category_id, count(*) as total')
            ->groupBy('category_id')
            ->pluck('total', 'category_id');

        foreach ($categories as $category) {
            foreach ($category->children as $child) {
                $child->listing_count = $counts[$child->id] ?? 0;
            }

            // A main category also counts everything in its subcategories.
            $category->listing_count = ($counts[$category->id] ?? 0) + $category->children->sum('listing_count');
        }

        return CategoryResource::collection($categories);
    }
}
