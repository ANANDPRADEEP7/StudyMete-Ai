<?php

namespace App\Http\Controllers\API;

use App\Http\Requests\API\Task\StoreStudyTaskRequest;
use App\Http\Requests\API\Task\UpdateStudyTaskRequest;
use App\Http\Requests\API\Task\UpdateStudyTaskStatusRequest;
use App\Http\Resources\StudyTaskResource;
use App\Models\StudyTask;
use App\Services\StudyTaskService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class StudyTaskController extends BaseApiController
{
    public function __construct(
        private readonly StudyTaskService $taskService,
    ) {}

    /**
     * Display a filtered listing of the authenticated student's tasks and summary counts.
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $request->only(['search', 'subject_id', 'status', 'priority', 'due']);

        $tasks = $this->taskService->listForUser($request->user(), $filters);
        $summary = $this->taskService->summaryForUser($request->user());

        return $this->successResponse(
            data: StudyTaskResource::collection($tasks),
            message: 'Tasks retrieved successfully.',
            meta: ['summary' => $summary],
        );
    }

    /**
     * Store a newly created study task.
     */
    public function store(StoreStudyTaskRequest $request): JsonResponse
    {
        $task = $this->taskService->createForUser(
            $request->user(),
            $request->validated(),
        );

        return $this->createdResponse(
            data: new StudyTaskResource($task),
            message: 'Task created successfully.',
        );
    }

    /**
     * Display the specified study task.
     */
    public function show(StudyTask $task): JsonResponse
    {
        Gate::authorize('view', $task);

        $task->load('subject:id,subject_name,subject_code,color');

        return $this->successResponse(
            data: new StudyTaskResource($task),
            message: 'Task retrieved successfully.',
        );
    }

    /**
     * Update the specified study task.
     */
    public function update(UpdateStudyTaskRequest $request, StudyTask $task): JsonResponse
    {
        $updated = $this->taskService->update($task, $request->validated());

        return $this->successResponse(
            data: new StudyTaskResource($updated),
            message: 'Task updated successfully.',
        );
    }

    /**
     * Update only the status of the specified study task.
     */
    public function updateStatus(UpdateStudyTaskStatusRequest $request, StudyTask $task): JsonResponse
    {
        $updated = $this->taskService->updateStatus(
            $task,
            $request->validated('status'),
        );

        return $this->successResponse(
            data: new StudyTaskResource($updated),
            message: 'Task status updated successfully.',
        );
    }

    /**
     * Remove the specified study task.
     */
    public function destroy(StudyTask $task): JsonResponse
    {
        Gate::authorize('delete', $task);

        $this->taskService->delete($task);

        return $this->successResponse(
            data: null,
            message: 'Task deleted successfully.',
        );
    }
}
