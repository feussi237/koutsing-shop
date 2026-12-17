<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = env('ADMIN_EMAIL');
        $password = env('ADMIN_PASSWORD');

        if (! $email || ! $password) {
            $this->command?->warn('ADMIN_EMAIL / ADMIN_PASSWORD are not set: no administrator was created.');

            return;
        }

        if (strlen($password) < 12) {
            // Unquoted "#" in .env starts a comment, which silently truncates passwords: refuse weak values.
            $this->command?->error('ADMIN_PASSWORD must be at least 12 characters (wrap it in double quotes in .env if it contains "#").');

            return;
        }

        $admin = User::firstOrNew(['email' => $email]);
        if (! $admin->exists) {
            $admin->fill(['name' => 'Administrateur', 'password' => $password]);
            $admin->role = UserRole::Admin;   // role is not mass-assignable
            $admin->save();
            $this->command?->info("Administrator created: {$email}");
        }
    }
}
