<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    private function newWorkerData(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Sara Worker',
            'email' => 'sara@example.com',
            'phone' => '0922334455',
            'role' => 'worker',
            'password' => 'start1234',
        ], $overrides);
    }

    public function test_admin_can_create_a_worker_and_it_is_logged(): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Selam']);

        $this->actingAs($admin)
            ->postJson('/api/admin/users', $this->newWorkerData())
            ->assertCreated()
            ->assertJsonPath('data.role', 'worker');

        $this->assertDatabaseHas('users', ['email' => 'sara@example.com', 'role' => 'worker']);
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'user.created',
            'user_id' => $admin->id,
            'description' => 'Selam created the worker account for Sara Worker',
        ]);
    }

    public function test_new_user_can_sign_in_with_the_starting_password(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->postJson('/api/admin/users', $this->newWorkerData());
        auth()->guard('web')->logout();

        $this->withHeader('Referer', 'http://localhost:5173')
            ->postJson('/api/login', ['login' => 'sara@example.com', 'password' => 'start1234'])
            ->assertOk()
            ->assertJsonPath('data.role', 'worker');
    }

    public function test_workers_and_customers_cannot_create_users(): void
    {
        $this->actingAs(User::factory()->worker()->create())
            ->postJson('/api/admin/users', $this->newWorkerData())
            ->assertForbidden();

        $this->actingAs(User::factory()->create())
            ->postJson('/api/admin/users', $this->newWorkerData(['role' => 'admin']))
            ->assertForbidden();

        $this->assertDatabaseMissing('users', ['email' => 'sara@example.com']);
    }

    public function test_create_user_form_is_checked(): void
    {
        $this->actingAs(User::factory()->admin()->create())
            ->postJson('/api/admin/users', ['role' => 'king'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'phone', 'role', 'password']);
    }

    public function test_admin_can_suspend_and_reactivate_a_user(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = User::factory()->create();

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$customer->id}/status", ['status' => 'suspended'])
            ->assertOk()
            ->assertJsonPath('data.status', 'suspended');

        $this->assertDatabaseHas('activity_logs', ['action' => 'user.suspended']);

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$customer->id}/status", ['status' => 'active'])
            ->assertJsonPath('data.status', 'active');
    }

    public function test_admin_cannot_suspend_their_own_account(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$admin->id}/status", ['status' => 'suspended'])
            ->assertUnprocessable();
    }

    public function test_user_list_can_be_searched_and_filtered(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->worker()->create(['name' => 'Dawit Worker']);
        User::factory()->create(['name' => 'Hanna Customer']);

        $this->actingAs($admin)
            ->getJson('/api/admin/users?role=worker')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Dawit Worker');

        $this->actingAs($admin)
            ->getJson('/api/admin/users?q=hanna customer')
            ->assertJsonCount(1, 'data');
    }
}
