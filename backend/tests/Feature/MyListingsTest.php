<?php

namespace Tests\Feature;

use App\Enums\ListingStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Listing;
use App\Models\ModerationDecision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MyListingsTest extends TestCase
{
    use RefreshDatabase;

    private User $seller;

    private Category $phones;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
        $this->seller = User::factory()->create();
        $this->phones = Category::factory()->create(['parent_id' => Category::factory()]);
    }

    // A 1 x 1 pixel PNG. Real image bytes, so the "image" rule accepts it.
    private function photo(): UploadedFile
    {
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');

        return UploadedFile::fake()->createWithContent('photo.png', $png);
    }

    private function listing(ListingStatus $status, int $photos = 2): Listing
    {
        $listing = Listing::factory()->create([
            'seller_id' => $this->seller->id,
            'category_id' => $this->phones->id,
            'status' => $status,
        ]);

        for ($i = 0; $i < $photos; $i++) {
            $listing->images()->create(['path' => "listings/{$listing->id}/{$i}.jpg", 'position' => $i]);
        }

        return $listing;
    }

    private function editForm(Listing $listing, array $changes = []): array
    {
        return array_merge([
            'title' => 'iPhone 13, 128GB, new battery',
            'category_id' => $this->phones->id,
            'description' => 'Used for one year, no scratches, battery replaced last month.',
            'price' => 42000,
            'quantity' => 1,
            'negotiable' => false,
            'condition' => 'good',
            'city' => 'Addis Ababa',
            'area' => 'Bole',
            'photos' => $listing->images->pluck('id')->all(),
            'submit' => false,
        ], $changes);
    }

    public function test_sellers_see_only_their_own_listings(): void
    {
        $this->listing(ListingStatus::Draft);
        $this->listing(ListingStatus::Approved);
        Listing::factory()->approved()->create();

        $this->actingAs($this->seller)->getJson('/api/my/listings')->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_the_workers_reason_is_shown(): void
    {
        $listing = $this->listing(ListingStatus::ChangesRequested);
        ModerationDecision::create([
            'listing_id' => $listing->id,
            'moderator_id' => User::factory()->create(['role' => UserRole::Worker])->id,
            'decision' => 'changes_requested',
            'reason' => 'Please add a photo of the back.',
        ]);

        $this->actingAs($this->seller)->getJson('/api/my/listings')
            ->assertJsonPath('data.0.review.decision', 'changes_requested')
            ->assertJsonPath('data.0.review.reason', 'Please add a photo of the back.');
    }

    public function test_editing_a_draft_keeps_it_a_draft(): void
    {
        $listing = $this->listing(ListingStatus::Draft);

        $this->actingAs($this->seller)
            ->putJson("/api/my/listings/{$listing->id}", $this->editForm($listing))
            ->assertOk()
            ->assertJsonPath('data.title', 'iPhone 13, 128GB, new battery')
            ->assertJsonPath('data.status', 'draft');
    }

    public function test_editing_a_live_listing_sends_it_back_for_review(): void
    {
        $listing = $this->listing(ListingStatus::Approved);

        $this->actingAs($this->seller)
            ->putJson("/api/my/listings/{$listing->id}", $this->editForm($listing))
            ->assertJsonPath('data.status', 'pending_review');

        // Buyers can no longer see it until a worker checks it again.
        $this->getJson("/api/listings/{$listing->id}")->assertNotFound();
    }

    public function test_photos_can_be_removed_reordered_and_added(): void
    {
        $listing = $this->listing(ListingStatus::Draft, photos: 3);
        [$first, $second, $third] = $listing->images->pluck('id')->all();

        // Drop the first photo, make the third the cover, and add a new one at the end.
        $this->actingAs($this->seller)
            ->putJson("/api/my/listings/{$listing->id}", $this->editForm($listing, [
                'photos' => [$third, $second, $this->photo()],
            ]))
            ->assertOk()
            ->assertJsonCount(3, 'data.images')
            ->assertJsonPath('data.images.0.id', $third)
            ->assertJsonPath('data.images.1.id', $second);

        $this->assertNull($listing->images()->find($first));
    }

    public function test_photos_from_another_listing_cannot_be_used(): void
    {
        $listing = $this->listing(ListingStatus::Draft);
        $other = Listing::factory()->create();
        $otherPhoto = $other->images()->create(['path' => 'x.jpg', 'position' => 0]);

        $this->actingAs($this->seller)
            ->putJson("/api/my/listings/{$listing->id}", $this->editForm($listing, ['photos' => [$otherPhoto->id]]))
            ->assertJsonValidationErrors('photos.0');
    }

    public function test_nobody_can_edit_someone_elses_listing(): void
    {
        $listing = $this->listing(ListingStatus::Draft);
        $stranger = User::factory()->create();

        $this->actingAs($stranger)->getJson("/api/my/listings/{$listing->id}")->assertForbidden();
        $this->actingAs($stranger)->putJson("/api/my/listings/{$listing->id}", $this->editForm($listing))->assertForbidden();
        $this->actingAs($stranger)->deleteJson("/api/my/listings/{$listing->id}")->assertForbidden();
    }

    public function test_a_listing_waiting_for_review_cannot_be_edited(): void
    {
        $listing = $this->listing(ListingStatus::PendingReview);

        $this->actingAs($this->seller)
            ->putJson("/api/my/listings/{$listing->id}", $this->editForm($listing))
            ->assertForbidden();
    }

    public function test_a_draft_can_be_sent_for_review(): void
    {
        $listing = $this->listing(ListingStatus::Draft);

        $this->actingAs($this->seller)
            ->postJson("/api/my/listings/{$listing->id}/send-for-review")
            ->assertJsonPath('data.status', 'pending_review');
    }

    public function test_a_draft_can_be_deleted_with_its_photos(): void
    {
        $listing = $this->listing(ListingStatus::Draft, photos: 0);
        $listing->images()->create(['path' => $this->photo()->store("listings/{$listing->id}", 'public'), 'position' => 0]);

        $this->actingAs($this->seller)->deleteJson("/api/my/listings/{$listing->id}")->assertNoContent();

        $this->assertNull(Listing::find($listing->id));
        Storage::disk('public')->assertDirectoryEmpty("listings/{$listing->id}");
    }

    public function test_a_live_listing_cannot_be_deleted_but_can_be_taken_down(): void
    {
        $listing = $this->listing(ListingStatus::Approved);

        $this->actingAs($this->seller)->deleteJson("/api/my/listings/{$listing->id}")->assertForbidden();

        $this->actingAs($this->seller)
            ->postJson("/api/my/listings/{$listing->id}/take-down")
            ->assertJsonPath('data.status', 'taken_down');

        $this->getJson("/api/listings/{$listing->id}")->assertNotFound();
    }

    public function test_a_taken_down_listing_can_go_back_to_review(): void
    {
        $listing = $this->listing(ListingStatus::TakenDown);

        $this->actingAs($this->seller)
            ->postJson("/api/my/listings/{$listing->id}/send-for-review")
            ->assertJsonPath('data.status', 'pending_review');
    }
}
