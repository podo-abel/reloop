<?php

namespace App\Http\Controllers;

use App\Http\Requests\Account\UpdatePhotoRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\Request;

// The signed-in person's own profile photo.
class ProfilePhotoController extends Controller
{
    public function update(UpdatePhotoRequest $request): UserResource
    {
        $user = $request->user();
        $user->changePhoto($request->file('photo'));

        return new UserResource($user);
    }

    public function destroy(Request $request): UserResource
    {
        $user = $request->user();
        $user->changePhoto(null);

        return new UserResource($user);
    }
}
