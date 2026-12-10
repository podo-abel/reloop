<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Online payments go straight to the seller through a Chapa subaccount,
// and Reloop keeps a small commission from each one.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Chapa keeps the full bank details. We keep only what we need to show the seller.
            $table->string('chapa_subaccount_id')->nullable()->after('google_id');
            $table->string('payout_bank_name')->nullable()->after('chapa_subaccount_id');
            $table->string('payout_account_name')->nullable()->after('payout_bank_name');
            $table->string('payout_account_last4', 4)->nullable()->after('payout_account_name');
        });

        Schema::table('payments', function (Blueprint $table) {
            // Reloop's share in whole Birr. The seller gets the rest.
            $table->unsignedBigInteger('commission')->default(0)->after('amount');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn('commission');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['chapa_subaccount_id', 'payout_bank_name', 'payout_account_name', 'payout_account_last4']);
        });
    }
};
