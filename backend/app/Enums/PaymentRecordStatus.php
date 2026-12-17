<?php

namespace App\Enums;

/** Status of a single payment attempt (payments.status). */
enum PaymentRecordStatus: string
{
    case Pending = 'pending';
    case Success = 'success';
    case Failed = 'failed';
    case Refunded = 'refunded';
}
