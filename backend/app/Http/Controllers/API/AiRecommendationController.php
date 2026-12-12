<?php

namespace App\Http\Controllers\API;

use App\Http\Resources\AiRecommendationResource;
use App\Models\AiRecommendation;
use App\Services\AiRecommendationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AiRecommendationController extends BaseApiController
{
    public function __construct(
        private readonly AiRecommendationService $recommendationService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        return $this->successResponse(
            data: AiRecommendationResource::collection($this->recommendationService->listForUser($user)),
            message: 'Study recommendations retrieved successfully.',
            meta: ['snapshot' => $this->recommendationService->buildContextSnapshot($user)],
        );
    }

    public function generate(Request $request): JsonResponse
    {
        $recommendation = $this->recommendationService->generateForUser($request->user());

        return $this->createdResponse(
            data: new AiRecommendationResource($recommendation),
            message: 'Smart study recommendations generated successfully.',
        );
    }

    public function destroy(AiRecommendation $recommendation): JsonResponse
    {
        Gate::authorize('delete', $recommendation);

        $this->recommendationService->delete($recommendation);

        return $this->successResponse(
            data: null,
            message: 'Recommendation deleted successfully.',
        );
    }
}
