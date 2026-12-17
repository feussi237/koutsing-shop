<?php

namespace App\Enums;

/** Status of the order's payment (orders.payment_status). */
enum PaymentStatus: string
{
    case Unpaid = 'unpaid';
    case Paid = 'paid';
    case Failed = 'failed';
    case Refunded = 'refunded';
}
