<?php

namespace Tests\Feature;

use App\Models\Setting;
use App\Models\User;
use App\Services\DatabaseBackup;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class AdminSystemTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private ?string $folder = null;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->admin()->create(['name' => 'Selam']);
    }

    protected function tearDown(): void
    {
        if ($this->folder) {
            File::deleteDirectory($this->folder);
        }

        parent::tearDown();
    }

    private function useLog(string $text): void
    {
        $this->folder = sys_get_temp_dir().'/reloop-log-'.uniqid();
        File::makeDirectory($this->folder);
        File::put($this->folder.'/laravel.log', $text);
        config(['logging.channels.single.path' => $this->folder.'/laravel.log']);
    }

    private function turnMaintenanceOn(): void
    {
        Setting::create(['key' => 'maintenance', 'value' => '1']);
    }

    public function test_only_admins_can_use_the_system_page(): void
    {
        foreach ([User::factory()->create(), User::factory()->worker()->create()] as $user) {
            $this->actingAs($user)->getJson('/api/admin/system')->assertForbidden();
            $this->putJson('/api/admin/system/maintenance', ['on' => true])->assertForbidden();
            $this->postJson('/api/admin/system/clear-cache')->assertForbidden();
            $this->postJson('/api/admin/system/backup', ['password' => 'password'])->assertForbidden();
        }

        $this->assertFalse(Setting::maintenanceIsOn());
    }

    public function test_the_admin_turns_maintenance_on_and_off(): void
    {
        $this->actingAs($this->admin);

        $this->putJson('/api/admin/system/maintenance', ['on' => true])->assertOk()->assertJsonPath('data.maintenance', true);
        $this->putJson('/api/admin/system/maintenance', ['on' => true])->assertOk();
        $this->getJson('/api/admin/system')->assertJsonPath('data.maintenance', true);

        $this->putJson('/api/admin/system/maintenance', ['on' => false])->assertOk();
        $this->assertFalse(Setting::maintenanceIsOn());

        $this->assertDatabaseCount('activity_logs', 2);
        $this->assertDatabaseHas('activity_logs', ['action' => 'system.maintenance_on', 'description' => 'Selam turned maintenance mode on']);
        $this->getJson('/api/admin/activity?group=system')->assertJsonCount(2, 'data');
    }

    public function test_visitors_and_customers_are_kept_out_during_maintenance(): void
    {
        $this->turnMaintenanceOn();

        $this->getJson('/api/listings')->assertStatus(503)->assertJsonPath('maintenance', true);
        $this->postJson('/api/register')->assertStatus(503);
        $this->get('/api/auth/google/redirect')->assertRedirect(config('app.frontend_url').'/');
        $this->getJson('/api/user')->assertUnauthorized();

        $this->actingAs(User::factory()->create())->getJson('/api/cart')->assertStatus(503);
    }

    public function test_staff_and_chapa_still_get_in_during_maintenance(): void
    {
        $this->turnMaintenanceOn();

        $this->postJson('/api/payments/chapa/webhook', ['merchant_reference' => 'unknown'])->assertOk();
        $this->withHeader('Referer', 'http://localhost:5173')
            ->postJson('/api/login', ['login' => $this->admin->email, 'password' => 'password'])
            ->assertOk();

        $this->actingAs($this->admin)->getJson('/api/listings')->assertOk();
        $this->actingAs(User::factory()->worker()->create())->getJson('/api/worker/overview')->assertOk();
    }

    public function test_the_admin_can_clear_the_cache(): void
    {
        Cache::put('chapa.banks', ['old']);

        $this->actingAs($this->admin)->postJson('/api/admin/system/clear-cache')->assertNoContent();

        $this->assertNull(Cache::get('chapa.banks'));
        $this->assertDatabaseHas('activity_logs', ['action' => 'system.cache_cleared']);
    }

    public function test_errors_are_shown_newest_first_without_personal_data(): void
    {
        $this->useLog(implode("\n", [
            '[2027-01-01 08:00:00] testing.WARNING: Could not check a payment {"tx_ref":"RLP-1"}',
            '[2027-01-01 08:30:00] testing.INFO: Nothing wrong here',
            '[2027-01-01 08:40:00] local.ERROR: From another environment',
            '[2027-01-01 09:00:00] testing.ERROR: SQLSTATE[23000]: Duplicate entry (Connection: mysql, SQL: insert into users values (hanna@example.com)) {"exception":"[object] (Illuminate\\\\Database\\\\QueryException(code: 23000): Duplicate at '.base_path('app/Models/User.php').':12)',
            '[stacktrace]',
            '#0 somewhere',
        ]));

        $response = $this->actingAs($this->admin)->getJson('/api/admin/system')
            ->assertJsonCount(2, 'data.errors')
            ->assertJsonPath('data.errors.0.level', 'error')
            ->assertJsonPath('data.errors.0.message', 'SQLSTATE[23000]: Duplicate entry')
            ->assertJsonPath('data.errors.0.details', 'app/Models/User.php:12')
            ->assertJsonPath('data.errors.1.details', '{"tx_ref":"RLP-1"}');

        $this->assertStringNotContainsString('hanna@example.com', $response->getContent());
    }

    public function test_no_log_file_means_no_errors(): void
    {
        $this->useLog('');
        File::delete($this->folder.'/laravel.log');

        $this->actingAs($this->admin)->getJson('/api/admin/system')->assertOk()->assertJsonPath('data.errors', []);
    }

    public function test_a_backup_needs_the_password_and_is_deleted_after_the_download(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'reloop');
        File::put($file, 'CREATE TABLE users');

        $this->mock(DatabaseBackup::class, function ($mock) use ($file) {
            $mock->shouldReceive('isPossible')->andReturn(true);
            $mock->shouldReceive('create')->once()->andReturn($file);
        });

        $this->actingAs($this->admin);

        $this->postJson('/api/admin/system/backup', ['password' => 'wrong'])->assertJsonValidationErrors('password');

        $response = $this->postJson('/api/admin/system/backup', ['password' => 'password'])->assertOk()->assertDownload();
        $this->assertSame('CREATE TABLE users', $response->streamedContent());

        $this->assertFileDoesNotExist($file);
        $this->assertDatabaseHas('activity_logs', ['action' => 'system.backup_downloaded']);
    }

    public function test_a_backup_is_refused_without_mysql(): void
    {
        $this->actingAs($this->admin)
            ->postJson('/api/admin/system/backup', ['password' => 'password'])
            ->assertUnprocessable();
    }
}
