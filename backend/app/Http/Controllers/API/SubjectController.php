<?php

namespace App\Http\Controllers\API;

use App\Http\Requests\API\Subject\StoreSubjectRequest;
use App\Http\Requests\API\Subject\UpdateSubjectRequest;
use App\Http\Resources\SubjectResource;
use App\Models\Subject;
use App\Services\SubjectService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class SubjectController extends BaseApiController
{
    public function __construct(
        private readonly SubjectService $subjectService,
    ) {}

    /**
     * Display a listing of the authenticated student's subjects.
     */
    public function index(Request $request): JsonResponse
    {
        $subjects = $this->subjectService->listForUser(
            $request->user(),
            $request->query('search'),
        );

        return $this->successResponse(
            data: SubjectResource::collection($subjects),
            message: 'Subjects retrieved successfully.',
        );
    }

    /**
     * Store a newly created subject.
     */
    public function store(StoreSubjectRequest $request): JsonResponse
    {
        $subject = $this->subjectService->createForUser(
            $request->user(),
            $request->validated(),
        );

        return $this->createdResponse(
            data: new SubjectResource($subject),
            message: 'Subject created successfully.',
        );
    }

    /**
     * Display the specified subject with its tasks.
     */
    public function show(Subject $subject): JsonResponse
    {
        Gate::authorize('view', $subject);

        $subject = $this->subjectService->getWithTasks($subject);

        return $this->successResponse(
            data: new SubjectResource($subject),
            message: 'Subject retrieved successfully.',
        );
    }

    /**
     * Update the specified subject.
     */
    public function update(UpdateSubjectRequest $request, Subject $subject): JsonResponse
    {
        $updated = $this->subjectService->update($subject, $request->validated());

        return $this->successResponse(
            data: new SubjectResource($updated),
            message: 'Subject updated successfully.',
        );
    }

    /**
     * Remove the specified subject.
     */
    public function destroy(Subject $subject): JsonResponse
    {
        Gate::authorize('delete', $subject);

        $this->subjectService->delete($subject);

        return $this->successResponse(
            data: null,
            message: 'Subject deleted successfully.',
        );
    }
}
