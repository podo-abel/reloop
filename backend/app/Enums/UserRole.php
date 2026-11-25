<?php

namespace App\Enums;

enum UserRole: string
{
    // A customer can also sell. There is no separate seller account.
    case Customer = 'customer';
    case Worker = 'worker';
    case Admin = 'admin';

    public function isStaff(): bool
    {
        return $this !== self::Customer;
    }
}
