<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

// Chapa is never called for real in tests. Http::fake answers instead.
class PayoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.chapa.secret_key' => 'CHASECK_TEST-not-a-real-key']);

        Http::fake([
            'api.chapa.co/v1/banks' => Http::response([
                'message' => 'Banks retrieved',
                'data' => [
                    ['id' => 855, 'name' => 'telebirr'],
                    ['id' => 946, 'name' => 'Commercial Bank of Ethiopia (CBE)'],
                ],
            ]),
            'api.chapa.co/v1/subaccount' => Http::response([
                'message' => 'Subaccount created successfully',
                'status' => 'success',
                'data' => ['subaccount_id' => 'sub-123'],
            ]),
        ]);
    }

    private function form(array $changes = []): array
    {
        return [
            'bank_code' => '946',
            'account_number' => '1000123456789',
            'account_name' => 'Hanna Tesfaye',
            ...$changes,
        ];
    }

    public function test_seller_sees_the_banks_to_choose_from(): void
    {
        $this->actingAs(User::factory()->create())->getJson('/api/payout/banks')
            ->assertOk()
            ->assertJsonPath('data.0.id', '946')
            ->assertJsonPath('data.1.name', 'telebirr');
    }

    public function test_seller_adds_payout_details_and_chapa_gets_the_commission_split(): void
    {
        $seller = User::factory()->create();

        $this->actingAs($seller)->getJson('/api/payout')->assertJsonPath('data', null);

        $this->actingAs($seller)->putJson('/api/payout', $this->form())
            ->assertOk()
            ->assertJsonPath('data.bank_name', 'Commercial Bank of Ethiopia (CBE)')
            ->assertJsonPath('data.account_last4', '6789');

        Http::assertSent(fn (Request $request) => str_ends_with($request->url(), '/subaccount')
            && $request['bank_code'] === '946'
            && $request['account_number'] === '1000123456789'
            && $request['split_type'] === 'percentage'
            && $request['split_value'] == 0.01);

        // Reloop keeps only the subaccount id and the last 4 digits, never the full number.
        $seller->refresh();
        $this->assertSame('sub-123', $seller->chapa_subaccount_id);
        $this->assertSame('6789', $seller->payout_account_last4);
        $this->assertTrue($seller->acceptsOnlinePayment());
        $this->assertStringNotContainsString('1000123456789', json_encode($seller->getAttributes()));
    }

    public function test_the_account_number_must_be_digits(): void
    {
        $this->actingAs(User::factory()->create())
            ->putJson('/api/payout', $this->form(['account_number' => '1000-1234']))
            ->assertJsonValidationErrors('account_number');

        Http::assertNotSent(fn (Request $request) => str_ends_with($request->url(), '/subaccount'));
    }

    public function test_a_refused_account_shows_a_plain_message_and_saves_nothing(): void
    {
        // Start from a clean fake, so Chapa can answer differently in this test.
        $this->app->forgetInstance(Factory::class);
        Http::clearResolvedInstances();

        Http::fake([
            'api.chapa.co/v1/subaccount' => Http::response(['message' => 'Invalid account number', 'status' => 'failed'], 400),
            '*' => Http::response(['data' => [['id' => 946, 'name' => 'CBE']]]),
        ]);
        $seller = User::factory()->create();

        $this->actingAs($seller)->putJson('/api/payout', $this->form())->assertStatus(422);

        $this->assertFalse($seller->fresh()->acceptsOnlinePayment());
    }

    public function test_staff_cannot_set_up_payouts(): void
    {
        $this->actingAs(User::factory()->worker()->create())->putJson('/api/payout', $this->form())->assertForbidden();
    }
}
