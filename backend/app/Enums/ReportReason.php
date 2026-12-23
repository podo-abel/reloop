<?php

namespace App\Enums;

// Why a customer reported a listing. The React app shows these as choices.
enum ReportReason: string
{
    case Scam = 'scam';
    case FakeOrStolen = 'fake_or_stolen';
    case WrongCategory = 'wrong_category';
    case Offensive = 'offensive';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Scam => 'Scam',
            self::FakeOrStolen => 'Fake or stolen item',
            self::WrongCategory => 'Wrong category',
            self::Offensive => 'Offensive',
            self::Other => 'Other',
        };
    }
}
