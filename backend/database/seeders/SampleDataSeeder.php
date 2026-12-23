<?php

namespace Database\Seeders;

use App\Enums\ActivityAction;
use App\Enums\ListingCondition;
use App\Enums\ListingStatus;
use App\Enums\ModerationDecisionType;
use App\Enums\OrderStatus;
use App\Enums\ReportReason;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Conversation;
use App\Models\Listing;
use App\Models\ModerationDecision;
use App\Models\Order;
use App\Models\Report;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;

// SAMPLE DATA ONLY.
// Every sample account uses an email ending in @sample.reloop.test and the password "password".
// This makes sample records easy to spot and remove.
class SampleDataSeeder extends Seeder
{
    // Each approved sample listing is published a minute earlier than the one before,
    // so "newest first" shows them in the same order as the approved homepage.
    private int $publishedCount = 0;

    public function run(): void
    {
        $this->copySampleImages();

        // Staff accounts
        $admin = $this->makeUser('Selam Admin', 'admin', '+251900000001', UserRole::Admin, 'Addis Ababa');
        $worker = $this->makeUser('Dawit Worker', 'worker', '+251900000002', UserRole::Worker, 'Addis Ababa');

        // Customers. Some of them also sell.
        $hanna = $this->makeUser('Hanna Tesfaye', 'hanna', '+251911000001', UserRole::Customer, 'Addis Ababa');
        $yonas = $this->makeUser('Yonas Bekele', 'yonas', '+251911000002', UserRole::Customer, 'Hawassa');
        $meron = $this->makeUser('Meron Alemu', 'meron', '+251911000003', UserRole::Customer, 'Bahir Dar');
        $abel = $this->makeUser('Abel Girma', 'abel', '+251911000004', UserRole::Customer, 'Dire Dawa');

        // The six "Fresh Finds" from the approved homepage, already approved and public.
        $leica = $this->makeListing($hanna, 'electronics-cameras', 'Vintage Leica M3 Rangefinder (35mm)', 195000,
            ListingCondition::Excellent, 'Addis Ababa', 'Bole Atlas', ListingStatus::Approved,
            'sample-listings/leica-m3.png',
            'Leica M3 from 1956 with a Summicron 50mm f2 lens. Shutter works at all speeds. Light marks on the top plate.');

        $credenza = $this->makeListing($yonas, 'furniture-living-room', '1964 Danish Teak Credenza', 142000,
            ListingCondition::Good, 'Hawassa', null, ListingStatus::Approved,
            'sample-listings/teak-credenza.png',
            'Mid-century teak sideboard with sliding doors. Restored finish, small scratch on the left side.');

        $macbook = $this->makeListing($hanna, 'electronics-laptops', '2021 MacBook Pro 16" M1 Max', 210000,
            ListingCondition::LikeNew, 'Addis Ababa', 'Kazanchis', ListingStatus::Approved,
            'sample-listings/macbook-pro.jpg',
            '32GB memory, 1TB storage. Battery health 91 percent. Comes with the original charger.');

        $this->makeListing($meron, 'furniture-living-room', 'Eames Lounge Chair & Ottoman', 380000,
            ListingCondition::Excellent, 'Bahir Dar', null, ListingStatus::Approved,
            'sample-listings/eames-lounge-chair.jpg',
            'Walnut and black leather lounge chair with matching ottoman. Leather is soft with no tears.');

        $this->makeListing($abel, 'vehicles-cars', '2019 Land Cruiser Prado TX-L', 12800000,
            ListingCondition::Good, 'Dire Dawa', null, ListingStatus::Approved,
            'sample-listings/land-cruiser-prado.jpg',
            'Toyota Land Cruiser in pearl white, 42,000 km, automatic. Full service history. One owner.');

        $this->makeListing($meron, 'fashion-traditional-wear', 'Habesha Kemis Tibeb Silk Robe', 28500,
            ListingCondition::Excellent, 'Bishoftu', null, ListingStatus::Approved,
            'sample-listings/habesha-kemis.jpg',
            'Handwoven Habesha Kemis dress with gold Tibeb borders. Worn twice for weddings.');

        // A seller with several of the same item, so the cart quantity can be tried.
        // It is published a little earlier than the six above, so the homepage stays the same.
        $officeChairs = $this->makeListing($hanna, 'furniture-office', 'Black office chair', 3500,
            ListingCondition::Good, 'Addis Ababa', 'Merkato', ListingStatus::Approved, null,
            'Four matching office chairs from a closed office. Height adjusts, wheels roll well. Price is per chair.');
        $officeChairs->update(['quantity' => 4]);

        // Listings in other states, so the worker queue and seller dashboard have something to show.
        $this->makeListing($yonas, 'electronics-phones', 'iPhone 13, 128GB', 52000,
            ListingCondition::Good, 'Hawassa', 'Piassa', ListingStatus::PendingReview, null,
            'Blue iPhone 13. Small crack on the back glass, screen is perfect.');

        $this->makeListing($abel, 'appliances-kitchen', 'Philips Espresso Machine', 18000,
            ListingCondition::LikeNew, 'Dire Dawa', null, ListingStatus::PendingReview, null,
            'Used for three months. Comes in the original box.');

        $sofa = $this->makeListing($hanna, 'furniture-living-room', 'Three-seat sofa', 25000,
            ListingCondition::Fair, 'Addis Ababa', 'CMC', ListingStatus::ChangesRequested, null,
            'Grey fabric sofa.');

        $this->makeListing($meron, 'fashion-shoes', 'Leather boots, size 41', 4500,
            ListingCondition::Good, 'Bahir Dar', null, ListingStatus::Draft, null,
            'Brown leather boots.');

        // The admin created the worker account. This goes in the activity log too.
        ActivityLog::record(ActivityAction::UserCreated, "{$admin->name} created the worker account for {$worker->name}", $worker, actor: $admin);

        // Moderation history for the approved homepage items and the sofa.
        foreach (Listing::where('status', ListingStatus::Approved)->get() as $listing) {
            ModerationDecision::create([
                'listing_id' => $listing->id,
                'moderator_id' => $worker->id,
                'decision' => ModerationDecisionType::Approved,
            ]);

            ActivityLog::record(ActivityAction::ListingApproved, "{$worker->name} approved \"{$listing->title}\"", $listing, actor: $worker);
        }

        $sofaReason = 'Please add at least two photos of the sofa and describe any stains or damage.';

        ModerationDecision::create([
            'listing_id' => $sofa->id,
            'moderator_id' => $worker->id,
            'decision' => ModerationDecisionType::ChangesRequested,
            'reason' => $sofaReason,
        ]);

        ActivityLog::record(
            ActivityAction::ListingChangesRequested,
            "{$worker->name} asked for changes on \"{$sofa->title}\"",
            $sofa,
            ['reason' => $sofaReason],
            $worker,
        );

        // Hanna saved the teak credenza.
        $hanna->favoriteListings()->attach($credenza->id);

        // Meron asked Hanna about the Leica.
        $conversation = Conversation::create([
            'listing_id' => $leica->id,
            'buyer_id' => $meron->id,
            'seller_id' => $hanna->id,
            'last_message_at' => now()->subHour(),
        ]);

        $conversation->messages()->create([
            'sender_id' => $meron->id,
            'body' => 'Hello, is the Leica still available? Does the light meter work?',
            'read_at' => now()->subHours(2),
            'created_at' => now()->subHours(3),
        ]);

        $conversation->messages()->create([
            'sender_id' => $hanna->id,
            'body' => 'Yes, it is available. The M3 has no built-in meter, but the shutter is accurate.',
            'created_at' => now()->subHour(),
        ]);

        // Yonas ordered the Leica from Hanna.
        $order = Order::create([
            'order_number' => 'RL-2026-000001',
            'buyer_id' => $yonas->id,
            'seller_id' => $hanna->id,
            'total' => $leica->price,
            'buyer_note' => 'I can pick it up in Bole on Saturday.',
        ]);
        $order->status = OrderStatus::Pending;
        $order->save();

        $order->items()->create([
            'listing_id' => $leica->id,
            'title' => $leica->title,
            'price' => $leica->price,
        ]);

        // Abel has two items from different sellers in his cart, not ordered yet.
        $abel->cartItems()->create(['listing_id' => $credenza->id]);
        $abel->cartItems()->create(['listing_id' => $macbook->id]);

        // One open report, so the worker Reports page has data.
        $report = new Report([
            'reporter_id' => $abel->id,
            'reason' => ReportReason::Scam,
            'details' => 'The price seems far too low for this item.',
        ]);
        $report->reportable()->associate($credenza);
        $report->save();
    }

    private function makeUser(string $name, string $handle, string $phone, UserRole $role, string $city): User
    {
        $user = User::create([
            'name' => $name,
            'email' => $handle.'@sample.reloop.test',
            'phone' => $phone,
            'password' => 'password',
            'city' => $city,
        ]);

        // Role is not fillable, so we set it directly.
        $user->role = $role;
        $user->email_verified_at = now();
        $user->save();

        return $user;
    }

    private function makeListing(
        User $seller,
        string $categorySlug,
        string $title,
        int $price,
        ListingCondition $condition,
        string $city,
        ?string $area,
        ListingStatus $status,
        ?string $imagePath,
        string $description,
    ): Listing {
        $listing = new Listing([
            'category_id' => Category::where('slug', $categorySlug)->value('id'),
            'title' => $title,
            'description' => $description,
            'price' => $price,
            'condition' => $condition,
            'city' => $city,
            'area' => $area,
        ]);

        $listing->seller()->associate($seller);
        $listing->status = $status;

        if ($status !== ListingStatus::Draft) {
            $listing->submitted_at = now()->subDays(2);
        }

        if ($status === ListingStatus::Approved) {
            $listing->published_at = now()->subDay()->subMinutes($this->publishedCount++);
        }

        $listing->save();

        if ($imagePath) {
            $listing->images()->create(['path' => $imagePath, 'position' => 0]);
        }

        return $listing;
    }

    // The storage folder is not saved in git, so the sample photos live next to this
    // seeder and get copied into public storage every time the sample data is loaded.
    private function copySampleImages(): void
    {
        foreach (File::files(__DIR__.'/sample-images') as $file) {
            Storage::disk('public')->put('sample-listings/'.$file->getFilename(), $file->getContents());
        }
    }
}
