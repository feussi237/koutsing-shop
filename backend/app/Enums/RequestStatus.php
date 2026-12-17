<?php

namespace App\Enums;

enum RequestStatus: string
{
    case Pending = 'pending';
    case InReview = 'in_review';
    case Found = 'found';
    case Unavailable = 'unavailable';
    case Closed = 'closed';
}
