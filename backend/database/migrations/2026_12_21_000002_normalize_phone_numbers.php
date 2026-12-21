<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Existing local numbers ("699123456") get the default Cameroon prefix so every stored phone is "+<code><number>". */
    public function up(): void
    {
        foreach (['users', 'shipping_addresses'] as $table) {
            DB::table($table)->whereNotNull('phone')->where('phone', 'not like', '+%')->orderBy('id')->each(function ($row) use ($table) {
                $digits = ltrim(preg_replace('/\D/', '', $row->phone), '0');
                if ($digits !== '') {
                    DB::table($table)->where('id', $row->id)->update(['phone' => '+237'.$digits]);
                }
            });
        }
        DB::table('settings')->where('key', 'contact_phone')->where('value', '01 84 80 20 20')->update(['value' => '+237600000000']);
    }

    public function down(): void
    {
    }
};
