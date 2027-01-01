<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    private User $hanna;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        $this->hanna = User::factory()->create(['name' => 'Hanna', 'email' => 'hanna@example.com', 'password' => 'old12345']);
    }

    private function choose(string $token, array $overrides = [])
    {
        return $this->postJson('/api/reset-password', [
            'token' => $token,
            'email' => 'hanna@example.com',
            'password' => 'fresh12345',
            'password_confirmation' => 'fresh12345',
            ...$overrides,
        ]);
    }

    public function test_the_link_in_the_email_sets_a_new_password(): void
    {
        $this->postJson('/api/forgot-password', ['email' => 'hanna@example.com'])->assertOk();

        $link = '';
        Notification::assertSentTo($this->hanna, ResetPassword::class, function ($notification) use (&$link) {
            $link = $notification->toMail($this->hanna)->actionUrl;

            return true;
        });

        $this->assertStringStartsWith(config('app.frontend_url').'/reset-password#', $link);
        parse_str(parse_url($link, PHP_URL_FRAGMENT), $details);
        $this->assertSame('hanna@example.com', $details['email']);

        $this->choose($details['token'])->assertOk();

        $this->assertTrue(Hash::check('fresh12345', $this->hanna->fresh()->password));
        $this->assertDatabaseHas('activity_logs', ['action' => 'auth.password_reset', 'user_id' => $this->hanna->id]);

        // The link works only once.
        $this->choose($details['token'], ['password' => 'other12345', 'password_confirmation' => 'other12345'])
            ->assertJsonValidationErrors('token');
    }

    public function test_the_answer_does_not_show_who_has_an_account(): void
    {
        $suspended = User::factory()->suspended()->create();

        $known = $this->postJson('/api/forgot-password', ['email' => 'hanna@example.com'])->assertOk();
        $unknown = $this->postJson('/api/forgot-password', ['email' => 'nobody@example.com'])->assertOk();
        $blocked = $this->postJson('/api/forgot-password', ['email' => $suspended->email])->assertOk();

        $this->assertSame($known->json(), $unknown->json());
        $this->assertSame($known->json(), $blocked->json());

        Notification::assertCount(1);
        Notification::assertNotSentTo($suspended, ResetPassword::class);
    }

    public function test_asking_again_right_away_sends_no_second_email(): void
    {
        $this->postJson('/api/forgot-password', ['email' => 'hanna@example.com'])->assertOk();
        $this->postJson('/api/forgot-password', ['email' => 'hanna@example.com'])->assertOk();

        Notification::assertCount(1);
    }

    public function test_old_and_wrong_links_are_refused(): void
    {
        $token = Password::createToken($this->hanna);
        $other = User::factory()->create();

        $this->choose('wrong')->assertJsonValidationErrors('token');
        $this->choose($token, ['email' => $other->email])->assertJsonValidationErrors('token');

        $this->travel(61)->minutes();
        $this->choose($token)->assertJsonValidationErrors('token');

        $this->assertTrue(Hash::check('old12345', $this->hanna->fresh()->password));
    }

    public function test_someone_suspended_after_the_email_cannot_use_the_link(): void
    {
        $token = Password::createToken($this->hanna);
        $this->hanna->status = 'suspended';
        $this->hanna->save();

        $this->choose($token)->assertJsonValidationErrors('token');
    }

    public function test_the_new_password_is_checked(): void
    {
        $token = Password::createToken($this->hanna);

        $this->choose($token, ['password' => 'short1', 'password_confirmation' => 'short1'])->assertJsonValidationErrors('password');
        $this->choose($token, ['password_confirmation' => 'different1'])->assertJsonValidationErrors('password');

        // A mistake in the form does not use up the link.
        $this->choose($token)->assertOk();
    }

    public function test_a_reset_signs_the_person_out_everywhere(): void
    {
        $other = User::factory()->create();

        foreach ([$this->hanna, $other] as $user) {
            DB::table('sessions')->insert([
                'id' => "session-{$user->id}", 'user_id' => $user->id, 'payload' => '', 'last_activity' => time(),
            ]);
        }

        $oldRememberToken = $this->hanna->remember_token;
        $this->choose(Password::createToken($this->hanna))->assertOk();

        $this->assertDatabaseMissing('sessions', ['user_id' => $this->hanna->id]);
        $this->assertDatabaseHas('sessions', ['user_id' => $other->id]);
        $this->assertNotSame($oldRememberToken, $this->hanna->fresh()->remember_token);
    }

    public function test_the_email_is_in_the_language_of_the_visitor(): void
    {
        $this->postJson('/api/forgot-password', ['email' => 'hanna@example.com'], ['Accept-Language' => 'am'])->assertOk();

        Notification::assertSentTo($this->hanna, ResetPassword::class, fn ($notification) => $notification->locale === 'am');

        app()->setLocale('am');
        $this->assertSame('አዲስ የReloop የይለፍ ቃል ይምረጡ', (new ResetPassword('x'))->toMail($this->hanna)->subject);
    }
}
