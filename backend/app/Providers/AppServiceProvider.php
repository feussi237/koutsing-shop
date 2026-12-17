<?php

namespace App\Providers;

use App\Models\ApiToken;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Guard "api": Authorization: Bearer <token>. Only the SHA-256 hash of the token is stored.
        Auth::viaRequest('api-token', function (Request $request) {
            $plain = $request->bearerToken();
            if (! $plain) {
                return null;
            }

            $token = ApiToken::with('user')->where('token_hash', ApiToken::hash($plain))->first();
            if (! $token || ($token->expires_at && $token->expires_at->isPast()) || ! $token->user) {
                return null;
            }

            if (! $token->last_used_at || $token->last_used_at->lt(now()->subMinutes(5))) {
                $token->forceFill(['last_used_at' => now()])->save();
            }
            $request->attributes->set('api_token', $token);

            return $token->user;
        });

        RateLimiter::for('api', fn (Request $r) => Limit::perMinute(120)->by($r->user()?->id ?: $r->ip()));
        RateLimiter::for('login', fn (Request $r) => [
            Limit::perMinute(5)->by(strtolower((string) $r->input('email')).'|'.$r->ip()),
            Limit::perMinute(30)->by($r->ip()),
        ]);
        RateLimiter::for('register', fn (Request $r) => Limit::perHour(10)->by($r->ip()));
        RateLimiter::for('password-reset', fn (Request $r) => Limit::perMinute(3)->by(strtolower((string) $r->input('email')).'|'.$r->ip()));
        RateLimiter::for('public-form', fn (Request $r) => Limit::perMinute(5)->by($r->ip()));
        RateLimiter::for('checkout', fn (Request $r) => Limit::perMinute(10)->by($r->user()?->id ?: $r->ip()));
    }
}
