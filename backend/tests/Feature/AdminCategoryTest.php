<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCategoryTest extends TestCase
{
    use RefreshDatabase;

    private Category $main;

    protected function setUp(): void
    {
        parent::setUp();

        $this->main = Category::factory()->create(['name' => 'Electronics', 'slug' => 'electronics', 'position' => 1]);
        $this->actingAs(User::factory()->admin()->create(['name' => 'Selam']));
    }

    private function child(string $name, int $position = 1): Category
    {
        return Category::factory()->create(['name' => $name, 'parent_id' => $this->main->id, 'position' => $position]);
    }

    public function test_only_admins_can_manage_categories(): void
    {
        foreach ([User::factory()->create(), User::factory()->worker()->create()] as $user) {
            $this->actingAs($user)->getJson('/api/admin/categories')->assertForbidden();
            $this->postJson('/api/admin/categories', ['name' => 'Books'])->assertForbidden();
            $this->deleteJson("/api/admin/categories/{$this->main->id}")->assertForbidden();
        }
    }

    public function test_the_list_counts_every_listing(): void
    {
        $phones = $this->child('Phones');
        Listing::factory()->approved()->create(['category_id' => $phones->id]);
        Listing::factory()->create(['category_id' => $phones->id]);

        $this->getJson('/api/admin/categories')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Electronics')
            ->assertJsonPath('data.0.children.0.listings_count', 2);
    }

    public function test_admin_can_add_a_main_category_and_a_subcategory(): void
    {
        $id = $this->postJson('/api/admin/categories', ['name' => 'Books', 'name_am' => 'መጻሕፍት'])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'books')
            ->json('data.id');

        $this->postJson('/api/admin/categories', ['name' => 'School books', 'parent_id' => $id])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'books-school-books');

        // The website shows it straight away, at the end of the list.
        $this->getJson('/api/categories', ['Accept-Language' => 'am'])
            ->assertJsonPath('data.1.name', 'መጻሕፍት')
            ->assertJsonPath('data.1.children.0.name', 'School books');

        $this->assertDatabaseHas('activity_logs', ['action' => 'category.created', 'description' => 'Selam added the category "Books"']);
    }

    public function test_names_are_unique_inside_a_group(): void
    {
        $this->child('Other');
        $fashion = Category::factory()->create(['name' => 'Fashion']);

        $this->postJson('/api/admin/categories', ['name' => 'Electronics'])->assertJsonValidationErrors('name');
        $this->postJson('/api/admin/categories', ['name' => 'Other', 'parent_id' => $this->main->id])->assertJsonValidationErrors('name');
        $this->postJson('/api/admin/categories', ['name' => 'Other', 'parent_id' => $fashion->id])->assertCreated();
    }

    public function test_a_subcategory_cannot_have_its_own_subcategories(): void
    {
        $phones = $this->child('Phones');

        $this->postJson('/api/admin/categories', ['name' => 'Android', 'parent_id' => $phones->id])
            ->assertJsonValidationErrors('parent_id');
    }

    public function test_two_categories_never_share_a_web_address(): void
    {
        $this->postJson('/api/admin/categories', ['name' => 'Electronics!'])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'electronics-2');
    }

    public function test_renaming_keeps_the_web_address_and_the_group(): void
    {
        $fashion = Category::factory()->create(['name' => 'Fashion']);
        $phones = $this->child('Phones');

        $this->putJson("/api/admin/categories/{$phones->id}", ['name' => 'Mobile phones', 'parent_id' => $fashion->id])
            ->assertOk()
            ->assertJsonPath('data.name', 'Mobile phones')
            ->assertJsonPath('data.slug', $phones->slug)
            ->assertJsonPath('data.parent_id', $this->main->id);

        // Saving again without a new name is fine.
        $this->putJson("/api/admin/categories/{$phones->id}", ['name' => 'Mobile phones', 'name_om' => 'Bilbilaalee'])->assertOk();

        $this->assertDatabaseHas('activity_logs', ['description' => 'Selam renamed the category "Phones" to "Mobile phones"']);
    }

    public function test_categories_can_be_moved_up_and_down(): void
    {
        $this->child('Phones', 1);
        $this->child('Laptops', 2);
        $audio = $this->child('Audio', 3);
        $url = "/api/admin/categories/{$audio->id}/move";

        $this->postJson($url, ['direction' => 'up'])->assertNoContent();
        $this->assertSame(['Phones', 'Audio', 'Laptops'], $this->main->children()->pluck('name')->all());

        $this->postJson($url, ['direction' => 'up']);
        $this->postJson($url, ['direction' => 'up'])->assertNoContent();
        $this->assertSame(['Audio', 'Phones', 'Laptops'], $this->main->children()->pluck('name')->all());

        $this->postJson($url, ['direction' => 'sideways'])->assertJsonValidationErrors('direction');
    }

    public function test_only_an_empty_category_can_be_deleted(): void
    {
        $phones = $this->child('Phones');
        $listing = Listing::factory()->create(['category_id' => $phones->id]);

        $this->deleteJson("/api/admin/categories/{$this->main->id}")->assertStatus(409);
        $this->deleteJson("/api/admin/categories/{$phones->id}")->assertStatus(409);

        $listing->delete();

        $this->deleteJson("/api/admin/categories/{$phones->id}")->assertNoContent();
        $this->deleteJson("/api/admin/categories/{$this->main->id}")->assertNoContent();
        $this->assertDatabaseCount('categories', 0);
        $this->assertDatabaseHas('activity_logs', ['action' => 'category.deleted']);
    }
}
