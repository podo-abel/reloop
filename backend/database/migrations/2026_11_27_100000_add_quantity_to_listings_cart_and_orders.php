<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Some sellers have more than one of the same item, for example 4 matching chairs.
// Most used items are one of a kind, so everything starts at 1.
return new class extends Migration
{
    public function up(): void
    {
        // How many the seller has left to sell.
        Schema::table('listings', function (Blueprint $table) {
            $table->unsignedInteger('quantity')->default(1)->after('price');
        });

        // How many the buyer wants. Never more than the listing has.
        Schema::table('cart_items', function (Blueprint $table) {
            $table->unsignedInteger('quantity')->default(1)->after('listing_id');
        });

        // How many were ordered, kept with the copied title and price.
        Schema::table('order_items', function (Blueprint $table) {
            $table->unsignedInteger('quantity')->default(1)->after('price');
        });
    }

    public function down(): void
    {
        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn('quantity');
        });

        Schema::table('cart_items', function (Blueprint $table) {
            $table->dropColumn('quantity');
        });

        Schema::table('listings', function (Blueprint $table) {
            $table->dropColumn('quantity');
        });
    }
};
