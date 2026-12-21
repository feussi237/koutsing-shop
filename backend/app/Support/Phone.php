<?php

namespace App\Support;

/**
 * Phone numbers are stored as "+<country code><national number>". Accepted countries: Cameroon (default),
 * Gabon, Nigeria, Senegal, Congo, Central African Republic and Chad.
 */
class Phone
{
    public const CODES = ['237', '241', '234', '221', '242', '236', '235'];

    public const DEFAULT_CODE = '237';

    /** Validation regex for a normalized number. */
    public const REGEX = '/^\+(237|241|234|221|242|236|235)[0-9]{6,12}$/';

    /** Removes separators; "00xxx" becomes "+xxx"; a number without prefix is assumed to be Cameroonian. */
    public static function normalize(mixed $value): mixed
    {
        if (! is_string($value) || trim($value) === '') {
            return $value;
        }
        $v = preg_replace('/[\s.\-()]/', '', trim($value));
        if (str_starts_with($v, '00')) {
            $v = '+'.substr($v, 2);
        } elseif (! str_starts_with($v, '+')) {
            $v = '+'.self::DEFAULT_CODE.ltrim($v, '0');
        }

        return $v;
    }
}
