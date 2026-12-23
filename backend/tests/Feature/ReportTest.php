<?php

namespace Tests\Feature;

use App\Enums\ListingStatus;
use App\Enums\ReportReason;
use App\Enums\ReportStatus;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Listing;
use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReportTest extends TestCase
{
    use RefreshDatabase;

    private User $customer;

    private User $worker;

    private Listing $listing;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::factory()->create();
        $this->worker = User::factory()->create(['role' => UserRole::Worker]);
        $this->listing = Listing::factory()->approved()->create(['title' => 'Samsung TV']);
    }

    // Helper: a report from someone else about the test listing.
    private function makeReport(?Listing $listing = null): Report
    {
        $report = new Report([
            'reporter_id' => User::factory()->create()->id,
            'reason' => ReportReason::Scam,
            'details' => 'The seller asked me to pay before meeting.',
        ]);
        $report->reportable()->associate($listing ?? $this->listing);
        $report->save();

        return $report;
    }

    // Sending a report

    public function test_customer_can_report_a_listing(): void
    {
        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$this->listing->id}/reports", [
                'reason' => 'fake_or_stolen',
                'details' => 'This photo is from another website.',
            ])
            ->assertCreated();

        $this->assertDatabaseHas('reports', [
            'reporter_id' => $this->customer->id,
            'reportable_id' => $this->listing->id,
            'reason' => 'fake_or_stolen',
            'status' => 'open',
        ]);

        $log = ActivityLog::latest('id')->first();
        $this->assertSame('report.created', $log->action->value);
        $this->assertSame($this->customer->id, $log->user_id);
    }

    public function test_a_note_is_optional(): void
    {
        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$this->listing->id}/reports", ['reason' => 'wrong_category'])
            ->assertCreated();
    }

    public function test_reason_must_be_one_of_the_choices(): void
    {
        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$this->listing->id}/reports", ['reason' => 'i do not like it'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('reason');

        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$this->listing->id}/reports", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('reason');
    }

    public function test_note_has_a_length_limit(): void
    {
        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$this->listing->id}/reports", [
                'reason' => 'other',
                'details' => str_repeat('a', 501),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('details');
    }

    public function test_visitors_cannot_report(): void
    {
        $this->postJson("/api/listings/{$this->listing->id}/reports", ['reason' => 'scam'])
            ->assertUnauthorized();

        $this->assertDatabaseCount('reports', 0);
    }

    public function test_staff_cannot_report(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        foreach ([$this->worker, $admin] as $staff) {
            $this->actingAs($staff)
                ->postJson("/api/listings/{$this->listing->id}/reports", ['reason' => 'scam'])
                ->assertForbidden();
        }

        $this->assertDatabaseCount('reports', 0);
    }

    public function test_seller_cannot_report_their_own_listing(): void
    {
        $this->actingAs($this->listing->seller)
            ->postJson("/api/listings/{$this->listing->id}/reports", ['reason' => 'scam'])
            ->assertForbidden();

        $this->assertDatabaseCount('reports', 0);
    }

    public function test_a_customer_can_report_the_same_listing_only_once(): void
    {
        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$this->listing->id}/reports", ['reason' => 'scam'])
            ->assertCreated();

        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$this->listing->id}/reports", ['reason' => 'offensive'])
            ->assertStatus(409);

        $this->assertDatabaseCount('reports', 1);
    }

    public function test_listings_that_are_not_live_cannot_be_reported(): void
    {
        $pending = Listing::factory()->pending()->create();

        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$pending->id}/reports", ['reason' => 'scam'])
            ->assertNotFound();
    }

    public function test_reporting_is_limited_to_stop_spam(): void
    {
        $listings = Listing::factory()->approved()->count(11)->create();

        foreach ($listings->take(10) as $listing) {
            $this->actingAs($this->customer)
                ->postJson("/api/listings/{$listing->id}/reports", ['reason' => 'scam'])
                ->assertCreated();
        }

        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$listings->last()->id}/reports", ['reason' => 'scam'])
            ->assertTooManyRequests();
    }

    // Handling reports

    public function test_worker_sees_open_reports_with_the_listing_and_reporter(): void
    {
        $open = $this->makeReport();

        $handled = $this->makeReport();
        $handled->status = ReportStatus::Dismissed;
        $handled->save();

        $this->actingAs($this->worker)
            ->getJson('/api/worker/reports')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $open->id)
            ->assertJsonPath('data.0.reason', 'scam')
            ->assertJsonPath('data.0.details', 'The seller asked me to pay before meeting.')
            ->assertJsonPath('data.0.reporter.name', $open->reporter->name)
            ->assertJsonPath('data.0.listing.title', 'Samsung TV');
    }

    public function test_worker_can_open_one_report(): void
    {
        $report = $this->makeReport();
        $this->makeReport();

        $this->actingAs($this->worker)
            ->getJson("/api/worker/reports/{$report->id}")
            ->assertOk()
            ->assertJsonPath('data.listing.description', $this->listing->description)
            ->assertJsonPath('data.listing.seller.name', $this->listing->seller->name)
            ->assertJsonPath('meta.other_open_reports', 1);
    }

    public function test_worker_can_dismiss_a_report_and_the_listing_stays_live(): void
    {
        $report = $this->makeReport();

        $this->actingAs($this->worker)
            ->postJson("/api/worker/reports/{$report->id}/dismiss", ['reason' => 'The price is normal for this TV.'])
            ->assertOk()
            ->assertJsonPath('data.status', 'dismissed')
            ->assertJsonPath('data.handled_by', $this->worker->name);

        $report->refresh();
        $this->assertSame(ReportStatus::Dismissed, $report->status);
        $this->assertSame('The price is normal for this TV.', $report->resolution_note);
        $this->assertSame(ListingStatus::Approved, $this->listing->fresh()->status);

        $this->assertSame('report.dismissed', ActivityLog::latest('id')->first()->action->value);
    }

    public function test_worker_can_take_down_a_listing_and_the_seller_sees_why(): void
    {
        $report = $this->makeReport();
        $otherReport = $this->makeReport();

        $this->actingAs($this->worker)
            ->postJson("/api/worker/reports/{$report->id}/take-down", ['reason' => 'Asking for payment before meeting is not allowed.'])
            ->assertOk()
            ->assertJsonPath('data.status', 'resolved');

        $this->assertSame(ListingStatus::Removed, $this->listing->fresh()->status);

        // Every open report about this listing is closed, not only the one the worker opened.
        $this->assertSame(ReportStatus::Resolved, $otherReport->fresh()->status);

        $this->assertDatabaseHas('moderation_decisions', [
            'listing_id' => $this->listing->id,
            'moderator_id' => $this->worker->id,
            'decision' => 'removed',
        ]);

        $log = ActivityLog::latest('id')->first();
        $this->assertSame('report.listing_removed', $log->action->value);
        $this->assertSame(2, $log->properties['reports_closed']);

        // Buyers can no longer find it.
        $this->getJson("/api/listings/{$this->listing->id}")->assertNotFound();

        // The seller sees the reason on "My listings".
        $this->actingAs($this->listing->seller)
            ->getJson('/api/my/listings')
            ->assertJsonPath('data.0.status', 'removed')
            ->assertJsonPath('data.0.review.reason', 'Asking for payment before meeting is not allowed.');
    }

    public function test_the_seller_cannot_send_a_removed_listing_back_for_review(): void
    {
        $report = $this->makeReport();

        $this->actingAs($this->worker)
            ->postJson("/api/worker/reports/{$report->id}/take-down", ['reason' => 'Scam.'])
            ->assertOk();

        $this->actingAs($this->listing->seller)
            ->postJson("/api/my/listings/{$this->listing->id}/send-for-review")
            ->assertForbidden();
    }

    public function test_worker_must_give_a_reason(): void
    {
        $report = $this->makeReport();

        foreach (['dismiss', 'take-down'] as $action) {
            $this->actingAs($this->worker)
                ->postJson("/api/worker/reports/{$report->id}/{$action}", ['reason' => ''])
                ->assertStatus(422)
                ->assertJsonValidationErrors('reason');
        }

        $this->assertSame(ReportStatus::Open, $report->fresh()->status);
    }

    public function test_a_report_cannot_be_handled_twice(): void
    {
        $report = $this->makeReport();

        $this->actingAs($this->worker)
            ->postJson("/api/worker/reports/{$report->id}/dismiss", ['reason' => 'Looks fine.'])
            ->assertOk();

        $this->actingAs($this->worker)
            ->postJson("/api/worker/reports/{$report->id}/take-down", ['reason' => 'Changed my mind.'])
            ->assertStatus(409);

        $this->assertSame(ListingStatus::Approved, $this->listing->fresh()->status);
    }

    public function test_only_workers_can_handle_reports(): void
    {
        $report = $this->makeReport();
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        foreach ([$this->customer, $admin] as $user) {
            $this->actingAs($user)->getJson('/api/worker/reports')->assertForbidden();
            $this->actingAs($user)->getJson("/api/worker/reports/{$report->id}")->assertForbidden();
            $this->actingAs($user)
                ->postJson("/api/worker/reports/{$report->id}/take-down", ['reason' => 'Scam.'])
                ->assertForbidden();
        }

        $this->assertSame(ListingStatus::Approved, $this->listing->fresh()->status);
    }

    public function test_worker_overview_counts_open_reports(): void
    {
        $this->makeReport();
        $this->makeReport();

        $this->actingAs($this->worker)
            ->getJson('/api/worker/overview')
            ->assertOk()
            ->assertJsonPath('data.stats.open_reports', 2);
    }

    public function test_reports_show_in_the_admin_activity_filter(): void
    {
        $admin = User::factory()->create(['role' => UserRole::Admin]);

        $this->actingAs($this->customer)
            ->postJson("/api/listings/{$this->listing->id}/reports", ['reason' => 'scam'])
            ->assertCreated();

        $this->actingAs($admin)
            ->getJson('/api/admin/activity?group=report')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.action', 'report.created');
    }
}
