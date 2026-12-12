<?php

namespace App\Http\Controllers\API;

use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends BaseApiController
{
    public function __construct(
        private readonly DashboardService $dashboardService,
    ) {}

    /**
     * Return real-time student dashboard statistics, charts, and schedule data.
     */
    public function index(Request $request): JsonResponse
    {
        $data = $this->dashboardService->getDashboardData($request->user());

        return $this->successResponse(
            data: $data,
            message: 'Dashboard data retrieved successfully.',
        );
    }
}
