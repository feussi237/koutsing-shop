<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private function check(string $table, string $name, string $expression): void
    {
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            DB::statement("ALTER TABLE `{$table}` ADD CONSTRAINT `{$name}` CHECK ({$expression})");
        }
    }

    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->string('slug', 140)->unique();
            $table->text('description')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // Part manufacturers (Bosch, Brembo...).
        Schema::create('brands', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->string('slug', 140)->unique();
            $table->string('logo')->nullable();
            $table->timestamps();
        });

        // Car makes (Peugeot...), kept apart from part brands.
        Schema::create('vehicle_makes', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->unique();
            $table->string('logo')->nullable();
            $table->timestamps();
        });

        Schema::create('vehicle_models', function (Blueprint $table) {
            $table->id();
            $table->foreignId('make_id')->constrained('vehicle_makes')->restrictOnDelete()->cascadeOnUpdate();
            $table->string('model_name', 150);
            $table->string('engine', 80)->nullable();
            $table->unsignedSmallInteger('year_from');
            $table->unsignedSmallInteger('year_to')->nullable();
            $table->timestamps();
            $table->unique(['make_id', 'model_name', 'engine', 'year_from'], 'uq_vehicle_models');
        });
        $this->check('vehicle_models', 'ck_vehicle_models_years', 'year_to IS NULL OR year_to >= year_from');

        Schema::create('suppliers', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150)->unique();
            $table->string('phone', 30)->nullable();
            $table->string('email', 190)->nullable();
            $table->string('address')->nullable();
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->constrained()->restrictOnDelete()->cascadeOnUpdate();
            $table->foreignId('brand_id')->constrained()->restrictOnDelete()->cascadeOnUpdate();
            $table->foreignId('supplier_id')->nullable()->constrained()->nullOnDelete()->cascadeOnUpdate();
            $table->string('name', 190);
            $table->string('slug', 210)->unique();
            $table->string('detail', 120)->nullable();            // e.g. "5 litres"
            $table->string('sku', 80)->unique();
            $table->string('oem_number', 120)->nullable()->index();
            $table->string('ean', 20)->nullable();
            $table->string('headline', 190)->nullable();
            $table->text('description')->nullable();
            $table->json('specifications')->nullable();           // [{"label": "...", "value": "..."}]
            $table->decimal('price', 12, 2);
            $table->decimal('old_price', 12, 2)->nullable();
            $table->integer('stock_quantity')->default(0);
            $table->unsignedInteger('low_stock_threshold')->default(10);
            $table->boolean('is_best_seller')->default(false);
            $table->boolean('status')->default(true);             // true = active (visible in the shop)
            $table->timestamps();
            $table->softDeletes();
            $table->index(['status', 'category_id']);
            $table->fullText(['name', 'sku', 'oem_number']);
        });
        $this->check('products', 'ck_products_price', 'price >= 0');
        $this->check('products', 'ck_products_old_price', 'old_price IS NULL OR old_price > price');
        $this->check('products', 'ck_products_stock', 'stock_quantity >= 0');

        Schema::create('product_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete()->cascadeOnUpdate();
            $table->string('image_url');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('vehicle_compatibilities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete()->cascadeOnUpdate();
            $table->foreignId('vehicle_model_id')->constrained()->cascadeOnDelete()->cascadeOnUpdate();
            $table->timestamps();
            $table->unique(['product_id', 'vehicle_model_id'], 'uq_compat');
        });

        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->restrictOnDelete()->cascadeOnUpdate();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->enum('movement_type', ['in', 'out', 'adjustment', 'return']);
            $table->integer('quantity');                          // signed: negative = stock leaves
            $table->integer('stock_after');
            $table->string('reason', 190)->nullable();
            $table->nullableMorphs('reference');                  // e.g. the order that caused it
            $table->timestamp('created_at')->useCurrent();
            $table->index(['product_id', 'created_at']);
        });
        $this->check('stock_movements', 'ck_stock_movements_qty', 'quantity <> 0');
    }

    public function down(): void
    {
        foreach (['stock_movements', 'vehicle_compatibilities', 'product_images', 'products', 'suppliers',
                  'vehicle_models', 'vehicle_makes', 'brands', 'categories'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
