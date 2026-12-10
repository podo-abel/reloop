<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// One payment per checkout. A checkout with items from two sellers makes two
// orders, and the buyer pays for both at once through Chapa.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();

            // Our reference for this payment at Chapa, for example RLP-01JF....
            $table->string('tx_ref', 64)->unique();

            $table->foreignId('buyer_id')->constrained('users')->restrictOnDelete();

            // Whole Birr, like every other price.
            $table->unsignedBigInteger('amount');
            $table->string('currency', 3)->default('ETB');

            // pending, paid, failed
            $table->string('status', 20)->default('pending')->index();

            $table->text('checkout_url')->nullable();

            // Chapa's own reference and the method the buyer used (telebirr, card...).
            $table->string('chapa_reference')->nullable();
            $table->string('payment_method')->nullable();

            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('payment_id')->nullable()->after('seller_id')->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('payment_id');
        });

        Schema::dropIfExists('payments');
    }
};
