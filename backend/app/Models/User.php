<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

#[Fillable([
    'client_code',
    'name',
    'email',
    'password',
    'phone',
    'whatsapp_number',
    'city',
    'account_type',
    'company_name',
    'is_verified',
    'newsletter_opt_in',
    'is_admin',
    'is_garage',
    'garage_specialties',
    'garage_address',
    'garage_description',
    'garage_photo_path',
])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    protected static function booted(): void
    {
        static::creating(function (User $user) {
            if (empty($user->client_code)) {
                do {
                    $code = 'CLI-' . strtoupper(Str::random(6));
                } while (static::where('client_code', $code)->exists());

                $user->client_code = $code;
            }
        });
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_verified' => 'boolean',
            'newsletter_opt_in' => 'boolean',
            'is_admin' => 'boolean',
            'is_garage' => 'boolean',
            'garage_specialties' => 'array',
        ];
    }

    public function vehicles(): HasMany
    {
        return $this->hasMany(Vehicle::class);
    }

    public function favorites(): HasMany
    {
        return $this->hasMany(Favorite::class);
    }

    public function savedSearches(): HasMany
    {
        return $this->hasMany(SavedSearch::class);
    }

    public function parkVehicles(): HasMany
    {
        return $this->hasMany(ParkVehicle::class);
    }

    public function quoteHeader(): HasOne
    {
        return $this->hasOne(QuoteHeader::class);
    }

    public function createdQuotes(): HasMany
    {
        return $this->hasMany(Quote::class, 'author_id');
    }

    public function receivedQuotes(): HasMany
    {
        return $this->hasMany(Quote::class, 'client_id');
    }

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    public function userNotifications(): HasMany
    {
        return $this->hasMany(UserNotification::class);
    }

    public function garages(): HasMany
    {
        return $this->hasMany(Garage::class);
    }
}
