<?php

namespace App\Services;

use App\Exceptions\AiIntegrationException;
use App\Models\AiRecommendation;
use App\Models\StudySession;
use App\Models\StudyTask;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class AiRecommendationService
{
    public function __construct(
        private readonly AiGatewayService $aiGateway,
    ) {}

    /**
     * @return Collection<int, AiRecommendation>
     */
    public function listForUser(User $user): Collection
    {
        return AiRecommendation::query()
            ->ownedBy($user)
            ->latest('created_at')
            ->limit(15)
            ->get();
    }

    /**
     * Build a real snapshot from the student's database records.
     *
     * @return array<string, mixed>
     */
    public function buildContextSnapshot(User $user): array
    {
        $today = Carbon::today();
        $todayStr = $today->toDateString();
        $weekAgoStr = $today->copy()->subDays(7)->toDateString();

        $subjects = Subject::query()
            ->ownedBy($user)
            ->withCount([
                'tasks',
                'tasks as completed_tasks_count' => fn ($q) => $q->where('status', 'Completed'),
                'tasks as pending_tasks_count' => fn ($q) => $q->where('status', '!=', 'Completed'),
            ])
            ->get();

        $recentSessions = StudySession::query()
            ->ownedBy($user)
            ->whereDate('study_date', '>=', $weekAgoStr)
            ->get();

        $minutesBySubject = [];
        foreach ($recentSessions as $session) {
            $sid = (int) $session->subject_id;
            $minutesBySubject[$sid] = ($minutesBySubject[$sid] ?? 0) + $session->durationMinutes();
        }

        $incompleteTasks = StudyTask::query()
            ->ownedBy($user)
            ->where('status', '!=', 'Completed')
            ->with('subject:id,subject_code,subject_name')
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END ASC')
            ->orderBy('due_date', 'asc')
            ->limit(25)
            ->get();

        $overdueCount = $incompleteTasks->filter(
            fn (StudyTask $task): bool => $task->due_date !== null && $task->due_date->toDateString() < $todayStr
        )->count();

        return [
            'today' => $todayStr,
            'total_subjects' => $subjects->count(),
            'incomplete_tasks_count' => $incompleteTasks->count(),
            'overdue_tasks_count' => $overdueCount,
            'recent_7_day_sessions_count' => $recentSessions->count(),
            'subjects' => $subjects->map(fn (Subject $s): array => [
                'id' => $s->id,
                'subject_code' => $s->subject_code,
                'subject_name' => $s->subject_name,
                'total_tasks' => (int) $s->tasks_count,
                'completed_tasks' => (int) $s->completed_tasks_count,
                'incomplete_tasks' => (int) $s->pending_tasks_count,
                'recent_study_hours' => round(($minutesBySubject[$s->id] ?? 0) / 60, 2),
            ])->values()->all(),
            'incomplete_tasks' => $incompleteTasks->map(fn (StudyTask $t): array => [
                'id' => $t->id,
                'subject_id' => $t->subject_id,
                'subject_code' => $t->subject?->subject_code,
                'title' => $t->title,
                'priority' => $t->priority,
                'status' => $t->status,
                'due_date' => $t->due_date?->toDateString(),
                'is_overdue' => $t->due_date !== null && $t->due_date->toDateString() < $todayStr,
            ])->values()->all(),
        ];
    }

    /**
     * Analyze the student's real database workload with AI and store recommendations.
     */
    public function generateForUser(User $user): AiRecommendation
    {
        $snapshot = $this->buildContextSnapshot($user);

        if ($snapshot['total_subjects'] === 0 && $snapshot['incomplete_tasks_count'] === 0) {
            throw ValidationException::withMessages([
                'general' => ['Add at least one subject or study task before generating smart recommendations.'],
            ]);
        }

        $snapshotJson = json_encode($snapshot, JSON_PRETTY_PRINT);

        $prompt = <<<PROMPT
Analyze this student's real academic workload snapshot and generate smart, actionable study recommendations.

STUDENT WORKLOAD SNAPSHOT (today = {$snapshot['today']}):
{$snapshotJson}

STRICT RULES:
1. Base every recommendation strictly on the subjects, incomplete tasks, overdue items, and recent study hours in the snapshot above.
2. Every recommended_date in "recommended_sessions" MUST be >= {$snapshot['today']} in YYYY-MM-DD format, with valid 24h HH:MM start_time and end_time (end_time > start_time).
3. Reference real subject_id and subject_code values from the snapshot whenever recommending a subject session.
4. Return ONLY valid JSON matching this schema:

{
  "summary": "string",
  "subjects_needing_attention": [
    {
      "subject_id": integer_or_null,
      "subject_code": "string",
      "subject_name": "string",
      "urgency": "High" | "Medium" | "Low",
      "reason": "string",
      "recommended_action": "string"
    }
  ],
  "priority_tasks": [
    {
      "task_title": "string",
      "subject_code": "string",
      "due_date": "string_or_null",
      "reason": "string"
    }
  ],
  "recommended_sessions": [
    {
      "subject_id": integer_or_null,
      "subject_code": "string",
      "subject_name": "string",
      "recommended_date": "YYYY-MM-DD",
      "start_time": "HH:MM",
      "end_time": "HH:MM",
      "topic": "string",
      "rationale": "string"
    }
  ],
  "study_strategy_tips": ["string"]
}
PROMPT;

        $aiResult = $this->aiGateway->generateJson(
            systemInstruction: 'You are StudyMate AI Academic Advisor. Return strictly valid JSON recommendations grounded in the provided student metrics.',
            userPrompt: $prompt,
            temperature: 0.3,
        );

        $data = $aiResult['data'];
        $summary = trim((string) ($data['summary'] ?? ''));
        $subjectsAttention = $data['subjects_needing_attention'] ?? null;
        $recommendedSessions = $data['recommended_sessions'] ?? null;

        if (
            $summary === ''
            || ! is_array($subjectsAttention)
            || ! is_array($recommendedSessions)
        ) {
            throw new AiIntegrationException(
                'AI returned incomplete study recommendations.',
                502,
            );
        }

        return AiRecommendation::create([
            'user_id' => $user->id,
            'summary' => $summary,
            'recommendations_data' => [
                'subjects_needing_attention' => array_values($subjectsAttention),
                'priority_tasks' => is_array($data['priority_tasks'] ?? null)
                    ? array_values($data['priority_tasks'])
                    : [],
                'recommended_sessions' => array_values($recommendedSessions),
                'study_strategy_tips' => is_array($data['study_strategy_tips'] ?? null)
                    ? array_values($data['study_strategy_tips'])
                    : [],
            ],
            'context_snapshot' => [
                'today' => $snapshot['today'],
                'total_subjects' => $snapshot['total_subjects'],
                'incomplete_tasks_count' => $snapshot['incomplete_tasks_count'],
                'overdue_tasks_count' => $snapshot['overdue_tasks_count'],
                'recent_7_day_sessions_count' => $snapshot['recent_7_day_sessions_count'],
            ],
            'ai_provider' => $aiResult['provider'],
            'ai_model' => $aiResult['model'],
        ]);
    }

    public function delete(AiRecommendation $recommendation): void
    {
        $recommendation->delete();
    }
}

