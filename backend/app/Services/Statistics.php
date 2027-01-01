<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

// The counting behind the admin Statistics page.
class Statistics
{
    public const TIMEZONE = 'Africa/Addis_Ababa';

    // Orders that really were sold: paid online, marked as sold, or received by the buyer.
    // Each row has the order id, total, commission and the date it was sold.
    public function sales(CarbonInterface $from, CarbonInterface $to): Collection
    {
        // An in-person order the buyer confirmed before the seller marked it sold
        // has no sale date, so the day it was confirmed is used.
        $soldOn = DB::raw('COALESCE(payments.paid_at, orders.sold_at, orders.updated_at)');

        // The database stores UTC.
        return Order::query()
            ->leftJoin('payments', 'payments.id', '=', 'orders.payment_id')
            ->whereIn('orders.status', [OrderStatus::Confirmed, OrderStatus::Completed])
            ->where($soldOn, '>=', $from->copy()->utc()->toDateTimeString())
            ->where($soldOn, '<=', $to->copy()->utc()->toDateTimeString())
            ->toBase()
            ->get([
                'orders.id',
                'orders.total',
                DB::raw('COALESCE(payments.commission, 0) as commission'),
                DB::raw('COALESCE(payments.paid_at, orders.sold_at, orders.updated_at) as sold_on'),
            ]);
    }

    // When each row of a table was created, for counting new customers and new listings.
    public function createdDates(Builder $query, CarbonInterface $from, CarbonInterface $to): Collection
    {
        return $query
            ->whereBetween('created_at', [$from->copy()->utc(), $to->copy()->utc()])
            ->toBase()
            ->pluck('created_at');
    }

    // One row for every day or month, also the empty ones, so the charts have no gaps.
    public function series(
        CarbonInterface $from,
        CarbonInterface $to,
        bool $byMonth,
        Collection $sales,
        Collection $customers,
        Collection $listings,
    ): array {
        $format = $byMonth ? 'Y-m-01' : 'Y-m-d';
        $key = fn (string $date) => Carbon::parse($date, 'UTC')->setTimezone(self::TIMEZONE)->format($format);

        $sales = $sales->groupBy(fn ($sale) => $key($sale->sold_on));
        $customers = $customers->countBy($key);
        $listings = $listings->countBy($key);

        $rows = [];

        for ($day = $from->copy(); $day <= $to; $byMonth ? $day->addMonth() : $day->addDay()) {
            $date = $day->format($format);
            $sold = $sales->get($date, collect());

            $rows[] = [
                'date' => $date,
                'sales_amount' => $sold->sum('total'),
                'sales' => $sold->count(),
                'commission' => $sold->sum('commission'),
                'customers' => $customers->get($date, 0),
                'listings' => $listings->get($date, 0),
            ];
        }

        return $rows;
    }

    // The main categories that sold the most, by amount. "Phones" counts for "Electronics".
    public function topCategories(Collection $sales, int $limit = 6): array
    {
        $items = collect();

        // In groups, because a database limits how many ids one query can have.
        foreach ($sales->pluck('id')->chunk(500) as $orderIds) {
            $items = $items->concat(
                OrderItem::with('listing.category.parent')->whereIn('order_id', $orderIds)->get()
            );
        }

        return $items
            ->groupBy(fn ($item) => ($item->listing->category->parent ?? $item->listing->category)->id)
            ->map(function ($group) {
                $category = $group->first()->listing->category;

                return [
                    'name' => ($category->parent ?? $category)->name,
                    'amount' => $group->sum(fn ($item) => $item->price * $item->quantity),
                    'items' => $group->sum('quantity'),
                ];
            })
            ->sortByDesc('amount')
            ->take($limit)
            ->values()
            ->all();
    }
}
