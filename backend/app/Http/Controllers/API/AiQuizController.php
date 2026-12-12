<?php

namespace App\Http\Controllers\API;

use App\Http\Requests\API\Ai\GenerateQuizRequest;
use App\Http\Requests\API\Ai\SubmitQuizRequest;
use App\Http\Resources\AiQuizResource;
use App\Models\AiQuiz;
use App\Services\AiQuizService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AiQuizController extends BaseApiController
{
    public function __construct(
        private readonly AiQuizService $quizService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $quizzes = $this->quizService->listForUser($request->user());

        return $this->successResponse(
            data: AiQuizResource::collection($quizzes),
            message: 'AI quizzes retrieved successfully.',
        );
    }

    public function generate(GenerateQuizRequest $request): JsonResponse
    {
        $quiz = $this->quizService->generateQuiz(
            $request->user(),
            $request->validated(),
        );

        return $this->createdResponse(
            data: new AiQuizResource($quiz),
            message: 'AI quiz generated successfully.',
        );
    }

    public function show(AiQuiz $quiz): JsonResponse
    {
        Gate::authorize('view', $quiz);

        $quiz->load('subject:id,subject_name,subject_code,color');

        return $this->successResponse(
            data: new AiQuizResource($quiz),
            message: 'Quiz retrieved successfully.',
        );
    }

    public function submit(SubmitQuizRequest $request, AiQuiz $quiz): JsonResponse
    {
        $graded = $this->quizService->submitQuiz(
            $quiz,
            $request->validated('answers'),
        );

        return $this->successResponse(
            data: new AiQuizResource($graded),
            message: 'Quiz submitted and graded successfully.',
        );
    }

    public function destroy(AiQuiz $quiz): JsonResponse
    {
        Gate::authorize('delete', $quiz);

        $this->quizService->delete($quiz);

        return $this->successResponse(
            data: null,
            message: 'Quiz deleted successfully.',
        );
    }
}
