<?php

namespace App\Http\Controllers\API;

use App\Http\Requests\API\Ai\GenerateStudyPlanRequest;
use App\Http\Requests\API\Ai\StoreStudyPlanRequest;
use App\Http\Resources\StudyPlanResource;
use App\Models\StudyPlan;
use App\Services\AiStudyPlanService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AiStudyPlanController extends BaseApiController
{
    public function __construct(
        private readonly AiStudyPlanService $aiStudyPlanService,
    ) {}

    /**
     * List saved study plans for the authenticated student.
     */
    public function index(Request $request): JsonResponse
    {
        $plans = $this->aiStudyPlanService->listForUser($request->user());

        return $this->successResponse(
            data: StudyPlanResource::collection($plans),
            message: 'Study plans retrieved successfully.',
        );
    }

    /**
     * Generate a personalized AI study plan without persisting until saved.
     */
    public function generate(GenerateStudyPlanRequest $request): JsonResponse
    {
        $generated = $this->aiStudyPlanService->generatePlan($request->validated());

        return $this->successResponse(
            data: $generated,
            message: 'AI study plan generated successfully.',
        );
    }

    /**
     * Save a validated study plan into MySQL.
     */
    public function store(StoreStudyPlanRequest $request): JsonResponse
    {
        $plan = $this->aiStudyPlanService->savePlan(
            $request->user(),
            $request->validated(),
        );

        return $this->createdResponse(
            data: new StudyPlanResource($plan),
            message: 'Study plan saved successfully.',
        );
    }

    /**
     * Show a specific saved study plan.
     */
    public function show(StudyPlan $studyPlan): JsonResponse
    {
        Gate::authorize('view', $studyPlan);

        $studyPlan->load('subject:id,subject_name,subject_code,color');

        return $this->successResponse(
            data: new StudyPlanResource($studyPlan),
            message: 'Study plan retrieved successfully.',
        );
    }

    /**
     * Delete a saved study plan.
     */
    public function destroy(StudyPlan $studyPlan): JsonResponse
    {
        Gate::authorize('delete', $studyPlan);

        $this->aiStudyPlanService->delete($studyPlan);

        return $this->successResponse(
            data: null,
            message: 'Study plan deleted successfully.',
        );
    }
}
