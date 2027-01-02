<?php

namespace Tests\Feature;

use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfilePhotoTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // A pretend disk, so tests never write real files.
        Storage::fake('public');
    }

    // A 1 x 1 pixel PNG. Real image bytes, so the "image" rule accepts it.
    private function photo(): UploadedFile
    {
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');

        return UploadedFile::fake()->createWithContent('me.png', $png);
    }

    private function userWithPhoto(): User
    {
        $user = User::factory()->create(['name' => 'Hana Bekele']);
        $user->changePhoto($this->photo());

        return $user;
    }

    private function signUp(array $changes = [])
    {
        // The browser sends a form with a file, so every value arrives as text.
        return $this->withHeaders(['Referer' => 'http://localhost:5173', 'Accept' => 'application/json'])
            ->post('/api/register', array_merge([
                'name' => 'Hana Bekele',
                'email' => 'hana@example.com',
                'phone' => '0911234567',
                'password' => 'secret123',
                'password_confirmation' => 'secret123',
                'terms' => 'true',
            ], $changes));
    }

    public function test_a_photo_can_be_added_at_sign_up(): void
    {
        $this->signUp(['photo' => $this->photo()])->assertCreated();

        $user = User::firstWhere('email', 'hana@example.com');

        $this->assertNotNull($user->avatar_path);
        Storage::disk('public')->assertExists($user->avatar_path);
    }

    public function test_sign_up_works_without_a_photo(): void
    {
        // An empty field is what the browser sends when no photo was chosen.
        $this->signUp(['photo' => ''])->assertCreated()->assertJsonPath('data.avatar_url', null);
    }

    public function test_sign_up_refuses_a_file_that_is_not_a_photo(): void
    {
        $this->signUp(['photo' => UploadedFile::fake()->create('notes.pdf', 10)])
            ->assertJsonValidationErrorFor('photo');

        $this->assertDatabaseMissing('users', ['email' => 'hana@example.com']);
    }

    public function test_a_new_photo_replaces_the_old_file(): void
    {
        $user = $this->userWithPhoto();
        $oldPath = $user->avatar_path;

        $response = $this->actingAs($user)->postJson('/api/user/photo', ['photo' => $this->photo()])->assertOk();

        $newPath = $user->fresh()->avatar_path;

        $this->assertNotSame($oldPath, $newPath);
        $this->assertStringContainsString($newPath, $response->json('data.avatar_url'));
        Storage::disk('public')->assertMissing($oldPath);
        Storage::disk('public')->assertExists($newPath);
    }

    public function test_a_wrong_file_keeps_the_old_photo(): void
    {
        $user = $this->userWithPhoto();

        $this->actingAs($user)
            ->postJson('/api/user/photo', ['photo' => UploadedFile::fake()->create('notes.pdf', 10)])
            ->assertJsonValidationErrorFor('photo');

        Storage::disk('public')->assertExists($user->fresh()->avatar_path);
    }

    public function test_a_photo_can_be_removed(): void
    {
        $user = $this->userWithPhoto();
        $path = $user->avatar_path;

        $this->actingAs($user)->deleteJson('/api/user/photo')->assertOk()->assertJsonPath('data.avatar_url', null);

        Storage::disk('public')->assertMissing($path);
    }

    public function test_visitors_cannot_change_photos(): void
    {
        $this->postJson('/api/user/photo', ['photo' => $this->photo()])->assertUnauthorized();
        $this->deleteJson('/api/user/photo')->assertUnauthorized();
    }

    public function test_everyone_sees_the_photo_of_a_seller(): void
    {
        $seller = $this->userWithPhoto();
        $listing = Listing::factory()->for($seller, 'seller')->approved()->create();

        $photo = Storage::disk('public')->url($seller->avatar_path);

        $this->getJson("/api/sellers/{$seller->id}")->assertOk()->assertJsonPath('data.avatar_url', $photo);
        $this->getJson("/api/listings/{$listing->id}")->assertOk()->assertJsonPath('data.seller.avatar_url', $photo);
    }

    public function test_an_admin_can_remove_a_photo_and_it_is_logged(): void
    {
        $user = $this->userWithPhoto();
        $path = $user->avatar_path;
        $admin = User::factory()->admin()->create(['name' => 'Selam']);

        $this->actingAs($admin)->deleteJson("/api/admin/users/{$user->id}/photo")->assertOk();

        Storage::disk('public')->assertMissing($path);
        $this->assertDatabaseHas('activity_logs', [
            'action' => 'user.photo_removed',
            'user_id' => $admin->id,
            'description' => 'Selam removed the profile photo of Hana Bekele',
        ]);
    }

    public function test_only_admins_can_remove_photos_of_others(): void
    {
        $user = $this->userWithPhoto();

        $this->actingAs(User::factory()->worker()->create())
            ->deleteJson("/api/admin/users/{$user->id}/photo")
            ->assertForbidden();

        $this->actingAs(User::factory()->create())
            ->deleteJson("/api/admin/users/{$user->id}/photo")
            ->assertForbidden();

        Storage::disk('public')->assertExists($user->fresh()->avatar_path);
    }
}
