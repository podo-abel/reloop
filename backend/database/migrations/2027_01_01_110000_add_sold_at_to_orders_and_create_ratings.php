<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // When the seller marked an in-person order as sold, and the units left the listing.
        // The buyer can confirm receipt before that, so the status alone does not tell us.
        Schema::table('orders', function (Blueprint $table) {
            $table->timestamp('sold_at')->nullable()->after('status');
        });

        // Sales already made in the chat have taken their units.
        DB::table('orders')
            ->whereNotNull('conversation_id')
            ->whereIn('status', ['confirmed', 'completed'])
            ->update(['sold_at' => now()]);

        // What a buyer thinks of a seller, one rating for each order.
        Schema::create('ratings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('buyer_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('seller_id')->constrained('users')->restrictOnDelete();

            // 1 to 5
            $table->unsignedTinyInteger('stars');
            $table->text('comment')->nullable();

            // The seller can answer once, in public.
            $table->text('reply')->nullable();
            $table->timestamp('replied_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ratings');

        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn('sold_at');
        });
    }
};
