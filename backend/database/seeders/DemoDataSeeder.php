<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Review;
use App\Models\User;
use Illuminate\Database\Seeder;

/** Demo customers and reviews. Never run in production. */
class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $product = Product::where('slug', 'disques-bosch')->first();
        if (! $product) {
            return;
        }

        $demo = [
            ['Jean M.', 'jean@example.test', 5, 'Freinage impeccable, montage sans surprise.', 'Installés sur ma Peugeot 308 II. Les dimensions correspondent parfaitement et le freinage est progressif, sans vibration. Très bon rapport qualité-prix.', 'Peugeot 308 II · 1.6 BlueHDi 120'],
            ['Aminata D.', 'aminata@example.test', 5, 'La qualité Bosch au rendez-vous', 'Produit conforme à la référence annoncée. Mon garagiste les a montés sans difficulté et le freinage est silencieux. Je recommande.', 'Citroën C4 II · 1.6 BlueHDi 120'],
            ['Patrick N.', 'patrick@example.test', 4, 'Bon produit, livraison un peu longue', 'Les disques sont de bonne qualité. Je retire une étoile car la livraison a pris quelques jours de plus que prévu.', 'Peugeot 308 II SW · 1.6 BlueHDi 120'],
        ];

        foreach ($demo as $i => [$name, $email, $rating, $title, $comment, $vehicle]) {
            $user = User::firstOrCreate(['email' => $email], ['name' => $name, 'password' => 'Password#2026']);
            Review::firstOrCreate(['user_id' => $user->id, 'product_id' => $product->id], [
                'rating' => $rating, 'title' => $title, 'comment' => $comment, 'vehicle' => $vehicle,
                'created_at' => now()->subDays(10 + $i * 3), 'updated_at' => now()->subDays(10 + $i * 3),
            ]);
        }

        User::firstOrCreate(['email' => 'thomas.martin@example.test'], [
            'name' => 'Thomas Martin', 'phone' => '06 12 34 56 78', 'password' => 'Password#2026',
        ]);
    }
}
