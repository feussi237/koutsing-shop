<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function show(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    public function update(Request $request): UserResource
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:150'],
            'email' => ['sometimes', 'required', 'email:rfc', 'max:190', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['sometimes', 'required', 'string', 'regex:'.\App\Support\Phone::REGEX],
            'locale' => ['sometimes', 'in:fr,en'],
            'current_password' => ['required_with:email', 'string'],
        ]);

        // Changing the e-mail (the login) needs the current password.
        if (isset($data['email']) && $data['email'] !== $user->email && ! Hash::check($data['current_password'] ?? '', $user->password)) {
            return abort(422, 'Mot de passe actuel incorrect.');
        }
        unset($data['current_password']);

        $user->update($data);

        return new UserResource($user->refresh());
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', AuthController::passwordRule(), 'different:current_password'],
        ]);

        $user = $request->user();
        if (! Hash::check($data['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Mot de passe actuel incorrect.', 'code' => 'validation_error',
                'errors' => ['current_password' => ['Mot de passe actuel incorrect.']],
            ], 422);
        }

        $user->update(['password' => $data['password']]);
        // Sign out every other device.
        $user->apiTokens()->where('id', '!=', $request->attributes->get('api_token')->id)->delete();

        return response()->json(['message' => 'Mot de passe mis à jour.']);
    }
}
