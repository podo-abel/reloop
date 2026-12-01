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

        // Amharic and Afaan Oromo names. These are first drafts and should be checked by native speakers.
        $translations = [
            'Electronics' => ['ኤሌክትሮኒክስ', 'Elektirooniksii'],
            'Phones' => ['ስልኮች', 'Bilbilaalee'],
            'Laptops' => ['ላፕቶፖች', 'Laaptooppii'],
            'Cameras' => ['ካሜራዎች', 'Kaameraa'],
            'Audio' => ['የድምፅ መሣሪያዎች', 'Meeshaalee sagalee'],
            'Vehicles' => ['ተሽከርካሪዎች', 'Konkolaattota'],
            'Cars' => ['መኪናዎች', 'Makiinota'],
            'Motorcycles' => ['ሞተር ሳይክሎች', 'Mootorsaayikilii'],
            'Spare parts' => ['መለዋወጫዎች', 'Meeshaalee jijjiiraa'],
            'Fashion' => ['ፋሽን', 'Faashinii'],
            'Traditional wear' => ['የባህል ልብስ', 'Uffata aadaa'],
            'Clothing' => ['አልባሳት', 'Uffata'],
            'Shoes' => ['ጫማዎች', 'Kophee'],
            'Bags' => ['ቦርሳዎች', 'Boorsaa'],
            'Furniture' => ['የቤት ዕቃዎች', 'Meeshaalee manaa'],
            'Living room' => ['ሳሎን', 'Kutaa keessummaa'],
            'Bedroom' => ['መኝታ ቤት', 'Kutaa ciisichaa'],
            'Office' => ['ቢሮ', 'Waajjira'],
            'Appliances' => ['የቤት መገልገያዎች', 'Meeshaalee elektirikii manaa'],
            'Kitchen' => ['ወጥ ቤት', 'Kushiinaa'],
            'Laundry' => ['የልብስ ማጠቢያ', 'Uffata miiccuu'],
            'Cooling and heating' => ['ማቀዝቀዣ እና ማሞቂያ', "Qabbaneessituu fi ho'isituu"],
            'Property' => ['ቤት እና ንብረት', 'Manaa fi Qabeenya'],
            'Apartments' => ['አፓርታማዎች', 'Apaartmantii'],
            'Houses' => ['ቤቶች', 'Manneen'],
            'Land' => ['መሬት', 'Lafa'],
        ];

        $position = 1;

        foreach ($categories as $name => $info) {
            $parent = Category::updateOrCreate(
                ['slug' => Str::slug($name)],
                [
                    'name' => $name,
                    'name_am' => $translations[$name][0],
                    'name_om' => $translations[$name][1],
                    'icon' => $info['icon'],
                    'position' => $position++,
                ],
            );

            foreach ($info['children'] as $index => $childName) {
                Category::updateOrCreate(
                    ['slug' => Str::slug($name.' '.$childName)],
                    [
                        'name' => $childName,
                        'name_am' => $translations[$childName][0],
                        'name_om' => $translations[$childName][1],
                        'parent_id' => $parent->id,
                        'position' => $index + 1,
                    ],
                );
            }
        }
    }
}
