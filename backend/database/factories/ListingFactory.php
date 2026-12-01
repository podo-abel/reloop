<?php

namespace Database\Factories;

use App\Enums\ListingCondition;
use App\Enums\ListingStatus;
use App\Models\Category;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Listing>
 */
class ListingFactory extends Factory
{
    public function definition(): array
    {
        return [
            'seller_id' => User::factory(),
            'category_id' => Category::factory(),
            'title' => fake()->words(3, true),
            'description' => fake()->paragraph(),
            'price' => fake()->numberBetween(500, 200000),
            'quantity' => 1,
            'negotiable' => false,
            'condition' => fake()->randomElement(ListingCondition::cases()),
            'city' => fake()->randomElement(['Addis Ababa', 'Hawassa', 'Bahir Dar', 'Dire Dawa']),
            'status' => ListingStatus::Draft,
        ];
    }

    public function approved(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => ListingStatus::Approved,
            'submitted_at' => now()->subDay(),
            'published_at' => now(),
        ]);
    }

    public function pending(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => ListingStatus::PendingReview,
            'submitted_at' => now(),
        ]);
    }
}
