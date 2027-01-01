<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['key', 'value'])]
class Setting extends Model
{
    // The admin turns this on and off on the System page.
    public static function maintenanceIsOn(): bool
    {
        return self::where('key', 'maintenance')->value('value') === '1';
    }
}
