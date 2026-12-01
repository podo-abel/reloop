<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SellListingTest extends TestCase
{
    use RefreshDatabase;

    private Category $phones;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
        $this->phones = Category::factory()->create(['name' => 'Phones', 'parent_id' => Category::factory()]);
    }

    // A 1 x 1 pixel PNG. Real image bytes, so the "image" rule accepts it.
    private function photo(string $name = 'photo.png'): UploadedFile
    {
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');

        return UploadedFile::fake()->createWithContent($name, $png);
    }

    private function form(array $changes = []): array
    {
        return array_merge([
            'title' => 'iPhone 13, 128GB',
            'category_id' => $this->phones->id,
            'description' => 'Used for one year, no scratches, battery at 89 percent.',
            'price' => 45000,
            'quantity' => 1,
            'negotiable' => true,
            'condition' => 'good',
            'city' => 'Addis Ababa',
            'area' => 'Bole',
            'photos' => [$this->photo('front.png'), $this->photo('back.png')],
            'submit' => true,
        ], $changes);
    }

    public function test_a_customer_can_send_a_listing_for_review(): void
    {
        $seller = User::factory()->create();

        $response = $this->actingAs($seller)->postJson('/api/my/listings', $this->form());

        $response->assertCreated()
            ->assertJsonPath('data.status', 'pending_review')
            ->assertJsonPath('data.negotiable', true)
            ->assertJsonCount(2, 'data.images');

        $listing = Listing::first();
        $this->assertSame($seller->id, $listing->seller_id);
        $this->assertNotNull($listing->submitted_at);

        // The first photo is the cover, and both files are really saved.
        $this->assertSame([0, 1], $listing->images->pluck('position')->all());
        foreach ($listing->images as $image) {
            Storage::disk('public')->assertExists($image->path);
        }

        $this->assertTrue(ActivityLog::where('action', 'listing.submitted')->exists());
    }

    public function test_a_customer_can_save_a_draft(): void
    {
        $seller = User::factory()->create();

        $this->actingAs($seller)
            ->postJson('/api/my/listings', $this->form(['submit' => false]))
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft');

        $this->assertNull(Listing::first()->submitted_at);
        $this->assertFalse(ActivityLog::where('action', 'listing.submitted')->exists());
    }

    public function test_a_new_listing_is_not_public_until_it_is_approved(): void
    {
        $this->actingAs(User::factory()->create())->postJson('/api/my/listings', $this->form());

        $this->getJson('/api/listings/'.Listing::first()->id)->assertNotFound();
        $this->getJson('/api/listings')->assertJsonCount(0, 'data');
    }

    public function test_at_least_one_photo_is_needed(): void
    {
        $this->actingAs(User::factory()->create())
            ->postJson('/api/my/listings', $this->form(['photos' => []]))
            ->assertJsonValidationErrors('photos');
    }

    public function test_no_more_than_eight_photos(): void
    {
        $photos = [];
        for ($i = 0; $i < 9; $i++) {
            $photos[] = $this->photo();
        }

        $this->actingAs(User::factory()->create())
            ->postJson('/api/my/listings', $this->form(['photos' => $photos]))
            ->assertJsonValidationErrors('photos');
    }

    public function test_photos_must_be_images(): void
    {
        $this->actingAs(User::factory()->create())
            ->postJson('/api/my/listings', $this->form(['photos' => [UploadedFile::fake()->create('notes.pdf', 10)]]))
            ->assertJsonValidationErrors('photos.0');
    }

    public function test_a_main_category_cannot_be_chosen(): void
    {
        $this->actingAs(User::factory()->create())
            ->postJson('/api/my/listings', $this->form(['category_id' => $this->phones->parent_id]))
            ->assertJsonValidationErrors('category_id');
    }

    public function test_the_city_must_be_on_the_list(): void
    {
        $this->actingAs(User::factory()->create())
            ->postJson('/api/my/listings', $this->form(['city' => 'Paris']))
            ->assertJsonValidationErrors('city');
    }

    public function test_staff_cannot_sell(): void
    {
        $worker = User::factory()->create(['role' => UserRole::Worker]);

        $this->actingAs($worker)->postJson('/api/my/listings', $this->form())->assertForbidden();
        $this->assertSame(0, Listing::count());
    }

    public function test_guests_must_sign_in_to_sell(): void
    {
        $this->postJson('/api/my/listings', $this->form())->assertUnauthorized();
    }

    public function test_the_details_page_shows_photos_seller_and_category(): void
    {
        $listing = Listing::factory()->approved()->create(['category_id' => $this->phones->id]);
        $listing->images()->create(['path' => 'listings/1/a.jpg', 'position' => 0]);

        $this->getJson("/api/listings/{$listing->id}")
            ->assertOk()
            ->assertJsonPath('data.category.name', 'Phones')
            ->assertJsonPath('data.category.parent.id', $this->phones->parent_id)
            ->assertJsonPath('data.seller.name', $listing->seller->name)
            ->assertJsonMissingPath('data.seller.email')
            ->assertJsonCount(1, 'data.images');
    }
}
