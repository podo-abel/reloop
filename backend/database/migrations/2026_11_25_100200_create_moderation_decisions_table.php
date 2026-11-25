<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Every moderation decision is kept, so a listing has a full history.
        Schema::create('moderation_decisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('listing_id')->constrained()->cascadeOnDelete();
            $table->foreignId('moderator_id')->constrained('users')->restrictOnDelete();

            // approved, rejected, changes_requested or removed
            $table->string('decision', 30);

            // Required for rejections and change requests. The seller sees it.
            $table->text('reason')->nullable();

            $table->timestamps();
            $table->index(['moderator_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('moderation_decisions');
    }
};
