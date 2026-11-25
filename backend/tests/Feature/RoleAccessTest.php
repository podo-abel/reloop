<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_cannot_open_worker_or_admin_pages(): void
    {
        $customer = User::factory()->create();

        $this->actingAs($customer)->getJson('/api/worker/overview')->assertForbidden();
        $this->actingAs($customer)->getJson('/api/admin/overview')->assertForbidden();
    }

    public function test_worker_can_open_worker_page_but_not_admin_page(): void
    {
        $worker = User::factory()->worker()->create();

        $this->actingAs($worker)->getJson('/api/worker/overview')
            ->assertOk()
            ->assertJsonStructure(['data' => ['stats' => ['pending', 'approved_today', 'rejected_today', 'total_reviewed'], 'queue']]);

        $this->actingAs($worker)->getJson('/api/admin/overview')->assertForbidden();
    }

    public function test_admin_can_open_admin_page(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->getJson('/api/admin/overview')
            ->assertOk()
            ->assertJsonStructure(['data' => ['stats' => ['users', 'sellers', 'workers', 'listings', 'published', 'pending', 'orders'], 'recent_users']]);
    }

    public function test_guest_cannot_open_staff_pages(): void
    {
        $this->getJson('/api/worker/overview')->assertUnauthorized();
        $this->getJson('/api/admin/overview')->assertUnauthorized();
    }

    public function test_suspended_staff_lose_access(): void
    {
        $worker = User::factory()->worker()->suspended()->create();

        $this->actingAs($worker)->getJson('/api/worker/overview')->assertForbidden();
    }
}
