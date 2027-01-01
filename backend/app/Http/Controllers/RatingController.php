<?php

namespace App\Http\Controllers;

use App\Enums\ActivityAction;
use App\Enums\OrderStatus;
use App\Http\Requests\Ratings\ReplyToRatingRequest;
use App\Http\Requests\Ratings\SaveRatingRequest;
use App\Http\Resources\OrderResource;
use App\Models\ActivityLog;
use App\Models\Order;
use App\Models\Rating;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class RatingController extends Controller
{
    // The buyer rates the seller of a completed order, or changes the rating
    // in the first days. Each order has one rating.
    public function save(SaveRatingRequest $request, Order $order): OrderResource
    {
        Gate::authorize('rate', $order);

        DB::transaction(function () use ($request, $order) {
            // Locked, so two quick clicks cannot make two ratings.
            $order = Order::lockForUpdate()->findOrFail($order->id);

            if ($order->status !== OrderStatus::Completed) {
                abort(409, __('You can rate the seller after you confirm that you received the order.'));
            }

            $rating = $order->rating ?? new Rating;

            if ($rating->exists && ! $rating->canBeEdited()) {
                abort(409, __('This rating can no longer be changed.'));
            }

            $isNew = ! $rating->exists;

            $rating->fill($request->validated());
            $rating->order()->associate($order);
            $rating->buyer()->associate($order->buyer);
            $rating->seller()->associate($order->seller);
            $rating->save();

            ActivityLog::record(
                $isNew ? ActivityAction::RatingCreated : ActivityAction::RatingUpdated,
                "{$order->buyer->name} ".($isNew ? 'rated' : 'changed the rating of')." {$order->seller->name}: {$rating->stars} of 5",
                $rating,
                ['order_number' => $order->order_number],
            );
        });

        return new OrderResource($order->fresh(OrderResource::RELATIONS));
    }

    // The seller's public answer. It can be sent once and not changed.
    public function reply(ReplyToRatingRequest $request, Rating $rating): OrderResource
    {
        Gate::authorize('reply', $rating);

        DB::transaction(function () use ($request, $rating) {
            $rating = Rating::lockForUpdate()->findOrFail($rating->id);

            if ($rating->reply !== null) {
                abort(409, __('You already replied to this rating.'));
            }

            $rating->reply = $request->validated('reply');
            $rating->replied_at = now();
            $rating->save();

            ActivityLog::record(
                ActivityAction::RatingReplied,
                "{$rating->seller->name} replied to a rating from {$rating->buyer->name}",
                $rating,
            );
        });

        return new OrderResource($rating->order->fresh(OrderResource::RELATIONS));
    }
}
