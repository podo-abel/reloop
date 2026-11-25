<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Items a buyer has put in their cart but not ordered yet.
        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            // Second-hand items are one of a kind, so a listing is in a cart only once.
            $table->unique(['user_id', 'listing_id']);
        });

        // At checkout the cart is split by seller.
        // Each seller gets their own order, so they only see and manage their own items.
        Schema::create('orders', function (Blueprint $table) {
            $table->id();

            // A readable number shown to people, for example RL-2026-000123.
            $table->string('order_number')->unique();

            $table->foreignId('buyer_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('seller_id')->constrained('users')->restrictOnDelete();

            // Sum of the item prices, in whole Birr.
            $table->unsignedBigInteger('total');

            // pending, confirmed, processing, completed, cancelled
            $table->string('status', 20)->default('pending')->index();

            $table->text('buyer_note')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('listing_id')->constrained()->restrictOnDelete();

            // We copy the title and price at the moment of ordering.
            // The listing can change later, but the order must stay the same.
            $table->string('title');
            $table->unsignedBigInteger('price');

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('cart_items');
    }
};
