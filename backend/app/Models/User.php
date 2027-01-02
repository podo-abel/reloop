<?php

namespace App\Models;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Notifications\ResetPassword;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Http\UploadedFile;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\HasApiTokens;

// Role and status are left out of Fillable on purpose.
// They are set in code by admins, never straight from a sign-up form.
#[Fillable(['name', 'email', 'phone', 'password', 'city'])]
#[Hidden(['password', 'remember_token', 'google_id', 'chapa_subaccount_id'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    // Same defaults as the database, so a brand new user object already has them.
    protected $attributes = [
        'role' => 'customer',
        'status' => 'active',
        'must_change_password' => false,
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'must_change_password' => 'boolean',
            'role' => UserRole::class,
            'status' => UserStatus::class,
        ];
    }

    public function hasRole(UserRole ...$roles): bool
    {
        return in_array($this->role, $roles, true);
    }

    // People who signed up with Google have no phone number until they add one.
    public function hasPhone(): bool
    {
        return $this->phone !== null;
    }

    // Sellers can take online payments once they have added where to receive the money.
    public function acceptsOnlinePayment(): bool
    {
        return $this->chapa_subaccount_id !== null;
    }

    public function isActive(): bool
    {
        return $this->status === UserStatus::Active;
    }

    // Laravel calls this for "forgot password". The email is in the language of the website.
    public function sendPasswordResetNotification($token): void
    {
        $this->notify((new ResetPassword($token))->locale(app()->getLocale()));
    }

    // Saves a new profile photo, or removes it when there is none. The old file is deleted.
    public function changePhoto(?UploadedFile $photo): void
    {
        $oldPath = $this->avatar_path;

        $this->avatar_path = $photo?->store('avatars', 'public');
        $this->save();

        if ($oldPath) {
            Storage::disk('public')->delete($oldPath);
        }
    }

    // Full web address of the profile photo, for the frontend.
    public function photoUrl(): ?string
    {
        return $this->avatar_path ? Storage::disk('public')->url($this->avatar_path) : null;
    }

    // Listings this user is selling.
    public function listings(): HasMany
    {
        return $this->hasMany(Listing::class, 'seller_id');
    }

    public function favoriteListings(): BelongsToMany
    {
        return $this->belongsToMany(Listing::class, 'favorites')->withTimestamps();
    }

    public function cartItems(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    public function ordersAsBuyer(): HasMany
    {
        return $this->hasMany(Order::class, 'buyer_id');
    }

    public function ordersAsSeller(): HasMany
    {
        return $this->hasMany(Order::class, 'seller_id');
    }

    // Ratings this user got as a seller.
    public function ratingsReceived(): HasMany
    {
        return $this->hasMany(Rating::class, 'seller_id');
    }

    // Adds the average stars and the number of ratings, for the public seller details.
    public function scopeWithRating(Builder $query): void
    {
        $query->withAvg('ratingsReceived', 'stars')->withCount('ratingsReceived');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'buyer_id');
    }

    // Decisions this user made as a worker.
    public function moderationDecisions(): HasMany
    {
        return $this->hasMany(ModerationDecision::class, 'moderator_id');
    }
}
