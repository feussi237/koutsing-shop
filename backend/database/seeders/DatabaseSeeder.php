<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([SettingsSeeder::class, AdminSeeder::class]);

        // Sample catalogue and demo accounts: development and staging only.
        if (! app()->isProduction()) {
            $this->call([CatalogueSeeder::class, DemoDataSeeder::class]);
        }
    }
}
