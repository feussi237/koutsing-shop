<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\NotificationType;
use App\Enums\UserRole;
use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\Language;
use App\Models\Setting;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SettingsAdminController extends Controller
{
    public function show()
    {
        $stored = Setting::pluck('value', 'key');

        return response()->json(['data' => collect(config('shop.defaults'))->map(fn ($d, $k) => $stored[$k] ?? $d[0])]);
    }

    public function update(Request $request)
    {
        $data = $request->validate([
            'shop_name' => ['sometimes', 'string', 'max:80'], 'currency' => ['sometimes', 'string', 'max:10'],
            'whatsapp_number' => ['sometimes', 'string', 'regex:/^[0-9]{8,15}$/'], 'contact_phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'contact_email' => ['sometimes', 'nullable', 'email', 'max:190'], 'vat_rate' => ['sometimes', 'numeric', 'between:0,50'],
            'shipping_fee' => ['sometimes', 'numeric', 'min:0', 'max:1000000'], 'free_shipping_from' => ['sometimes', 'numeric', 'min:0', 'max:100000000'],
            'low_stock_threshold' => ['sometimes', 'integer', 'min:0', 'max:100000'],
        ]);
        // Only known keys are ever written (the request cannot create arbitrary settings).
        foreach ($data as $key => $value) {
            Setting::updateOrCreate(['key' => $key], ['value' => (string) $value, 'is_public' => config("shop.defaults.$key.1")]);
        }

        return $this->show();
    }

    // ---- Languages ------------------------------------------------------------------------
    public function languages()
    {
        return response()->json(['data' => Language::orderByDesc('is_default')->orderBy('code')->get()]);
    }

    public function saveLanguage(Request $request, string $code)
    {
        $data = $request->validate(['name' => ['sometimes', 'string', 'max:60'], 'is_active' => ['sometimes', 'boolean'], 'is_default' => ['sometimes', 'boolean']]);
        if (! preg_match('/^[a-z]{2}$/', $code)) {
            throw new ApiException('Code langue invalide (2 lettres).', 'validation_error', 422);
        }
        DB::transaction(function () use ($code, $data) {
            $lang = Language::firstOrNew(['code' => $code]);
            if (! $lang->exists && empty($data['name'])) {
                throw new ApiException('Le nom est requis pour une nouvelle langue.', 'validation_error', 422);
            }
            $lang->fill($data + ['is_active' => $lang->is_active ?? true, 'is_default' => $lang->is_default ?? false]);
            if (($data['is_default'] ?? false)) {
                $lang->is_active = true;
                Language::where('code', '!=', $code)->update(['is_default' => false]);
            }
            if (! $lang->is_active && $lang->is_default) {
                throw new ApiException('La langue par défaut ne peut pas être désactivée.', 'invalid_state', 409);
            }
            if ($lang->exists && ! $lang->is_default && $lang->getOriginal('is_default') && ! Language::where('code', '!=', $code)->where('is_default', true)->exists()) {
                throw new ApiException('Il faut toujours une langue par défaut.', 'invalid_state', 409);
            }
            $lang->save();
        });

        return $this->languages();
    }

    // ---- Notifications ----------------------------------------------------------------------
    public function sendNotification(Request $request)
    {
        $data = $request->validate([
            'audience' => ['required', 'in:all,user'], 'user_id' => ['required_if:audience,user', 'nullable', 'integer'],
            'type' => ['sometimes', 'in:promotion,system'], 'title' => ['required', 'string', 'max:190'], 'message' => ['required', 'string', 'max:2000'],
        ]);
        $type = $data['type'] ?? 'system';
        $ids = $data['audience'] === 'user'
            ? User::where('role', UserRole::Customer->value)->where('id', $data['user_id'])->pluck('id')
            : User::where('role', UserRole::Customer->value)->where('is_active', true)->pluck('id');
        if ($ids->isEmpty()) {
            throw new ApiException('Aucun destinataire.', 'no_recipient', 422);
        }
        foreach ($ids->chunk(500) as $chunk) {
            UserNotification::insert($chunk->map(fn ($id) => ['user_id' => $id, 'title' => $data['title'], 'message' => $data['message'], 'type' => $type, 'status' => 'unread', 'created_at' => now()])->all());
        }

        return response()->json(['sent' => $ids->count()], 201);
    }
}
