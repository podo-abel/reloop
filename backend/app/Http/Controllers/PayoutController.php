<?php

namespace App\Http\Controllers;

use App\Exceptions\ChapaException;
use App\Http\Requests\Payout\UpdatePayoutRequest;
use App\Models\User;
use App\Services\Chapa;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

// Where a seller receives online payments. Chapa keeps the bank details,
// Reloop keeps only the subaccount id and what the seller needs to see.
class PayoutController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->details($request->user())]);
    }

    // The banks and wallets to choose from.
    public function banks(Chapa $chapa): JsonResponse
    {
        try {
            $banks = $this->bankList($chapa);
        } catch (ChapaException $exception) {
            Log::warning('Could not load the bank list from Chapa', ['reason' => $exception->getMessage()]);

            abort(503, __('Online payment is not available right now. Please try again in a few minutes.'));
        }

        return response()->json(['data' => $banks]);
    }

    public function update(UpdatePayoutRequest $request, Chapa $chapa): JsonResponse
    {
        $user = $request->user();

        try {
            $bank = collect($this->bankList($chapa))->firstWhere('id', $request->validated('bank_code'));

            $subaccountId = $chapa->createSubaccount([
                'subaccount_name' => $user->name,
                'account' => [
                    'account_number' => $request->validated('account_number'),
                    'account_name' => $request->validated('account_name'),
                    'bank_slug' => $request->validated('bank_code'),
                    'bank_name' => $bank['name'] ?? '',
                ],
                'currency' => 'ETB',

                // The seller's share of every payment. Reloop keeps the rest.
                'split_type' => 'percentage',
                'split_value' => 100 - config('services.chapa.commission_percent'),
            ]);
        } catch (ChapaException) {
            abort(422, __('Chapa could not add this account. Check the bank and the account number.'));
        }

        // Only the last 4 digits are kept, to show the seller which account it is.
        $user->chapa_subaccount_id = $subaccountId;
        $user->payout_bank_name = $bank['name'] ?? null;
        $user->payout_account_name = $request->validated('account_name');
        $user->payout_account_last4 = substr($request->validated('account_number'), -4);
        $user->save();

        return response()->json(['data' => $this->details($user)]);
    }

    // Kept for a day, because the list rarely changes.
    private function bankList(Chapa $chapa): array
    {
        return Cache::remember('chapa.banks', now()->addDay(), fn () => $chapa->banks());
    }

    private function details(User $user): ?array
    {
        if (! $user->acceptsOnlinePayment()) {
            return null;
        }

        return [
            'bank_name' => $user->payout_bank_name,
            'account_name' => $user->payout_account_name,
            'account_last4' => $user->payout_account_last4,
            'commission_percent' => config('services.chapa.commission_percent'),
        ];
    }
}
