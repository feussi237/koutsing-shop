<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** The shop no longer shows or stores any VAT: prices are final. */
    public function up(): void
    {
        if (Schema::hasColumn('orders', 'vat_amount')) {
            Schema::table('orders', fn (Blueprint $t) => $t->dropColumn('vat_amount'));
        }
        DB::table('settings')->where('key', 'vat_rate')->delete();
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $t) => $t->decimal('vat_amount', 12, 2)->default(0)->after('shipping_fee'));
    }
};
