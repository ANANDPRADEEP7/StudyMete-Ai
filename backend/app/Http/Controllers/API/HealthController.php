<?php

namespace App\Http\Controllers\API;

use App\Services\SystemHealthService;
use Illuminate\Http\JsonResponse;

class HealthController extends BaseApiController
{
    public function __construct(
        private readonly SystemHealthService $healthService,
    ) {}

    /**
     * Return a welcome response for API smoke checks.
     */
    public function hello(): JsonResponse
    {
        return $this->successResponse(
            data: $this->healthService->welcome(),
            message: 'Welcome to StudyMate AI!',
        );
    }

    /**
     * Return application and database health status.
     */
    public function health(): JsonResponse
    {
        $health = $this->healthService->check();

        if ($health['status'] !== 'ok') {
            return $this->errorResponse(
                message: 'Service is degraded.',
                status: 503,
                errors: $health,
            );
        }

        return $this->successResponse(
            data: $health,
            message: 'API is healthy.',
        );
    }
}
