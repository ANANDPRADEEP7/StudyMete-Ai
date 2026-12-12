<?php

use App\Http\Controllers\API\AiAssistantController;
use App\Http\Controllers\API\AiQuizController;
use App\Http\Controllers\API\AiRecommendationController;
use App\Http\Controllers\API\AiStudyPlanController;
use App\Http\Controllers\API\AiSummaryController;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\DashboardController;
use App\Http\Controllers\API\HealthController;
use App\Http\Controllers\API\NotificationController;
use App\Http\Controllers\API\ProfileController;
use App\Http\Controllers\API\ProgressController;
use App\Http\Controllers\API\StudySessionController;
use App\Http\Controllers\API\StudyTaskController;
use App\Http\Controllers\API\SubjectController;
use Illuminate\Support\Facades\Route;

Route::get('/hello', [HealthController::class, 'hello']);
Route::get('/health', [HealthController::class, 'health']);

Route::prefix('v1')->group(function (): void {
    Route::get('/health', [HealthController::class, 'health']);

    // Public authentication routes
    Route::prefix('auth')->middleware('throttle:auth')->group(function (): void {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    });

    // Protected routes (Sanctum token required)
    Route::middleware('auth:sanctum')->group(function (): void {
        Route::prefix('auth')->group(function (): void {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
        });

        Route::get('/user', [AuthController::class, 'me']);

        Route::prefix('profile')->group(function (): void {
            Route::get('/', [ProfileController::class, 'show']);
            Route::match(['put', 'patch'], '/', [ProfileController::class, 'update']);
            Route::put('/password', [ProfileController::class, 'updatePassword']);
        });

        Route::apiResource('subjects', SubjectController::class);
        Route::apiResource('tasks', StudyTaskController::class);
        Route::patch('tasks/{task}/status', [StudyTaskController::class, 'updateStatus']);

        Route::get('study-sessions/today', [StudySessionController::class, 'today']);
        Route::apiResource('study-sessions', StudySessionController::class);

        Route::get('dashboard', [DashboardController::class, 'index']);
        Route::get('progress', [ProgressController::class, 'index']);

        Route::post('study-plans/generate', [AiStudyPlanController::class, 'generate'])
            ->middleware('throttle:ai');
        Route::apiResource('study-plans', AiStudyPlanController::class)
            ->only(['index', 'store', 'show', 'destroy']);

        Route::prefix('ai')->group(function (): void {
            // 1. AI Study Assistant Chatbot
            Route::get('/assistant/conversations', [AiAssistantController::class, 'index']);
            Route::get('/assistant/conversations/{conversation}', [AiAssistantController::class, 'show']);
            Route::post('/assistant/chat', [AiAssistantController::class, 'sendMessage'])
                ->middleware('throttle:ai');
            Route::delete('/assistant/conversations/{conversation}', [AiAssistantController::class, 'destroy']);

            // 2. Smart Study Recommendations
            Route::get('/recommendations', [AiRecommendationController::class, 'index']);
            Route::post('/recommendations/generate', [AiRecommendationController::class, 'generate'])
                ->middleware('throttle:ai');
            Route::delete('/recommendations/{recommendation}', [AiRecommendationController::class, 'destroy']);

            // 3. AI Quiz Generator
            Route::get('/quizzes', [AiQuizController::class, 'index']);
            Route::post('/quizzes/generate', [AiQuizController::class, 'generate'])
                ->middleware('throttle:ai');
            Route::get('/quizzes/{quiz}', [AiQuizController::class, 'show']);
            Route::post('/quizzes/{quiz}/submit', [AiQuizController::class, 'submit']);
            Route::delete('/quizzes/{quiz}', [AiQuizController::class, 'destroy']);

            // 4. AI Notes Summarizer
            Route::get('/summaries', [AiSummaryController::class, 'index']);
            Route::post('/summaries/generate', [AiSummaryController::class, 'summarize'])
                ->middleware('throttle:ai');
            Route::get('/summaries/{summary}', [AiSummaryController::class, 'show']);
            Route::delete('/summaries/{summary}', [AiSummaryController::class, 'destroy']);
        });

        Route::prefix('notifications')->group(function (): void {
            Route::get('/', [NotificationController::class, 'index']);
            Route::get('/unread-count', [NotificationController::class, 'unreadCount']);
            Route::post('/sync', [NotificationController::class, 'sync']);
            Route::patch('/read-all', [NotificationController::class, 'markAllAsRead']);
            Route::patch('/{notification}/read', [NotificationController::class, 'markAsRead']);
            Route::delete('/{notification}', [NotificationController::class, 'destroy']);
        });
    });
});
