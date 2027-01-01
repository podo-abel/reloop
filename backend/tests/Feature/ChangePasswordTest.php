<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ChangePasswordTest extends TestCase
{
    use RefreshDatabase;

    private function newWorker(): User
    {
        $worker = User::factory()->worker()->create(['password' => 'start1234']);
        $worker->must_change_password = true;
        $worker->save();

        return $worker;
    }

    private function change(array $overrides = [])
    {
        return $this->putJson('/api/user/password', [
            'current_password' => 'start1234',
            'password' => 'mine56789',
            'password_confirmation' => 'mine56789',
            ...$overrides,
        ]);
    }

    public function test_staff_added_by_an_admin_must_change_the_password_but_customers_do_not(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        foreach (['worker' => true, 'admin' => true, 'customer' => false] as $role => $mustChange) {
            $this->postJson('/api/admin/users', [
                'name' => 'New Person',
                'email' => "{$role}@example.com",
                'phone' => '09'.fake()->unique()->numerify('########'),
                'role' => $role,
                'password' => 'start1234',
            ])->assertCreated()->assertJsonPath('data.must_change_password', $mustChange);
        }
    }

    public function test_new_staff_cannot_work_before_changing_the_password(): void
    {
        $this->actingAs($this->newWorker())->getJson('/api/worker/overview')->assertForbidden();

        $admin = User::factory()->admin()->create();
        $admin->must_change_password = true;
        $admin->save();

        $this->actingAs($admin)->getJson('/api/admin/users')->assertForbidden();

        // They can still see who they are, so the page can send them to the form.
        $this->getJson('/api/user')->assertOk()->assertJsonPath('data.must_change_password', true);
    }

    public function test_changing_the_password_opens_the_dashboard(): void
    {
        $worker = $this->newWorker();
        $oldRememberToken = $worker->remember_token;

        $this->actingAs($worker);
        $this->change()->assertOk()->assertJsonPath('data.must_change_password', false);

        $this->getJson('/api/worker/overview')->assertOk();

        $worker->refresh();
        $this->assertTrue(Hash::check('mine56789', $worker->password));
        $this->assertNotSame($oldRememberToken, $worker->remember_token);
        $this->assertDatabaseHas('activity_logs', ['action' => 'auth.password_changed', 'user_id' => $worker->id]);
    }

    public function test_the_person_stays_signed_in_after_a_real_sign_in(): void
    {
        $worker = $this->newWorker();
        $this->withHeader('Referer', 'http://localhost:5173');

        $this->postJson('/api/login', ['login' => $worker->email, 'password' => 'start1234'])->assertOk();
        $this->change()->assertOk();
        $this->getJson('/api/worker/overview')->assertOk();
    }

    public function test_the_form_is_checked(): void
    {
        $worker = $this->newWorker();
        $this->actingAs($worker);

        $this->change(['current_password' => 'wrong1234'])->assertJsonValidationErrors('current_password');
        $this->change(['password_confirmation' => 'other5678'])->assertJsonValidationErrors('password');
        $this->change(['password' => 'short1', 'password_confirmation' => 'short1'])->assertJsonValidationErrors('password');
        $this->change(['password' => 'start1234', 'password_confirmation' => 'start1234'])->assertJsonValidationErrors('password');

        $this->assertTrue($worker->fresh()->must_change_password);
    }

    public function test_visitors_cannot_change_a_password(): void
    {
        $this->change()->assertUnauthorized();
    }
}
