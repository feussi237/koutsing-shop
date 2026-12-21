<?php

namespace App\Http\Middleware;

use App\Support\Phone;
use Closure;
use Illuminate\Http\Request;

/** Normalizes phone inputs ("699 12 34 56" -> "+237699123456") before validation. */
class NormalizePhones
{
    private const KEYS = ['phone', 'contact_phone', 'payer_phone', 'recipient_phone'];

    public function handle(Request $request, Closure $next)
    {
        $merge = [];
        foreach (self::KEYS as $key) {
            if ($request->has($key)) {
                $merge[$key] = Phone::normalize($request->input($key));
            }
        }
        if ($merge) {
            $request->merge($merge);
        }

        return $next($request);
    }
}
