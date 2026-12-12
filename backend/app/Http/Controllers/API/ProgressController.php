<?php

namespace App\Http\Controllers\API;

use App\Services\ProgressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProgressController extends BaseApiController
{
    public function __construct(
        private readonly ProgressService $progressService,
    ) {}

    /**
     * Return detailed academic progress statistics for the authenticated student.
     */
    public function index(Request $request): JsonResponse
    {
        $subjectId = $request->filled('subject_id')
            ? (int) $request->query('subject_id')
            : null;

        $data = $this->progressService->getProgressData($request->user(), $subjectId);

        return $this->successResponse(
            data: $data,
            message: 'Progress statistics retrieved successfully.',
        );
    }
}
