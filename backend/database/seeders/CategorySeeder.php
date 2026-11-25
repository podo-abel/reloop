<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        // The six main categories match the approved homepage, in the same order.
        $categories = [
            'Electronics' => ['icon' => 'photo_camera', 'children' => ['Phones', 'Laptops', 'Cameras', 'Audio']],
            'Vehicles' => ['icon' => 'directions_car', 'children' => ['Cars', 'Motorcycles', 'Spare parts']],
            'Fashion' => ['icon' => 'styler', 'children' => ['Traditional wear', 'Clothing', 'Shoes', 'Bags']],
            'Furniture' => ['icon' => 'chair', 'children' => ['Living room', 'Bedroom', 'Office']],
            'Appliances' => ['icon' => 'coffee_maker', 'children' => ['Kitchen', 'Laundry', 'Cooling and heating']],
            'Property' => ['icon' => 'domain', 'children' => ['Apartments', 'Houses', 'Land']],
        ];

        $position = 1;

        foreach ($categories as $name => $info) {
            $parent = Category::updateOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name, 'icon' => $info['icon'], 'position' => $position++],
            );

            foreach ($info['children'] as $index => $childName) {
                Category::updateOrCreate(
                    ['slug' => Str::slug($name.' '.$childName)],
                    ['name' => $childName, 'parent_id' => $parent->id, 'position' => $index + 1],
                );
            }
        }
    }
}
