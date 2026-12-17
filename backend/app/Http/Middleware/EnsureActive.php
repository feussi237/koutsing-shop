<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Makes sure the "active" flag is honoured on every request (a disabled account is locked out at once). */
class EnsureActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && ! $user->is_active) {
            $user->apiTokens()->delete();
            abort(403, 'Ce compte est désactivé.');
        }

        return $next($request);
    }
}
