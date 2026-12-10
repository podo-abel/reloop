<?php

namespace App\Enums;

enum PaymentStatus: string
{
    // Sent to Chapa, waiting for the buyer to pay.
    case Pending = 'pending';
    case Paid = 'paid';

    // Chapa said it failed, or the buyer did not pay in time.
    case Failed = 'failed';
}
