<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A record of who did what and when. Admins read it on the Activity page.
        // Rows are only added, never edited.
        Schema::create('activity_logs', function (Blueprint $table) {
            $table->id();

            // Who did it. Empty for things like a failed sign-in with an unknown email.
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();

            // A short code like "auth.login" or "user.created", used for filtering.
            $table->string('action', 50)->index();

            // A sentence a person can read, like "Hanna Tesfaye signed in".
            $table->string('description');

            // What it was about, for example a listing or a user. Optional.
            $table->nullableMorphs('subject');

            // Extra details, for example the email that was tried.
            $table->json('properties')->nullable();

            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 500)->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_logs');
    }
};
