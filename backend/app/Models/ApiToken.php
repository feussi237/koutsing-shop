<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class ApiToken extends Model
{
    protected $guarded = [];

    protected $hidden = ['token_hash'];

    protected function casts(): array
    {
        return ['last_used_at' => 'datetime', 'expires_at' => 'datetime'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }

    public static function hash(string $plain): string
    {
        return hash('sha256', $plain);
    }

    /** Creates a token and returns the plain text, which is shown only once. */
    public static function issue(User $user, string $name = 'web', int $days = 30): string
    {
        $plain = Str::random(64);
        $user->apiTokens()->create([
            'name' => $name,
            'token_hash' => self::hash($plain),
            'expires_at' => now()->addDays($days),
        ]);

        return $plain;
    }
}
