<?php

namespace App\Http\Controllers\Admin;

use App\Enums\ActivityAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveCategoryRequest;
use App\Http\Resources\AdminCategoryResource;
use App\Models\ActivityLog;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    // Main categories with their subcategories. The counts include every listing,
    // also drafts and sold ones, because those keep a category from being deleted.
    public function index(): AnonymousResourceCollection
    {
        $categories = Category::whereNull('parent_id')
            ->withCount('listings')
            ->with(['children' => fn ($children) => $children->withCount('listings')])
            ->orderBy('position')
            ->get();

        return AdminCategoryResource::collection($categories);
    }

    public function store(SaveCategoryRequest $request): JsonResponse
    {
        $category = new Category($request->validated());
        $category->slug = $this->makeSlug($category);

        // New ones go to the end of their group.
        $category->position = Category::where('parent_id', $category->parent_id)->max('position') + 1;
        $category->save();

        ActivityLog::record(
            ActivityAction::CategoryCreated,
            "{$request->user()->name} added the category \"{$category->name}\"",
            $category,
        );

        return (new AdminCategoryResource($category))->response()->setStatusCode(201);
    }

    // Changes the names only. The slug stays, so links people saved keep working.
    public function update(SaveCategoryRequest $request, Category $category): AdminCategoryResource
    {
        $oldName = $category->name;
        $category->update($request->validated());

        $change = $oldName === $category->name
            ? "changed the translations of the category \"{$category->name}\""
            : "renamed the category \"{$oldName}\" to \"{$category->name}\"";

        ActivityLog::record(ActivityAction::CategoryUpdated, "{$request->user()->name} {$change}", $category);

        return new AdminCategoryResource($category);
    }

    // Moves a category one place up or down inside its group.
    public function move(Request $request, Category $category): Response
    {
        $data = $request->validate(['direction' => ['required', Rule::in(['up', 'down'])]]);

        DB::transaction(function () use ($category, $data) {
            $group = Category::where('parent_id', $category->parent_id)
                ->orderBy('position')
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->all();

            $from = array_search($category->id, array_column($group, 'id'));
            $to = $data['direction'] === 'up' ? $from - 1 : $from + 1;

            // Already first or last.
            if (! isset($group[$to])) {
                return;
            }

            [$group[$from], $group[$to]] = [$group[$to], $group[$from]];

            foreach ($group as $index => $item) {
                $item->update(['position' => $index + 1]);
            }
        });

        return response()->noContent();
    }

    // Only an empty category can be deleted, so no listing is left without one.
    public function destroy(Request $request, Category $category): Response
    {
        abort_if($category->children()->exists(), 409, 'Delete its subcategories first.');
        abort_if($category->listings()->exists(), 409, 'This category has listings, so it cannot be deleted.');

        $category->delete();

        ActivityLog::record(
            ActivityAction::CategoryDeleted,
            "{$request->user()->name} deleted the category \"{$category->name}\"",
        );

        return response()->noContent();
    }

    // The name in web addresses, like "electronics-phones". A number is added when it is taken.
    private function makeSlug(Category $category): string
    {
        $base = Str::slug($category->parent?->name.' '.$category->name) ?: 'category';
        $slug = $base;
        $number = 2;

        while (Category::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$number++;
        }

        return $slug;
    }
}
