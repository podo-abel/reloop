<?php

namespace App\Services;

use App\Exceptions\ChapaException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

// Talks to Chapa's API. Docs: https://developer.chapa.co
class Chapa
{
    // Starts a payment and returns the Chapa page where the buyer pays.
    public function initialize(array $payload): string
    {
        try {
            $response = $this->client()->post('/transaction/initialize', $payload);
        } catch (ConnectionException $exception) {
            throw new ChapaException('Could not reach Chapa.', previous: $exception);
        }

        $checkoutUrl = $response->json('data.checkout_url');

        if ($response->failed() || $response->json('status') !== 'success' || ! $checkoutUrl) {
            // The reason goes to the log only. It can contain technical details.
            Log::warning('Chapa refused a payment', [
                'tx_ref' => $payload['tx_ref'] ?? null,
                'status' => $response->status(),
                'message' => $response->json('message'),
            ]);

            throw new ChapaException('Chapa refused the payment.');
        }

        return $checkoutUrl;
    }

    // Asks Chapa what happened to a payment. Returns null when Chapa
    // does not know it yet, which means the buyer has not paid.
    public function verify(string $txRef): ?array
    {
        try {
            $response = $this->client()->get('/transaction/verify/'.rawurlencode($txRef));
        } catch (ConnectionException $exception) {
            throw new ChapaException('Could not reach Chapa.', previous: $exception);
        }

        if ($response->notFound()) {
            return null;
        }

        if ($response->failed()) {
            throw new ChapaException('Chapa could not check the payment (HTTP '.$response->status().').');
        }

        return $response->json('data');
    }

    // Banks and mobile wallets a seller can be paid into.
    public function banks(): array
    {
        try {
            $response = $this->client()->get('/banks');
        } catch (ConnectionException $exception) {
            throw new ChapaException('Could not reach Chapa.', previous: $exception);
        }

        if ($response->failed()) {
            throw new ChapaException('Chapa could not list the banks (HTTP '.$response->status().').');
        }

        return collect($response->json('data') ?? [])
            ->map(fn ($bank) => ['id' => (string) $bank['id'], 'name' => $bank['name']])
            ->sortBy('name')
            ->values()
            ->all();
    }

    // Makes a subaccount for a seller and returns its id. Payments that name this
    // subaccount go straight to the seller's bank, minus Reloop's commission.
    public function createSubaccount(array $payload): string
    {
        try {
            $response = $this->client()->post('/subaccount', $payload);
        } catch (ConnectionException $exception) {
            throw new ChapaException('Could not reach Chapa.', previous: $exception);
        }

        $subaccountId = $response->json('data.subaccount_id');

        if ($response->failed() || ! $subaccountId) {
            Log::warning('Chapa refused a subaccount', [
                'status' => $response->status(),
                'message' => $response->json('message'),
            ]);

            throw new ChapaException('Chapa refused the subaccount.');
        }

        return $subaccountId;
    }

    private function client(): PendingRequest
    {
        $secretKey = config('services.chapa.secret_key');

        if (! $secretKey) {
            throw new ChapaException('CHAPA_SECRET_KEY is not set in .env.');
        }

        return Http::baseUrl(config('services.chapa.base_url'))
            ->withToken($secretKey)
            ->acceptJson()
            ->asJson()
            ->connectTimeout(5)
            ->timeout(20);
    }
}
