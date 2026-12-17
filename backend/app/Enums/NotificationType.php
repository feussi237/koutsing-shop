<?php

namespace App\Enums;

enum NotificationType: string
{
    case Order = 'order';
    case Payment = 'payment';
    case Delivery = 'delivery';
    case Promotion = 'promotion';
    case System = 'system';
    case Stock = 'stock';
    case Request = 'request';
}
