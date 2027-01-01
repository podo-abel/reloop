<?php

namespace Tests\Feature;

use App\Enums\ListingStatus;
use App\Enums\ReportReason;
use App\Enums\ReportStatus;
use App\Models\Category;
use App\Models\Listing;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminListingTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create(['name' => 'Selam']);
    }

    private function report(Listing $listing): Report
    {
        $report = new Report(['reporter_id' => User::factory()->create()->id, 'reason' => ReportReason::Scam]);
        $report->reportable()->associate($listing);
        $report->save();

        return $report;
    }

    public function test_only_admins_can_use_the_products_page(): void
    {
        $listing = Listing::factory()->approved()->create();

        foreach ([User::factory()->create(), User::factory()->worker()->create()] as $user) {
            $this->actingAs($user)->getJson('/api/admin/listings')->assertForbidden();
            $this->getJson("/api/admin/listings/{$listing->id}")->assertForbidden();
            $this->postJson("/api/admin/listings/{$listing->id}/remove", ['reason' => 'x'])->assertForbidden();
        }
    }

    public function test_the_list_has_every_status_and_can_be_filtered(): void
    {
        $electronics = Category::factory()->create();
        $phones = Category::factory()->create(['parent_id' => $electronics->id]);
        $hanna = User::factory()->create(['name' => 'Hanna Tesfaye']);

        $phone = Listing::factory()->approved()->create(['title' => 'iPhone 13', 'category_id' => $phones->id]);
        $sofa = Listing::factory()->pending()->create(['title' => 'Grey sofa', 'seller_id' => $hanna->id]);
        Listing::factory()->create(['title' => 'Old boots']);
        $this->report($phone);

        $this->actingAs($this->admin);

        $this->getJson('/api/admin/listings')->assertJsonCount(3, 'data');
        $this->getJson('/api/admin/listings?q=iphone')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.open_reports_count', 1);
        $this->getJson('/api/admin/listings?q=hanna tesfaye')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $sofa->id);
        $this->getJson('/api/admin/listings?status=pending_review')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $sofa->id);
        $this->getJson("/api/admin/listings?category={$electronics->id}")->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $phone->id);
        $this->getJson('/api/admin/listings?status=wrong')->assertJsonValidationErrors('status');
    }

    public function test_removing_a_listing_hides_it_and_tells_the_seller_why(): void
    {
        $listing = Listing::factory()->approved()->create(['title' => 'Fake watch']);
        $report = $this->report($listing);

        $this->actingAs($this->admin)
            ->postJson("/api/admin/listings/{$listing->id}/remove", ['reason' => 'This is a copy.'])
            ->assertOk()
            ->assertJsonPath('data.status', 'removed')
            ->assertJsonPath('data.open_reports_count', 0)
            ->assertJsonPath('data.decisions.0.reason', 'This is a copy.')
            ->assertJsonPath('data.decisions.0.moderator', 'Selam');

        $this->assertSame(ReportStatus::Resolved, $report->fresh()->status);
        $this->assertDatabaseHas('activity_logs', ['action' => 'listing.removed', 'description' => 'Selam removed "Fake watch"']);

        $this->getJson("/api/listings/{$listing->id}")->assertNotFound();

        $this->actingAs($listing->seller)->getJson('/api/my/listings')
            ->assertJsonPath('data.0.status', 'removed')
            ->assertJsonPath('data.0.review.reason', 'This is a copy.');
        $this->postJson("/api/my/listings/{$listing->id}/send-for-review")->assertForbidden();
    }

    public function test_a_reason_is_needed_and_a_listing_is_removed_only_once(): void
    {
        $listing = Listing::factory()->approved()->create();
        $url = "/api/admin/listings/{$listing->id}/remove";

        $this->actingAs($this->admin)->postJson($url)->assertJsonValidationErrors('reason');
        $this->assertSame(ListingStatus::Approved, $listing->fresh()->status);

        $this->postJson($url, ['reason' => 'Scam'])->assertOk();
        $this->postJson($url, ['reason' => 'Again'])->assertStatus(409);
        $this->assertDatabaseCount('moderation_decisions', 1);
    }

    public function test_staff_details_are_not_on_the_public_page(): void
    {
        $listing = Listing::factory()->approved()->create();

        $this->getJson("/api/listings/{$listing->id}")
            ->assertJsonMissingPath('data.decisions')
            ->assertJsonMissingPath('data.open_reports_count');
    }
}
