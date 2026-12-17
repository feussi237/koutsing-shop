<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->string('key', 80)->primary();
            $table->text('value')->nullable();
            $table->boolean('is_public')->default(false);   // exposed to the storefront without login
            $table->timestamps();
        });

        Schema::create('languages', function (Blueprint $table) {
            $table->string('code', 5)->primary();            // fr, en
            $table->string('name', 60);
            $table->boolean('is_active')->default(true);
            $table->boolean('is_default')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('languages');
        Schema::dropIfExists('settings');
    }
};
