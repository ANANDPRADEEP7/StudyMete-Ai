<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Throwable;

class SystemHealthService
{
    /**
     * Gather basic project metadata for the welcome endpoint.
     *
     * @return array<string, mixed>
     */
    public function welcome(): array
    {
        return [
            'project' => 'StudyMate AI',
            'backend' => 'Laravel '.app()->version(),
            'environment' => config('app.env'),
        ];
    }

    /**
     * Check application and database connectivity status.
     *
     * @return array<string, mixed>
     */
    public function check(): array
    {
        $databaseOk = false;
        $databaseError = null;
        $driver = config('database.default');

        try {
            DB::connection()->getPdo();
            DB::select('SELECT 1');
            $databaseOk = true;
        } catch (Throwable $e) {
            $databaseError = config('app.debug') ? $e->getMessage() : 'Database connection failed.';
        }

        return [
            'status' => $databaseOk ? 'ok' : 'degraded',
            'app' => [
                'name' => config('app.name'),
                'environment' => config('app.env'),
                'laravel_version' => app()->version(),
                'php_version' => PHP_VERSION,
            ],
            'database' => array_filter([
                'connected' => $databaseOk,
                'driver' => $driver,
                'error' => $databaseError,
            ], fn (mixed $value): bool => $value !== null),
            'timestamp' => now()->toIso8601String(),
        ];
    }
}
