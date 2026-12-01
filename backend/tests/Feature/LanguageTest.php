<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LanguageTest extends TestCase
{
    use RefreshDatabase;

    public function test_english_is_the_default(): void
    {
        $this->postJson('/api/register', [])
            ->assertJsonPath('errors.email.0', 'The email field is required.');
    }

    public function test_form_errors_come_back_in_amharic(): void
    {
        $this->postJson('/api/register', [], ['Accept-Language' => 'am'])
            ->assertJsonPath('errors.email.0', 'ኢሜይል ያስፈልጋል።')
            ->assertJsonPath('errors.terms.0', 'መለያ ለመፍጠር ደንቦቹን መቀበል አለብዎት።');
    }

    public function test_form_errors_come_back_in_afaan_oromo(): void
    {
        $this->postJson('/api/register', [], ['Accept-Language' => 'om'])
            ->assertJsonPath('errors.email.0', 'Imeelii barbaachisaa dha.');
    }

    public function test_an_unknown_language_falls_back_to_english(): void
    {
        $this->postJson('/api/register', [], ['Accept-Language' => 'fr'])
            ->assertJsonPath('errors.email.0', 'The email field is required.');
    }

    public function test_category_names_are_translated(): void
    {
        Category::factory()->create(['name' => 'Phones', 'name_am' => 'ስልኮች', 'name_om' => 'Bilbilaalee']);

        $this->getJson('/api/categories')->assertJsonPath('data.0.name', 'Phones');
        $this->getJson('/api/categories', ['Accept-Language' => 'am'])->assertJsonPath('data.0.name', 'ስልኮች');
        $this->getJson('/api/categories', ['Accept-Language' => 'om'])->assertJsonPath('data.0.name', 'Bilbilaalee');
    }

    public function test_a_category_without_a_translation_shows_the_english_name(): void
    {
        Category::factory()->create(['name' => 'Phones', 'name_am' => null]);

        $this->getJson('/api/categories', ['Accept-Language' => 'am'])->assertJsonPath('data.0.name', 'Phones');
    }

    public function test_cart_messages_are_translated(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['seller_id' => $customer->id]);

        $this->actingAs($customer)
            ->postJson("/api/cart/{$listing->id}", [], ['Accept-Language' => 'am'])
            ->assertJsonPath('message', 'የራስዎን ዕቃ ወደ ጋሪዎ መጨመር አይችሉም።');
    }
}
