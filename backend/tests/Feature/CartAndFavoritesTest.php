<?php

namespace Tests\Feature;

use App\Enums\ListingStatus;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CartAndFavoritesTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_add_and_remove_a_cart_item(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();

        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertNoContent();
        $this->actingAs($customer)->getJson('/api/cart')->assertJsonPath('data.item_count', 1);

        $this->actingAs($customer)->deleteJson("/api/cart/{$listing->id}")->assertNoContent();
        $this->actingAs($customer)->getJson('/api/cart')->assertJsonPath('data.item_count', 0);
    }

    public function test_a_one_of_a_kind_item_can_be_added_only_once(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();

        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertNoContent();
        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertStatus(422);

        $this->assertSame(1, $customer->cartItems()->first()->quantity);
    }

    public function test_items_with_several_units_can_be_added_up_to_the_quantity(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['price' => 3500, 'quantity' => 3]);

        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertNoContent();
        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertNoContent();
        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertNoContent();
        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertStatus(422);

        // One line in the cart with 3 units, and the prices are multiplied.
        $this->actingAs($customer)->getJson('/api/cart')
            ->assertJsonPath('data.item_count', 3)
            ->assertJsonPath('data.total', 10500)
            ->assertJsonPath('data.groups.0.items.0.quantity', 3);
    }

    public function test_cart_quantity_can_be_changed_but_not_above_what_the_seller_has(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['quantity' => 4]);

        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}");

        $this->actingAs($customer)->patchJson("/api/cart/{$listing->id}", ['quantity' => 4])->assertNoContent();
        $this->actingAs($customer)->patchJson("/api/cart/{$listing->id}", ['quantity' => 5])->assertJsonValidationErrors('quantity');
        $this->actingAs($customer)->patchJson("/api/cart/{$listing->id}", ['quantity' => 0])->assertJsonValidationErrors('quantity');

        $this->assertSame(4, $customer->cartItems()->first()->quantity);
    }

    public function test_customer_cannot_add_their_own_listing(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['seller_id' => $customer->id]);

        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertStatus(422);
    }

    public function test_listings_that_are_not_public_cannot_be_added(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->pending()->create();

        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}")->assertNotFound();
        $this->actingAs($customer)->postJson("/api/favorites/{$listing->id}")->assertNotFound();
    }

    public function test_sold_items_leave_the_cart_and_saved_list(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();

        $this->actingAs($customer)->postJson("/api/cart/{$listing->id}");
        $this->actingAs($customer)->postJson("/api/favorites/{$listing->id}");

        $listing->status = ListingStatus::Sold;
        $listing->save();

        $this->actingAs($customer)->getJson('/api/cart')->assertJsonPath('data.item_count', 0);
        $this->actingAs($customer)->getJson('/api/favorites')->assertJsonCount(0, 'data');
    }

    public function test_customer_can_save_and_unsave_a_listing(): void
    {
        $customer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();

        $this->actingAs($customer)->postJson("/api/favorites/{$listing->id}")->assertNoContent();
        $this->actingAs($customer)->postJson("/api/favorites/{$listing->id}")->assertNoContent();

        $this->actingAs($customer)->getJson('/api/favorites')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $listing->id);

        $this->actingAs($customer)->deleteJson("/api/favorites/{$listing->id}")->assertNoContent();
        $this->actingAs($customer)->getJson('/api/favorites')->assertJsonCount(0, 'data');
    }

    public function test_staff_cannot_buy_or_save(): void
    {
        $listing = Listing::factory()->approved()->create();

        foreach ([User::factory()->worker()->create(), User::factory()->admin()->create()] as $staff) {
            $this->actingAs($staff)->getJson('/api/cart')->assertForbidden();
            $this->actingAs($staff)->postJson("/api/cart/{$listing->id}")->assertForbidden();
            $this->actingAs($staff)->postJson("/api/favorites/{$listing->id}")->assertForbidden();
        }
    }

    public function test_guests_must_sign_in(): void
    {
        $listing = Listing::factory()->approved()->create();

        $this->postJson("/api/cart/{$listing->id}")->assertUnauthorized();
        $this->postJson("/api/favorites/{$listing->id}")->assertUnauthorized();
        $this->getJson('/api/favorites')->assertUnauthorized();
    }
}
