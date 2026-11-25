<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            'marketplace_name' => 'Reloop',
            'tagline' => 'Good things deserve another life.',
            'currency' => 'ETB',
            'support_email' => 'support@reloop.test',
            'max_images_per_listing' => '8',
        ];

        foreach ($settings as $key => $value) {
            Setting::updateOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
