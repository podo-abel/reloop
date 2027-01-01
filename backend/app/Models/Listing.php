<?php

namespace App\Models;

use App\Enums\ListingCondition;
use App\Enums\ListingStatus;
use App\Enums\ModerationDecisionType;
use App\Enums\ReportStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Support\Facades\DB;

// Status and dates are not fillable. They only change through the
// submit and moderation steps, so a seller cannot publish their own listing.
#[Fillable(['category_id', 'title', 'description', 'price', 'quantity', 'negotiable', 'condition', 'city', 'area'])]
class Listing extends Model
{
    use HasFactory;

    // The cities a seller can choose. The Explore filter uses the same list.
    public const CITIES = ['Addis Ababa', 'Hawassa', 'Bahir Dar', 'Dire Dawa', 'Bishoftu', 'Adama', 'Mekelle', 'Gondar'];

    // A listing can have up to 8 photos. The first one is the cover.
    public const MAX_PHOTOS = 8;

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'negotiable' => 'boolean',
            'condition' => ListingCondition::class,
            'status' => ListingStatus::class,
            'submitted_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    // Only approved listings are visible to the public.
    public function scopePublished(Builder $query): void
    {
        $query->where('status', ListingStatus::Approved);
    }

    public function seller(): BelongsTo
    {
        return $this->belongsTo(User::class, 'seller_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ListingImage::class)->orderBy('position');
    }

    public function coverImage(): HasOne
    {
        return $this->hasOne(ListingImage::class)->orderBy('position');
    }

    public function moderationDecisions(): HasMany
    {
        return $this->hasMany(ModerationDecision::class)->latest();
    }

    // The worker's most recent decision. Its reason is shown to the seller.
    public function latestDecision(): HasOne
    {
        return $this->hasOne(ModerationDecision::class)->latestOfMany();
    }

    public function favoritedBy(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'favorites')->withTimestamps();
    }

    public function conversations(): HasMany
    {
        return $this->hasMany(Conversation::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function reports(): MorphMany
    {
        return $this->morphMany(Report::class, 'reportable');
    }

    // A worker (after a report) or an admin takes the listing off the site for good.
    // Returns how many open reports were closed with it.
    public function removeByStaff(User $staff, string $reason): int
    {
        return DB::transaction(function () use ($staff, $reason) {
            // Read it again and lock it, in case someone else is changing it right now.
            $this->setRawAttributes(self::lockForUpdate()->findOrFail($this->id)->getAttributes(), true);

            abort_if($this->status === ListingStatus::Removed, 409, __('This listing was already removed.'));

            $this->status = ListingStatus::Removed;
            $this->save();

            // Saved as a moderation decision, so the seller sees the reason on "My listings".
            $this->moderationDecisions()->create([
                'moderator_id' => $staff->id,
                'decision' => ModerationDecisionType::Removed,
                'reason' => $reason,
            ]);

            return $this->reports()
                ->where('status', ReportStatus::Open)
                ->update([
                    'status' => ReportStatus::Resolved->value,
                    'handled_by' => $staff->id,
                    'resolution_note' => $reason,
                    'updated_at' => now(),
                ]);
        });
    }
}
