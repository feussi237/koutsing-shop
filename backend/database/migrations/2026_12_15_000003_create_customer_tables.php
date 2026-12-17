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
        Schema::create('shipping_addresses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('label', 60)->default('Domicile');
            $table->string('recipient_name', 150);
            $table->string('phone', 30);
            $table->string('address_line', 255);
            $table->string('city', 120);
            $table->string('region', 120)->nullable();
            $table->string('postal_code', 20)->nullable();
            $table->string('country', 80)->default('Cameroun');
            $table->boolean('is_default')->default(false);
            $table->timestamps();
            $table->index(['user_id', 'is_default']);
        });

        Schema::create('carts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete(); // one cart per customer
            $table->timestamps();
        });

        Schema::create('cart_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cart_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('quantity')->default(1);
            $table->timestamps();
            $table->unique(['cart_id', 'product_id'], 'uq_cart_product');
        });
        $this->check('cart_items', 'ck_cart_items_qty', 'quantity > 0');

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('rating');
            $table->string('title', 190)->nullable();
            $table->text('comment')->nullable();
            $table->string('vehicle', 150)->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamps();
            $table->unique(['user_id', 'product_id'], 'uq_review_once');
            $table->index(['product_id', 'is_published']);
        });
        $this->check('reviews', 'ck_reviews_rating', 'rating BETWEEN 1 AND 5');

        Schema::create('review_votes', function (Blueprint $table) {
            $table->foreignId('review_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent();
            $table->primary(['review_id', 'user_id']);
        });

        // Visitors may also ask for a part: user_id is optional, contact fields are then required.
        Schema::create('spare_parts_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('contact_name', 150);
            $table->string('contact_email', 190)->nullable();
            $table->string('contact_phone', 30)->nullable();
            $table->string('reference_number', 120)->nullable();
            $table->string('vehicle', 190)->nullable();
            $table->text('description');
            $table->string('image')->nullable();
            $table->enum('status', ['pending', 'in_review', 'found', 'unavailable', 'closed'])->default('pending');
            $table->text('admin_response')->nullable();
            $table->foreignId('responded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('responded_at')->nullable();
            $table->timestamps();
            $table->index('status');
        });

        Schema::create('user_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title', 190);
            $table->text('message');
            $table->enum('type', ['order', 'payment', 'delivery', 'promotion', 'system', 'stock', 'request'])->default('system');
            $table->enum('status', ['unread', 'read'])->default('unread');
            $table->json('data')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->index(['user_id', 'status']);
        });
    }

    public function down(): void
    {
        foreach (['user_notifications', 'spare_parts_requests', 'review_votes', 'reviews', 'cart_items', 'carts',
                  'shipping_addresses'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
