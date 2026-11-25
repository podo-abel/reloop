<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Categories and settings are real starting data.
        $this->call([
            CategorySeeder::class,
            SettingSeeder::class,
        ]);

        // Sample people and listings are only for development and demos.
        // They must never be loaded on a real server.
        if (app()->environment('local', 'testing')) {
            $this->call(SampleDataSeeder::class);
        }
    }
}
