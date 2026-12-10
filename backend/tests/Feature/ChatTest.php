<?php

namespace Tests\Feature;

use App\Enums\ListingStatus;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ChatTest extends TestCase
{
    use RefreshDatabase;

    // A buyer opens a chat about a live listing and returns its id.
    private function startChat(User $buyer, Listing $listing): int
    {
        return $this->actingAs($buyer)
            ->postJson("/api/listings/{$listing->id}/conversations")
            ->json('data.id');
    }

    // A 1 x 1 pixel PNG. Real image bytes, so the "image" rule accepts it.
    private function photo(string $name = 'photo.png'): UploadedFile
    {
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');

        return UploadedFile::fake()->createWithContent($name, $png);
    }

    public function test_buyer_can_start_a_chat_about_a_live_listing(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();

        $this->actingAs($buyer)->postJson("/api/listings/{$listing->id}/conversations")
            ->assertCreated()
            ->assertJsonPath('data.my_role', 'buyer')
            ->assertJsonPath('data.other_person.id', $listing->seller_id)
            ->assertJsonPath('data.listing.id', $listing->id);
    }

    public function test_pressing_the_button_again_opens_the_same_chat(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();

        $firstId = $this->startChat($buyer, $listing);

        $this->actingAs($buyer)->postJson("/api/listings/{$listing->id}/conversations")
            ->assertOk()
            ->assertJsonPath('data.id', $firstId);

        $this->assertSame(1, Conversation::count());
    }

    public function test_seller_cannot_start_a_chat_about_their_own_listing(): void
    {
        $seller = User::factory()->create();
        $listing = Listing::factory()->approved()->create(['seller_id' => $seller->id]);

        $this->actingAs($seller)->postJson("/api/listings/{$listing->id}/conversations")->assertStatus(422);
    }

    public function test_a_chat_cannot_start_on_a_listing_that_is_not_live(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->pending()->create();

        $this->actingAs($buyer)->postJson("/api/listings/{$listing->id}/conversations")->assertNotFound();
    }

    public function test_staff_and_visitors_cannot_use_chat(): void
    {
        $listing = Listing::factory()->approved()->create();

        $this->postJson("/api/listings/{$listing->id}/conversations")->assertUnauthorized();
        $this->getJson('/api/conversations')->assertUnauthorized();

        foreach ([User::factory()->worker()->create(), User::factory()->admin()->create()] as $staff) {
            $this->actingAs($staff)->postJson("/api/listings/{$listing->id}/conversations")->assertForbidden();
            $this->actingAs($staff)->getJson('/api/conversations')->assertForbidden();
        }
    }

    public function test_buyer_and_seller_can_send_messages_to_each_other(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $seller = $listing->seller;
        $chatId = $this->startChat($buyer, $listing);

        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Is it still available?'])
            ->assertCreated()
            ->assertJsonPath('data.is_mine', true);

        $this->actingAs($seller)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Yes, it is.'])
            ->assertCreated();

        // Both see the two messages, oldest first.
        $this->actingAs($buyer)->getJson("/api/conversations/{$chatId}/messages")
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.body', 'Is it still available?')
            ->assertJsonPath('data.0.is_mine', true)
            ->assertJsonPath('data.1.is_mine', false);
    }

    public function test_seller_sees_the_chat_only_after_the_first_message(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $seller = $listing->seller;
        $chatId = $this->startChat($buyer, $listing);

        $this->actingAs($seller)->getJson('/api/conversations')->assertJsonCount(0, 'data');

        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Hello']);

        $this->actingAs($seller)->getJson('/api/conversations')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.my_role', 'seller')
            ->assertJsonPath('data.0.other_person.name', $buyer->name)
            ->assertJsonPath('data.0.last_message.body', 'Hello')
            ->assertJsonPath('data.0.unread_count', 1);
    }

    public function test_opening_a_chat_marks_the_messages_as_read(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $seller = $listing->seller;
        $chatId = $this->startChat($buyer, $listing);

        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Hello']);
        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Are you there?']);

        $this->actingAs($seller)->getJson('/api/conversations/unread-count')->assertJsonPath('data.count', 2);

        // The buyer's own messages are not unread for the buyer.
        $this->actingAs($buyer)->getJson('/api/conversations/unread-count')->assertJsonPath('data.count', 0);

        $this->actingAs($seller)->getJson("/api/conversations/{$chatId}/messages");

        $this->actingAs($seller)->getJson('/api/conversations/unread-count')->assertJsonPath('data.count', 0);

        // The buyer can now see that the seller read them.
        $response = $this->actingAs($buyer)->getJson("/api/conversations/{$chatId}/messages");

        $this->assertNotNull($response->json('data.1.read_at'));
        $response->assertJsonPath('meta.read_up_to', $response->json('data.1.id'));
    }

    public function test_only_new_messages_come_back_when_checking_again(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $firstId = $this->actingAs($buyer)
            ->postJson("/api/conversations/{$chatId}/messages", ['body' => 'First'])
            ->json('data.id');

        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Second']);

        $this->actingAs($buyer)->getJson("/api/conversations/{$chatId}/messages?after={$firstId}")
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.body', 'Second');
    }

    public function test_other_people_cannot_read_or_write_in_a_chat(): void
    {
        $buyer = User::factory()->create();
        $stranger = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Private']);

        $this->actingAs($stranger)->getJson("/api/conversations/{$chatId}")->assertForbidden();
        $this->actingAs($stranger)->getJson("/api/conversations/{$chatId}/messages")->assertForbidden();
        $this->actingAs($stranger)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Hi'])->assertForbidden();
        $this->actingAs($stranger)->getJson('/api/conversations')->assertJsonCount(0, 'data');
        $this->actingAs($stranger)->getJson('/api/conversations/unread-count')->assertJsonPath('data.count', 0);
    }

    public function test_empty_and_very_long_messages_are_refused(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => '   '])
            ->assertJsonValidationErrors('body');

        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => str_repeat('a', 2001)])
            ->assertJsonValidationErrors('body');
    }

    public function test_the_chat_stays_open_after_the_listing_is_sold(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $listing->status = ListingStatus::Sold;
        $listing->save();

        // The button still opens the old chat, and it shows the item as sold.
        $this->actingAs($buyer)->postJson("/api/listings/{$listing->id}/conversations")
            ->assertOk()
            ->assertJsonPath('data.id', $chatId)
            ->assertJsonPath('data.listing.status', 'sold');

        $this->actingAs($buyer)->postJson("/api/conversations/{$chatId}/messages", ['body' => 'Where shall we meet?'])
            ->assertCreated();
    }

    public function test_the_chat_list_never_shows_email_or_phone(): void
    {
        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $this->actingAs($buyer)->getJson("/api/conversations/{$chatId}")
            ->assertJsonMissingPath('data.other_person.email')
            ->assertJsonMissingPath('data.other_person.phone');
    }

    public function test_buyer_can_send_a_photo_and_both_people_can_see_it(): void
    {
        Storage::fake('local');

        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $photoUrl = $this->actingAs($buyer)
            ->post("/api/conversations/{$chatId}/messages", [
                'photo' => $this->photo('scratch.png'),
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.body', null)
            ->json('data.photo_url');

        $this->assertNotNull($photoUrl);

        // Saved in the private folder, not in public storage.
        Storage::disk('local')->assertExists(Conversation::first()->messages()->first()->photo_path);

        $this->actingAs($buyer)->get($photoUrl)->assertOk();
        $this->actingAs($listing->seller)->get($photoUrl)->assertOk();

        // The chat list says the last message was a photo.
        $this->actingAs($listing->seller)->getJson('/api/conversations')
            ->assertJsonPath('data.0.last_message.has_photo', true);
    }

    public function test_a_photo_can_have_text_with_it(): void
    {
        Storage::fake('local');

        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $this->actingAs($buyer)
            ->post("/api/conversations/{$chatId}/messages", [
                'body' => 'Is this scratch on yours too?',
                'photo' => $this->photo('scratch.png'),
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.body', 'Is this scratch on yours too?')
            ->assertJsonPath('data.photo_url', fn ($url) => $url !== null);
    }

    public function test_strangers_cannot_see_a_chat_photo(): void
    {
        Storage::fake('local');

        $buyer = User::factory()->create();
        $stranger = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $photoUrl = $this->actingAs($buyer)
            ->post("/api/conversations/{$chatId}/messages", [
                'photo' => $this->photo('private.png'),
            ], ['Accept' => 'application/json'])
            ->json('data.photo_url');

        $this->actingAs($stranger)->getJson($photoUrl)->assertForbidden();

        // Visitors are refused too.
        auth()->forgetGuards();
        $this->getJson($photoUrl)->assertUnauthorized();
    }

    public function test_a_photo_cannot_be_reached_through_another_chat(): void
    {
        Storage::fake('local');

        $buyer = User::factory()->create();
        $chatId = $this->startChat($buyer, Listing::factory()->approved()->create());
        $otherChatId = $this->startChat($buyer, Listing::factory()->approved()->create());

        $messageId = $this->actingAs($buyer)
            ->post("/api/conversations/{$chatId}/messages", [
                'photo' => $this->photo('photo.png'),
            ], ['Accept' => 'application/json'])
            ->json('data.id');

        $this->actingAs($buyer)->getJson("/api/conversations/{$otherChatId}/messages/{$messageId}/photo")->assertNotFound();
    }

    public function test_wrong_files_and_photos_over_5_mb_are_refused(): void
    {
        Storage::fake('local');

        $buyer = User::factory()->create();
        $listing = Listing::factory()->approved()->create();
        $chatId = $this->startChat($buyer, $listing);

        $this->actingAs($buyer)
            ->post("/api/conversations/{$chatId}/messages", [
                'photo' => UploadedFile::fake()->create('notes.pdf', 100, 'application/pdf'),
            ], ['Accept' => 'application/json'])
            ->assertJsonValidationErrors('photo');

        $this->actingAs($buyer)
            ->post("/api/conversations/{$chatId}/messages", [
                'photo' => $this->photo('huge.png')->size(5121),
            ], ['Accept' => 'application/json'])
            ->assertJsonValidationErrors('photo');

        $this->assertSame(0, Conversation::first()->messages()->count());
    }
}
