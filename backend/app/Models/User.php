<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    protected $attributes = ['role' => 'customer', 'is_active' => true, 'locale' => 'fr'];

    protected $fillable = ['name', 'email', 'phone', 'password', 'locale'];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'role' => UserRole::class,
            'is_active' => 'boolean',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::Admin;
    }

    public function cart(): HasOne { return $this->hasOne(Cart::class); }
    public function orders(): HasMany { return $this->hasMany(Order::class); }
    public function addresses(): HasMany { return $this->hasMany(ShippingAddress::class); }
    public function reviews(): HasMany { return $this->hasMany(Review::class); }
    public function notificationsList(): HasMany { return $this->hasMany(UserNotification::class); }
    public function partRequests(): HasMany { return $this->hasMany(SparePartsRequest::class); }
    public function apiTokens(): HasMany { return $this->hasMany(ApiToken::class); }

    /** Reset links point to the React app, not to the API. */
    protected static function booted(): void
    {
        ResetPassword::createUrlUsing(fn ($user, string $token) => rtrim(config('shop.frontend_url'), '/')
            .'/reinitialiser-mot-de-passe?token='.$token.'&email='.urlencode($user->getEmailForPasswordReset()));
    }
}
