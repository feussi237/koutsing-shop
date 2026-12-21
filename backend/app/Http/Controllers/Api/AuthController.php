<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\ApiToken;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;

class AuthController extends Controller
{
    public static function passwordRule(): PasswordRule
    {
        return PasswordRule::min(8)->mixedCase()->numbers();
    }

    public function register(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'email' => ['required', 'email:rfc', 'max:190', 'unique:users,email'],
            'phone' => ['required', 'string', 'regex:'.\App\Support\Phone::REGEX],
            'password' => ['required', 'confirmed', self::passwordRule()],
            'locale' => ['nullable', 'in:fr,en'],
        ]);

        $user = User::create($data);   // role defaults to "customer": it is not mass-assignable
        Log::info('auth.registered', ['user_id' => $user->id]);

        return response()->json([
            'user' => new UserResource($user),
            'token' => ApiToken::issue($user),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);

        $user = User::where('email', $credentials['email'])->first();
        // Same answer for "unknown e-mail" and "wrong password" so accounts cannot be enumerated.
        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            Log::warning('auth.login_failed', ['ip' => $request->ip()]);

            return response()->json(['message' => 'E-mail ou mot de passe incorrect.', 'code' => 'invalid_credentials'], 401);
        }
        if (! $user->is_active) {
            return response()->json(['message' => 'Ce compte est désactivé.', 'code' => 'account_disabled'], 403);
        }

        Log::info('auth.login', ['user_id' => $user->id]);

        return response()->json(['user' => new UserResource($user), 'token' => ApiToken::issue($user)]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->attributes->get('api_token')?->delete();

        return response()->json(['message' => 'Déconnecté.']);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);
        Password::sendResetLink($request->only('email'));

        // Identical answer whether or not the e-mail exists.
        return response()->json(['message' => 'Si cette adresse existe, un lien de réinitialisation vient d’être envoyé.']);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', self::passwordRule()],
        ]);

        $status = Password::reset($data, function (User $user, string $password) {
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            $user->apiTokens()->delete();   // every session is signed out
            event(new PasswordReset($user));
        });

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json(['message' => 'Ce lien est invalide ou a expiré.', 'code' => 'invalid_reset_token'], 422);
        }

        return response()->json(['message' => 'Mot de passe mis à jour. Vous pouvez vous connecter.']);
    }
}
