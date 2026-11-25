<?php

namespace Database\Seeders;

use App\Enums\ActivityAction;
use App\Enums\ListingCondition;
use App\Enums\ListingStatus;
use App\Enums\ModerationDecisionType;
use App\Enums\OrderStatus;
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
            'https://lh3.googleusercontent.com/aida-public/AB6AXuDktbHUTjIqpqtwApU80liXknk1_mQwv9jwA_lr5A1LVXy9b76I-qidoGhUtNZFGtZ0Olm6ewi97mnn66u-ogDgzbuFTFRnbG6ri6xwd05yEpiSQvWYb3mRNQ7-145jGhj5_CNwYPvBRj4URK8u82A7KkaVPnMHXZhUKkUDsEMcnLLSrP3GHGvwXQl9CexS7coGEx-hUqhH8DDRSRtxukGfnfaXq8H0WJVF50Bb_0vW',
            '32GB memory, 1TB storage. Battery health 91 percent. Comes with the original charger.');

        $this->makeListing($meron, 'furniture-living-room', 'Eames Lounge Chair & Ottoman', 380000,
            ListingCondition::Excellent, 'Bahir Dar', null, ListingStatus::Approved,
            'https://lh3.googleusercontent.com/aida-public/AB6AXuBXMc6hSL2WYu7TcJxXlSR_OvgVtVFv-ES9XIrFV_N75N0zVz9dZzeubaHtRPBiWtcuRCubtAFqRuZ5pK6RJNQ3aiQexdIEqBn_pxt76hfxa1ZkBvpaS_Ize6ZN6JQeaL0LDuPhl05p0nyNDTuDcPG-9qbuxmDOnnshI5RJLYFzeLvmg8lsv_PJXCEbzZZDC8eidC0K1DCcDVlZJw9CFh5YsMWstJVZsP4kamoTO49F',
            'Walnut and black leather lounge chair with matching ottoman. Leather is soft with no tears.');

        $this->makeListing($abel, 'vehicles-cars', '2019 Land Cruiser Prado TX-L', 12800000,
            ListingCondition::Good, 'Dire Dawa', null, ListingStatus::Approved,
            'https://lh3.googleusercontent.com/aida-public/AB6AXuAMOBQEykbMYA-KGv8Q39yHmVw_PH5nGvnPDWnR86GSkvrriskFPFLYiGC1VSV-k6RY47G4DuHo73Bwdv9sC2VOV5pSFvg1sWLup2nEvkt3yqOdYHYXgOugqPZD15lSbOMkmCeEB-mvXTT__dJdmbH_-8tlPTXo1PTbK9J0QVuU7FDJE6a8i7MOM5DCGvqEwdu3H1QWXfGVm6MpjgvQ6Bmq0rNpkuPgZgbQYbcpwbq7',
            'Pearl white, 42,000 km, automatic. Full service history. One owner.');

        $this->makeListing($meron, 'fashion-traditional-wear', 'Habesha Kemis Tibeb Silk Robe', 28500,
            ListingCondition::Excellent, 'Bishoftu', null, ListingStatus::Approved,
            'https://lh3.googleusercontent.com/aida-public/AB6AXuAkW08ZkghngOR_WwonJzf3w5l89OFemev_i1otErdA33rt2E8XzGyld-RgAHFehZNaFeU6lqbs6k47KbMW5YF9qt5l_z2EesmMENW-PgwrbBoRfOk4c3ZN5csLP3C3X2gxA2SBdMLrYL-cbfCqFwumHamgTrUxVaBFMqmmhPFAaqOCwDoHuvXs5oUYL-_UZzGG3sY1wgGR8Me8GbLIC6Zl_M07kIhMceWWcpNabdXP',
            'Handwoven Habesha Kemis with gold Tibeb borders. Worn twice for weddings.');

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

        // One open report, so the admin reports page has data.
        $report = new Report([
            'reporter_id' => $abel->id,
            'reason' => 'Price looks wrong',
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
