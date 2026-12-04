<?php

namespace Tests\Feature;

use App\Enums\ListingStatus;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkerReviewTest extends TestCase
{
    use RefreshDatabase;

    private User $worker;

    private Listing $listing;

    protected function setUp(): void
    {
        parent::setUp();

        $this->worker = User::factory()->create(['role' => UserRole::Worker]);
        $this->listing = Listing::factory()->pending()->create(['title' => 'iPhone 13']);
    }

    public function test_worker_sees_everything_the_seller_wrote(): void
    {
        $this->listing->images()->create(['path' => 'listings/1/0.jpg', 'position' => 0]);

        $this->actingAs($this->worker)
            ->getJson("/api/worker/listings/{$this->listing->id}")
            ->assertOk()
            ->assertJsonPath('data.title', 'iPhone 13')
            ->assertJsonPath('data.description', $this->listing->description)
            ->assertJsonPath('data.seller.name', $this->listing->seller->name)
            ->assertJsonCount(1, 'data.images');
    }

    public function test_worker_can_approve_a_listing(): void
    {
        $this->actingAs($this->worker)
            ->postJson("/api/worker/listings/{$this->listing->id}/decision", ['decision' => 'approved'])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');

        $this->listing->refresh();
        $this->assertSame(ListingStatus::Approved, $this->listing->status);
        $this->assertNotNull($this->listing->published_at);

        $this->assertDatabaseHas('moderation_decisions', [
            'listing_id' => $this->listing->id,
            'moderator_id' => $this->worker->id,
            'decision' => 'approved',
        ]);
        $this->assertSame('listing.approved', ActivityLog::latest('id')->first()->action->value);

        // It is public now.
        $this->getJson('/api/listings')->assertJsonPath('data.0.title', 'iPhone 13');
    }

    public function test_worker_can_reject_with_a_reason(): void
    {
        $this->actingAs($this->worker)
            ->postJson("/api/worker/listings/{$this->listing->id}/decision", [
                'decision' => 'rejected',
                'reason' => 'This item is not allowed on Reloop.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected')
            ->assertJsonPath('data.review.reason', 'This item is not allowed on Reloop.');

        $this->getJson('/api/listings')->assertJsonCount(0, 'data');
    }

    public function test_worker_can_request_changes_and_the_seller_sees_the_reason(): void
    {
        $this->actingAs($this->worker)
            ->postJson("/api/worker/listings/{$this->listing->id}/decision", [
                'decision' => 'changes_requested',
                'reason' => 'Please add a photo of the back.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'changes_requested');

        $this->actingAs($this->listing->seller)
            ->getJson('/api/my/listings')
            ->assertJsonPath('data.0.review.reason', 'Please add a photo of the back.');
    }

    public function test_reject_and_request_changes_need_a_reason(): void
    {
        foreach (['rejected', 'changes_requested'] as $decision) {
            $this->actingAs($this->worker)
                ->postJson("/api/worker/listings/{$this->listing->id}/decision", ['decision' => $decision])
                ->assertUnprocessable()
                ->assertJsonValidationErrors('reason');
        }

        $this->assertSame(ListingStatus::PendingReview, $this->listing->fresh()->status);
    }

    public function test_only_listings_waiting_for_review_can_be_decided(): void
    {
        $approved = Listing::factory()->approved()->create();

        $this->actingAs($this->worker)
            ->postJson("/api/worker/listings/{$approved->id}/decision", ['decision' => 'rejected', 'reason' => 'No'])
            ->assertStatus(409);

        $this->assertSame(ListingStatus::Approved, $approved->fresh()->status);
    }

    public function test_customers_and_admins_cannot_review(): void
    {
        $customer = User::factory()->create();
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        foreach ([$customer, $admin] as $user) {
            $this->actingAs($user)
                ->postJson("/api/worker/listings/{$this->listing->id}/decision", ['decision' => 'approved'])
                ->assertForbidden();
        }

        $this->assertSame(ListingStatus::PendingReview, $this->listing->fresh()->status);
    }
}
