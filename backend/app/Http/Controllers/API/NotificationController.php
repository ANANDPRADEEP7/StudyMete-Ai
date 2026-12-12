<?php

namespace App\Http\Controllers\API;

use App\Http\Resources\StudyNotificationResource;
use App\Models\StudyNotification;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class NotificationController extends BaseApiController
{
    public function __construct(
        private readonly NotificationService $notificationService,
    ) {}

    /**
     * List the authenticated student's notifications and unread count.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->notificationService->generateForUser($user);

        $filters = $request->only(['unread_only', 'type']);
        $notifications = $this->notificationService->listForUser($user, $filters);
        $unreadCount = $this->notificationService->unreadCount($user);

        return $this->successResponse(
            data: StudyNotificationResource::collection($notifications),
            message: 'Notifications retrieved successfully.',
            meta: ['unread_count' => $unreadCount],
        );
    }

    /**
     * Return the unread notification count for the authenticated student.
     */
    public function unreadCount(Request $request): JsonResponse
    {
        $user = $request->user();
        $this->notificationService->generateForUser($user);

        return $this->successResponse(
            data: ['unread_count' => $this->notificationService->unreadCount($user)],
            message: 'Unread notification count retrieved.',
        );
    }

    /**
     * Trigger reminder generation for the authenticated student on demand.
     */
    public function sync(Request $request): JsonResponse
    {
        $user = $request->user();
        $created = $this->notificationService->generateForUser($user);

        return $this->successResponse(
            data: [
                'created' => $created,
                'unread_count' => $this->notificationService->unreadCount($user),
            ],
            message: 'Notifications synchronized.',
        );
    }

    /**
     * Mark a single notification as read.
     */
    public function markAsRead(StudyNotification $notification): JsonResponse
    {
        Gate::authorize('update', $notification);

        $updated = $this->notificationService->markAsRead($notification);

        return $this->successResponse(
            data: new StudyNotificationResource($updated),
            message: 'Notification marked as read.',
        );
    }

    /**
     * Mark all unread notifications for the authenticated student as read.
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        $updatedCount = $this->notificationService->markAllAsRead($request->user());

        return $this->successResponse(
            data: ['updated_count' => $updatedCount],
            message: 'All notifications marked as read.',
        );
    }

    /**
     * Delete a notification belonging to the authenticated student.
     */
    public function destroy(StudyNotification $notification): JsonResponse
    {
        Gate::authorize('delete', $notification);

        $this->notificationService->delete($notification);

        return $this->successResponse(
            data: null,
            message: 'Notification deleted successfully.',
        );
    }
}
