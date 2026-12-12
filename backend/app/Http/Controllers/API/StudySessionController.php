<?php

namespace App\Http\Controllers\API;

use App\Http\Requests\API\Timetable\StoreStudySessionRequest;
use App\Http\Requests\API\Timetable\UpdateStudySessionRequest;
use App\Http\Resources\StudySessionResource;
use App\Models\StudySession;
use App\Services\StudySessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class StudySessionController extends BaseApiController
{
    public function __construct(
        private readonly StudySessionService $sessionService,
    ) {}

    /**
     * List study sessions for the authenticated student (week/date/subject filtered).
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['week_start', 'start_date', 'end_date', 'study_date', 'subject_id']);

        $sessions = $this->sessionService->listForUser($request->user(), $filters);

        return $this->successResponse(
            data: StudySessionResource::collection($sessions),
            message: 'Study sessions retrieved successfully.',
        );
    }

    /**
     * List today's scheduled study sessions for the authenticated student.
     */
    public function today(Request $request): JsonResponse
    {
        $sessions = $this->sessionService->todayForUser($request->user());

        return $this->successResponse(
            data: StudySessionResource::collection($sessions),
            message: "Today's study sessions retrieved successfully.",
        );
    }

    /**
     * Store a newly created study session.
     */
    public function store(StoreStudySessionRequest $request): JsonResponse
    {
        $session = $this->sessionService->createForUser(
            $request->user(),
            $request->validated(),
        );

        return $this->createdResponse(
            data: new StudySessionResource($session),
            message: 'Study session scheduled successfully.',
        );
    }

    /**
     * Display the specified study session.
     */
    public function show(StudySession $studySession): JsonResponse
    {
        Gate::authorize('view', $studySession);

        $studySession->load('subject:id,subject_name,subject_code,color');

        return $this->successResponse(
            data: new StudySessionResource($studySession),
            message: 'Study session retrieved successfully.',
        );
    }

    /**
     * Update the specified study session.
     */
    public function update(UpdateStudySessionRequest $request, StudySession $studySession): JsonResponse
    {
        $updated = $this->sessionService->update($studySession, $request->validated());

        return $this->successResponse(
            data: new StudySessionResource($updated),
            message: 'Study session updated successfully.',
        );
    }

    /**
     * Remove the specified study session.
     */
    public function destroy(StudySession $studySession): JsonResponse
    {
        Gate::authorize('delete', $studySession);

        $this->sessionService->delete($studySession);

        return $this->successResponse(
            data: null,
            message: 'Study session deleted successfully.',
        );
    }
}
