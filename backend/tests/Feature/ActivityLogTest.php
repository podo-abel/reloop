<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ActivityLogTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Referer', 'http://localhost:5173');
    }

    public function test_successful_sign_in_is_logged(): void
    {
        $user = User::factory()->create(['email' => 'hanna@example.com', 'name' => 'Hanna']);

        $this->postJson('/api/login', ['login' => 'hanna@example.com', 'password' => 'password'])->assertOk();

        $this->assertDatabaseHas('activity_logs', [
            'action' => 'auth.login',
            'user_id' => $user->id,
            'description' => 'Hanna signed in',
        ]);
    }

    public function test_failed_sign_in_is_logged_without_the_password(): void
    {
        User::factory()->create(['email' => 'hanna@example.com']);

        $this->postJson('/api/login', ['login' => 'hanna@example.com', 'password' => 'secret-guess-1']);

        $log = ActivityLog::where('action', 'auth.login_failed')->first();

        $this->assertNotNull($log);
        $this->assertSame('hanna@example.com', $log->properties['login']);
        $this->assertStringNotContainsString('secret-guess-1', json_encode($log->toArray()));
    }

    public function test_sign_up_is_logged(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Liya Haile',
            'email' => 'liya@example.com',
            'phone' => '0911223344',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'terms' => true,
        ])->assertCreated();

        $this->assertDatabaseHas('activity_logs', ['action' => 'auth.registered']);
    }

    public function test_only_admins_can_read_the_activity_log(): void
    {
        $this->actingAs(User::factory()->worker()->create())
            ->getJson('/api/admin/activity')
            ->assertForbidden();

        $this->actingAs(User::factory()->admin()->create())
            ->getJson('/api/admin/activity')
            ->assertOk();
    }

    public function test_activity_can_be_filtered_by_group(): void
    {
        $admin = User::factory()->admin()->create();

        ActivityLog::create(['action' => 'auth.login', 'description' => 'Someone signed in']);
        ActivityLog::create(['action' => 'user.created', 'description' => 'Someone was created']);

        $this->actingAs($admin)
            ->getJson('/api/admin/activity?group=user')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.action', 'user.created');
    }
}
