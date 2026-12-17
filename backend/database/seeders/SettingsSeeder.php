<?php

namespace Database\Seeders;

use App\Models\Language;
use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingsSeeder extends Seeder
{
    public function run(): void
    {
        foreach (config('shop.defaults') as $key => [$value, $public]) {
            Setting::firstOrCreate(['key' => $key], ['value' => $value, 'is_public' => $public]);
        }

        Language::firstOrCreate(['code' => 'fr'], ['name' => 'Français', 'is_active' => true, 'is_default' => true]);
        Language::firstOrCreate(['code' => 'en'], ['name' => 'English', 'is_active' => true, 'is_default' => false]);
    }
}
