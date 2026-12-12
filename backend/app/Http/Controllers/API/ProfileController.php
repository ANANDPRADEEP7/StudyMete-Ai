<?php

namespace App\Http\Controllers\API;

use App\Http\Requests\API\Profile\UpdatePasswordRequest;
use App\Http\Requests\API\Profile\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Services\ProfileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends BaseApiController
{
    public function __construct(
        private readonly ProfileService $profileService,
    ) {}

    /**
     * Return the authenticated student's own profile.
     */
    public function show(Request $request): JsonResponse
    {
        return $this->successResponse(
            data: new UserResource($request->user()),
            message: 'Profile retrieved.',
        );
    }

    /**
     * Update the authenticated student's own profile.
     */
    public function update(UpdateProfileRequest $request): JsonResponse
    {
        $user = $this->profileService->updateProfile(
            $request->user(),
            $request->validated(),
        );

        return $this->successResponse(
            data: new UserResource($user),
            message: 'Profile updated successfully.',
        );
    }

    /**
     * Update the authenticated student's own password.
     */
    public function updatePassword(UpdatePasswordRequest $request): JsonResponse
    {
        $this->profileService->updatePassword(
            $request->user(),
            $request->validated('password'),
        );

        return $this->successResponse(
            data: null,
            message: 'Password updated successfully.',
        );
    }
}
