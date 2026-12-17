<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\Supplier;
use App\Models\VehicleMake;
use App\Models\VehicleModel;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/** Sample catalogue taken from the React mock-ups. Safe to run several times. */
class CatalogueSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [];
        foreach (['Freinage', 'Filtres', 'Moteur', 'Suspension', 'Électricité', 'Huiles & entretien'] as $i => $name) {
            $categories[$name] = Category::firstOrCreate(['name' => $name], ['slug' => Str::slug($name), 'sort_order' => $i]);
        }

        $brands = [];
        foreach (['Bosch', 'Brembo', 'Mann-Filter', 'Monroe', 'Castrol', 'Gates'] as $name) {
            $brands[$name] = Brand::firstOrCreate(['name' => $name], ['slug' => Str::slug($name)]);
        }

        $supplier = Supplier::firstOrCreate(['name' => 'Distributeur pièces Douala'], ['phone' => '237600000001']);

        $peugeot = VehicleMake::firstOrCreate(['name' => 'Peugeot']);
        $citroen = VehicleMake::firstOrCreate(['name' => 'Citroën']);
        VehicleMake::firstOrCreate(['name' => 'Renault']);
        VehicleMake::firstOrCreate(['name' => 'Toyota']);

        $m308 = VehicleModel::firstOrCreate(['make_id' => $peugeot->id, 'model_name' => '308 II', 'engine' => '1.6 BlueHDi 120', 'year_from' => 2014], ['year_to' => 2020]);
        $m308sw = VehicleModel::firstOrCreate(['make_id' => $peugeot->id, 'model_name' => '308 II SW', 'engine' => '1.6 BlueHDi 120', 'year_from' => 2014], ['year_to' => 2020]);
        $c4 = VehicleModel::firstOrCreate(['make_id' => $citroen->id, 'model_name' => 'C4 II', 'engine' => '1.6 BlueHDi 120', 'year_from' => 2015], ['year_to' => 2018]);

        $rows = [
            ['disques-bosch', 'Bosch', 'Freinage', 'Jeu de 2 disques de frein avant', '0 986 479 153', 58971, 72090, 24, true, '/assets/disques-de-frein.png',
                'Un freinage précis, à chaque trajet.',
                'Les disques de frein Bosch assurent un freinage régulier et une excellente résistance à la chaleur. Leur finition anticorrosion prolonge leur durée de vie. Vendus par paire, pour le remplacement des deux disques du train avant.',
                [['label' => 'Position', 'value' => 'Essieu avant'], ['label' => 'Diamètre / épaisseur', 'value' => '283 mm / 26 mm'], ['label' => 'Type de disque', 'value' => 'Ventilé'], ['label' => 'Référence OEM', 'value' => 'PSA 4249.19 · 4249.18']],
                'PSA 4249.19', '4047024139557', [$m308, $m308sw, $c4], null],
            ['plaquettes-brembo', 'Brembo', 'Freinage', 'Jeu de plaquettes avant', 'P 61 066', 25451, null, 56, false, '/assets/plaquettes-de-frein.png', null, null, null, 'PSA 4252.A1', null, [$m308, $m308sw], null],
            ['filtre-mann', 'Mann-Filter', 'Filtres', 'Filtre à huile HU 711/51 x', 'HU 711/51 X', 8462, 10823, 112, false, '/assets/filtre-a-huile.png', null, null, null, 'PSA 1109.AY', null, [$m308, $m308sw, $c4], null],
            ['amortisseur-monroe', 'Monroe', 'Suspension', 'Amortisseur avant droit', 'G 7328', 42572, null, 7, false, '/assets/amortisseur-avant.png', null, null, null, 'PSA 5202.QE', null, [$m308], null],
            ['huile-castrol', 'Castrol', 'Huiles & entretien', 'Huile moteur EDGE 5W-30', '15F7E7', 28141, 32732, 18, false, '/assets/huile-moteur.png', null, null, null, null, null, [$m308, $m308sw, $c4], '5 litres'],
            ['distribution-gates', 'Gates', 'Moteur', 'Kit de distribution + pompe', 'KP15656XS', 78649, null, 9, false, '/assets/kit-de-distribution.png', null, null, null, 'PSA 0816.Q9', null, [$m308], null],
        ];

        foreach ($rows as [$slug, $brand, $category, $name, $sku, $price, $old, $stock, $best, $image, $headline, $description, $specs, $oem, $ean, $compat, $detail]) {
            $product = Product::firstOrCreate(['slug' => $slug], [
                'category_id' => $categories[$category]->id,
                'brand_id' => $brands[$brand]->id,
                'supplier_id' => $supplier->id,
                'name' => $name,
                'detail' => $detail,
                'sku' => $sku,
                'oem_number' => $oem,
                'ean' => $ean,
                'headline' => $headline,
                'description' => $description,
                'specifications' => $specs,
                'price' => $price,
                'old_price' => $old,
                'stock_quantity' => $stock,
                'is_best_seller' => $best,
            ]);

            if ($product->wasRecentlyCreated) {
                $product->images()->create(['image_url' => $image]);
                $product->vehicleModels()->syncWithoutDetaching(collect($compat)->pluck('id'));
            }
        }

        // Extra views of the first product (product page gallery).
        $disques = Product::where('slug', 'disques-bosch')->first();
        if ($disques && $disques->images()->count() === 1) {
            foreach ([1, 2, 3] as $n) {
                $disques->images()->create(['image_url' => "/assets/disques-vue-{$n}.png", 'sort_order' => $n]);
            }
        }
    }
}
