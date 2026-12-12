<?php

namespace App\Traits;

use App\Support\ApiResponse as ApiResponseBuilder;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\JsonResponse;

trait ApiResponse
{
    /**
     * Send a standardized success JSON response.
     */
    protected function successResponse(
        mixed $data = null,
        string $message = 'Success',
        int $status = 200,
        array $meta = [],
    ): JsonResponse {
        return ApiResponseBuilder::success($data, $message, $status, $meta);
    }

    /**
     * Send a standardized 201 Created JSON response.
     */
    protected function createdResponse(
        mixed $data = null,
        string $message = 'Resource created successfully',
    ): JsonResponse {
        return ApiResponseBuilder::created($data, $message);
    }

    /**
     * Send a standardized error JSON response.
     */
    protected function errorResponse(
        string $message = 'An error occurred',
        int $status = 400,
        mixed $errors = null,
    ): JsonResponse {
        return ApiResponseBuilder::error($message, $status, $errors);
    }

    /**
     * Send a standardized paginated JSON response.
     */
    protected function paginatedResponse(
        LengthAwarePaginator $paginator,
        string $message = 'Success',
    ): JsonResponse {
        return ApiResponseBuilder::paginated($paginator, $message);
    }
}
