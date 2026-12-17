<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Language;
use App\Models\Setting;

class SettingsController extends Controller
{
    /** Public website settings (shop name, WhatsApp number, VAT, shipping...) and active languages. */
    public function show()
    {
        $settings = Setting::where('is_public', true)->pluck('value', 'key');

        return response()->json([
            'settings' => $settings,
            'languages' => Language::where('is_active', true)->orderByDesc('is_default')->get(['code', 'name', 'is_default']),
        ]);
    }
}
