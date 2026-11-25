<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Pretend the requests come from the React app, so Sanctum uses a session.
        $this->withHeader('Referer', 'http://localhost:5173');
    }

    public function test_someone_can_sign_up_and_becomes_a_customer(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Liya Haile',
            'email' => 'liya@example.com',
            'phone' => '0911223344',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'terms' => true,
            'role' => 'admin',
        ]);

        $response->assertCreated()->assertJsonPath('data.role', 'customer');
        $this->assertAuthenticated();
    }

    public function test_sign_up_checks_the_form(): void
    {
        $this->postJson('/api/register', [
            'name' => '',
            'email' => 'not-an-email',
            'phone' => '12345',
            'password' => 'short',
            'password_confirmation' => 'different',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'phone', 'password', 'terms']);
    }

    public function test_user_can_sign_in_with_email(): void
    {
        $user = User::factory()->create(['email' => 'hanna@example.com']);

        $this->postJson('/api/login', ['login' => 'hanna@example.com', 'password' => 'password'])
            ->assertOk()
            ->assertJsonPath('data.id', $user->id);
    }

    public function test_user_can_sign_in_with_phone(): void
    {
        $user = User::factory()->create(['phone' => '+251911000099']);

        $this->postJson('/api/login', ['login' => '+251911000099', 'password' => 'password'])
            ->assertOk()
            ->assertJsonPath('data.id', $user->id);
    }

    public function test_wrong_password_is_refused(): void
    {
        User::factory()->create(['email' => 'hanna@example.com']);

        $this->postJson('/api/login', ['login' => 'hanna@example.com', 'password' => 'wrong-password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['login']);

        $this->assertGuest();
    }

    public function test_suspended_user_cannot_sign_in(): void
    {
        User::factory()->suspended()->create(['email' => 'blocked@example.com']);

        $this->postJson('/api/login', ['login' => 'blocked@example.com', 'password' => 'password'])
            ->assertUnprocessable();

        $this->assertGuest();
    }

    public function test_guest_cannot_see_the_current_user(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
    }
}
