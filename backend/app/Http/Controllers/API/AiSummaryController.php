<?php

namespace App\Http\Controllers\API;

use App\Http\Requests\API\Ai\SummarizeNotesRequest;
use App\Http\Resources\AiNoteSummaryResource;
use App\Models\AiNoteSummary;
use App\Services\AiSummaryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AiSummaryController extends BaseApiController
{
    public function __construct(
        private readonly AiSummaryService $summaryService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $summaries = $this->summaryService->listForUser($request->user());

        return $this->successResponse(
            data: AiNoteSummaryResource::collection($summaries),
            message: 'Note summaries retrieved successfully.',
        );
    }

    public function summarize(SummarizeNotesRequest $request): JsonResponse
    {
        $summary = $this->summaryService->summarize(
            $request->user(),
            $request->validated(),
        );

        return $this->createdResponse(
            data: new AiNoteSummaryResource($summary),
            message: 'Notes summarized successfully.',
        );
    }

    public function show(AiNoteSummary $summary): JsonResponse
    {
        Gate::authorize('view', $summary);

        $summary->load('subject:id,subject_name,subject_code,color');

        return $this->successResponse(
            data: new AiNoteSummaryResource($summary),
            message: 'Summary retrieved successfully.',
        );
    }

    public function destroy(AiNoteSummary $summary): JsonResponse
    {
        Gate::authorize('delete', $summary);

        $this->summaryService->delete($summary);

        return $this->successResponse(
            data: null,
            message: 'Note summary deleted successfully.',
        );
    }
}
