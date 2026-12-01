<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\ActivityLog;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as GoogleUser;
use Tests\TestCase;

class GoogleSignInTest extends TestCase
{
    use RefreshDatabase;

    // Pretend Google answered with this person, so the tests need no internet.
    private function googleReturns(string $id = 'google-123', string $email = 'abebe@gmail.com', string $name = 'Abebe Kebede'): void
    {
        $googleUser = (new GoogleUser)->map(['id' => $id, 'email' => $email, 'name' => $name]);

        Socialite::shouldReceive('driver->user')->andReturn($googleUser);
    }

    public function test_the_button_sends_people_to_google(): void
    {
        $this->get('/api/auth/google/redirect')
            ->assertRedirectContains('accounts.google.com');
    }

    public function test_a_new_person_gets_a_customer_account_and_is_asked_for_a_phone(): void
    {
        $this->googleReturns();

        $this->get('/api/auth/google/callback')
            ->assertRedirect('http://localhost:5173/complete-profile');

        $user = User::where('email', 'abebe@gmail.com')->first();
        $this->assertSame('google-123', $user->google_id);
        $this->assertSame(UserRole::Customer, $user->role);
        $this->assertNull($user->phone);
        $this->assertNotNull($user->email_verified_at);
        $this->assertAuthenticatedAs($user);
    }

    public function test_an_existing_account_with_the_same_email_is_linked(): void
    {
        $hanna = User::factory()->create(['email' => 'hanna@gmail.com']);
        $this->googleReturns(email: 'hanna@gmail.com', name: 'Hanna');

        $this->get('/api/auth/google/callback')->assertRedirect('http://localhost:5173/');

        $this->assertSame(1, User::count());
        $this->assertSame('google-123', $hanna->fresh()->google_id);
        $this->assertAuthenticatedAs($hanna);
    }

    public function test_a_returning_google_user_is_found_by_google_id(): void
    {
        $user = User::factory()->create(['email' => 'old@gmail.com', 'google_id' => 'google-123']);

        // Even if they changed the email on their Google account.
        $this->googleReturns(email: 'new@gmail.com');

        $this->get('/api/auth/google/callback');

        $this->assertAuthenticatedAs($user);
        $this->assertSame(1, User::count());
    }

    public function test_staff_cannot_use_google(): void
    {
        User::factory()->create(['email' => 'worker@gmail.com', 'role' => UserRole::Worker]);
        $this->googleReturns(email: 'worker@gmail.com');

        $this->get('/api/auth/google/callback')
            ->assertRedirect('http://localhost:5173/sign-in?google=staff');

        $this->assertGuest();
    }

    public function test_suspended_accounts_cannot_use_google(): void
    {
        User::factory()->create(['email' => 'hanna@gmail.com', 'status' => UserStatus::Suspended]);
        $this->googleReturns(email: 'hanna@gmail.com');

        $this->get('/api/auth/google/callback')
            ->assertRedirect('http://localhost:5173/sign-in?google=suspended');

        $this->assertGuest();
    }

    public function test_cancelling_on_google_goes_back_to_sign_in(): void
    {
        Socialite::shouldReceive('driver->user')->andThrow(new \Exception('Cancelled'));

        $this->get('/api/auth/google/callback')
            ->assertRedirect('http://localhost:5173/sign-in?google=failed');

        $this->assertGuest();
    }

    public function test_google_sign_in_is_logged(): void
    {
        $this->googleReturns();

        $this->get('/api/auth/google/callback');

        $this->assertTrue(ActivityLog::where('description', 'Abebe Kebede signed in with Google')->exists());
    }

    public function test_without_a_phone_you_cannot_buy_sell_or_save(): void
    {
        $user = User::factory()->create(['phone' => null]);
        $listing = Listing::factory()->approved()->create();

        $this->actingAs($user)->postJson("/api/cart/{$listing->id}")->assertForbidden();
        $this->actingAs($user)->postJson("/api/favorites/{$listing->id}")->assertForbidden();
        $this->actingAs($user)->postJson('/api/my/listings')->assertForbidden();

        // Browsing still works.
        $this->getJson('/api/listings')->assertOk();
    }

    public function test_adding_a_phone_number(): void
    {
        $user = User::factory()->create(['phone' => null]);

        $this->actingAs($user)
            ->patchJson('/api/user/phone', ['phone' => '0911223344'])
            ->assertOk()
            ->assertJsonPath('data.phone', '0911223344');

        $listing = Listing::factory()->approved()->create();
        $this->actingAs($user)->postJson("/api/cart/{$listing->id}")->assertSuccessful();
    }

    public function test_the_phone_number_must_be_ethiopian_and_not_taken(): void
    {
        User::factory()->create(['phone' => '0911223344']);
        $user = User::factory()->create(['phone' => null]);

        $this->actingAs($user)->patchJson('/api/user/phone', ['phone' => '12345'])->assertJsonValidationErrors('phone');
        $this->actingAs($user)->patchJson('/api/user/phone', ['phone' => '0911223344'])->assertJsonValidationErrors('phone');
    }

    public function test_a_google_only_account_cannot_sign_in_with_an_empty_password(): void
    {
        User::factory()->create(['email' => 'abebe@gmail.com', 'password' => null, 'google_id' => 'google-123']);

        $this->postJson('/api/login', ['login' => 'abebe@gmail.com', 'password' => ''])
            ->assertJsonValidationErrors('password');
        $this->assertGuest();
    }
}
