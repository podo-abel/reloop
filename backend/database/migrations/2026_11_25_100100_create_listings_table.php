<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('listings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('seller_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('category_id')->constrained()->restrictOnDelete();

            $table->string('title');
            $table->text('description');

            // Prices are whole Ethiopian Birr, so an integer is enough.
            $table->unsignedBigInteger('price');

            $table->string('condition', 20);
            $table->string('city');
            $table->string('area')->nullable();

            // draft, pending_review, approved, rejected, changes_requested, sold, removed
            $table->string('status', 30)->default('draft')->index();

            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            // These columns are used by the explore page filters.
            $table->index(['status', 'category_id']);
            $table->index(['status', 'price']);
            $table->index(['status', 'city']);
        });

        Schema::create('listing_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->constrained()->cascadeOnDelete();

            // Long enough for a storage path or a full outside image address.
            $table->string('path', 1000);

            // The image with position 0 is the cover photo.
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('listing_images');
        Schema::dropIfExists('listings');
    }
};
