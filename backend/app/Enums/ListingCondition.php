<?php

namespace App\Enums;

enum ListingCondition: string
{
    case New = 'new';
    case LikeNew = 'like_new';
    case Excellent = 'excellent';
    case Good = 'good';
    case Fair = 'fair';
    case ForParts = 'for_parts';

    public function label(): string
    {
        return match ($this) {
            self::New => __('New'),
            self::LikeNew => __('Like new'),
            self::Excellent => __('Excellent'),
            self::Good => __('Good'),
            self::Fair => __('Fair'),
            self::ForParts => __('For parts'),
        };
    }
}
