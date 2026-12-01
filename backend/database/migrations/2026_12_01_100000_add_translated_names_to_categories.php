<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Category names in Amharic and Afaan Oromo. The English name stays in "name".
// They can be empty, and then the English name is shown instead.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->string('name_am')->nullable()->after('name');
            $table->string('name_om')->nullable()->after('name_am');
        });
    }

    public function down(): void
    {
        Schema::table('categories', function (Blueprint $table) {
            $table->dropColumn(['name_am', 'name_om']);
        });
    }
};
