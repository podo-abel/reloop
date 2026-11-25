<?php

namespace Tests\Feature;

use App\Enums\ListingCondition;
use App\Models\Category;
use App\Models\Listing;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ListingApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_only_approved_listings_are_public(): void
    {
        Listing::factory()->approved()->create(['title' => 'Public camera']);
        Listing::factory()->pending()->create(['title' => 'Waiting camera']);
        Listing::factory()->create(['title' => 'Draft camera']);

        $this->getJson('/api/listings')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Public camera');
    }

    public function test_pending_listing_page_is_not_found(): void
    {
        $listing = Listing::factory()->pending()->create();

        $this->getJson("/api/listings/{$listing->id}")->assertNotFound();
    }

    public function test_search_finds_words_in_the_title(): void
    {
        Listing::factory()->approved()->create(['title' => 'Leica camera']);
        Listing::factory()->approved()->create(['title' => 'Wooden table']);

        $this->getJson('/api/listings?q=leica')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Leica camera');
    }

    public function test_main_category_includes_its_subcategories(): void
    {
        $electronics = Category::factory()->create(['slug' => 'electronics']);
        $phones = Category::factory()->create(['slug' => 'phones', 'parent_id' => $electronics->id]);
        $furniture = Category::factory()->create(['slug' => 'furniture']);

        Listing::factory()->approved()->create(['category_id' => $phones->id]);
        Listing::factory()->approved()->create(['category_id' => $furniture->id]);

        $this->getJson('/api/listings?category=electronics')->assertJsonCount(1, 'data');
    }

    public function test_price_condition_and_city_filters(): void
    {
        Listing::factory()->approved()->create([
            'price' => 5000, 'condition' => ListingCondition::Good, 'city' => 'Hawassa',
        ]);
        Listing::factory()->approved()->create([
            'price' => 90000, 'condition' => ListingCondition::Good, 'city' => 'Hawassa',
        ]);
        Listing::factory()->approved()->create([
            'price' => 6000, 'condition' => ListingCondition::Fair, 'city' => 'Addis Ababa',
        ]);

        $this->getJson('/api/listings?max_price=10000&condition=good&city=Hawassa')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.price', 5000);
    }

    public function test_sorting_by_price(): void
    {
        Listing::factory()->approved()->create(['price' => 300]);
        Listing::factory()->approved()->create(['price' => 100]);
        Listing::factory()->approved()->create(['price' => 200]);

        $prices = collect($this->getJson('/api/listings?sort=price_asc')->json('data'))->pluck('price')->all();

        $this->assertSame([100, 200, 300], $prices);
    }

    public function test_listing_does_not_show_seller_contact_details(): void
    {
        $listing = Listing::factory()->approved()->create();

        $seller = $this->getJson("/api/listings/{$listing->id}")->json('data.seller');

        $this->assertArrayNotHasKey('email', $seller);
        $this->assertArrayNotHasKey('phone', $seller);
    }

    public function test_categories_show_public_listing_counts(): void
    {
        $electronics = Category::factory()->create(['slug' => 'electronics']);
        $phones = Category::factory()->create(['slug' => 'phones', 'parent_id' => $electronics->id]);

        Listing::factory()->approved()->count(2)->create(['category_id' => $phones->id]);
        Listing::factory()->pending()->create(['category_id' => $phones->id]);

        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJsonPath('data.0.listing_count', 2);
    }
}
