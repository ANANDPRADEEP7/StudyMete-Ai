<?php

namespace App\Services;

use App\Exceptions\AiIntegrationException;
use App\Models\StudyPlan;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Throwable;

class AiStudyPlanService
{
    public function __construct(
        private readonly AiGatewayService $aiGateway,
    ) {}

    /**
     * List saved study plans belonging to the authenticated student.
     *
     * @return Collection<int, StudyPlan>
     */
    public function listForUser(User $user): Collection
    {
        return StudyPlan::query()
            ->ownedBy($user)
            ->with('subject:id,subject_name,subject_code,color')
            ->latest('created_at')
            ->get();
    }

    /**
     * Call the configured server-side AI provider to generate a structured study plan.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    public function generatePlan(array $input): array
    {
        $startDate = Carbon::today()->toDateString();
        $examDate = Carbon::parse((string) $input['exam_date'])->toDateString();
        $daysAvailable = Carbon::parse($startDate)->diffInDays(Carbon::parse($examDate)) + 1;

        $prompt = $this->buildPrompt($input, $startDate, $examDate, $daysAvailable);

        $aiResult = $this->aiGateway->generateJson(
            systemInstruction: 'You are StudyMate AI, an expert academic study planner. Respond strictly with valid JSON matching the requested schema.',
            userPrompt: $prompt,
            temperature: 0.4,
        );

        $validatedPlan = $this->validateAndNormalizePlan($aiResult['data'], $startDate, $examDate);

        return [
            'subject_id' => $input['subject_id'] ?? null,
            'subject_name' => $input['subject_name'],
            'start_date' => $startDate,
            'exam_date' => $examDate,
            'available_hours_per_day' => (float) $input['available_hours_per_day'],
            'topics' => array_values($input['topics']),
            'preparation_level' => $input['preparation_level'],
            'preferred_session_duration' => (int) $input['preferred_session_duration'],
            'plan_title' => $validatedPlan['plan_title'],
            'summary' => $validatedPlan['summary'],
            'break_strategy' => $validatedPlan['break_strategy'],
            'plan_data' => [
                'topic_distribution' => $validatedPlan['topic_distribution'],
                'daily_schedules' => $validatedPlan['daily_schedules'],
                'final_revision_schedule' => $validatedPlan['final_revision_schedule'],
                'study_tips' => $validatedPlan['study_tips'],
            ],
            'ai_provider' => $aiResult['provider'],
            'ai_model' => $aiResult['model'],
        ];
    }

    /**
     * Persist a validated generated study plan to MySQL for the given student.
     *
     * @param  array<string, mixed>  $data
     */
    public function savePlan(User $user, array $data): StudyPlan
    {
        $startDate = Carbon::parse((string) $data['start_date'])->toDateString();
        $examDate = Carbon::parse((string) $data['exam_date'])->toDateString();

        $normalized = $this->validateAndNormalizePlan([
            'plan_title' => $data['plan_title'],
            'summary' => $data['summary'] ?? '',
            'break_strategy' => $data['break_strategy'] ?? '',
            'topic_distribution' => $data['plan_data']['topic_distribution'] ?? [],
            'daily_schedules' => $data['plan_data']['daily_schedules'] ?? [],
            'final_revision_schedule' => $data['plan_data']['final_revision_schedule'] ?? [],
            'study_tips' => $data['plan_data']['study_tips'] ?? [],
        ], $startDate, $examDate);

        $plan = StudyPlan::create([
            'user_id' => $user->id,
            'subject_id' => $data['subject_id'] ?? null,
            'subject_name' => $data['subject_name'],
            'start_date' => $startDate,
            'exam_date' => $examDate,
            'available_hours_per_day' => $data['available_hours_per_day'],
            'topics' => array_values($data['topics']),
            'preparation_level' => $data['preparation_level'],
            'preferred_session_duration' => $data['preferred_session_duration'],
            'plan_title' => $normalized['plan_title'],
            'summary' => $normalized['summary'],
            'break_strategy' => $normalized['break_strategy'],
            'plan_data' => [
                'topic_distribution' => $normalized['topic_distribution'],
                'daily_schedules' => $normalized['daily_schedules'],
                'final_revision_schedule' => $normalized['final_revision_schedule'],
                'study_tips' => $normalized['study_tips'],
            ],
            'ai_provider' => $data['ai_provider'] ?? config('services.ai.provider'),
            'ai_model' => $data['ai_model'] ?? config('services.ai.model'),
        ]);

        return $plan->load('subject:id,subject_name,subject_code,color');
    }

    public function delete(StudyPlan $plan): void
    {
        $plan->delete();
    }

    /**
     * @param  array<string, mixed>  $input
     */
    private function buildPrompt(
        array $input,
        string $startDate,
        string $examDate,
        int $daysAvailable,
    ): string {
        $topicsList = implode(', ', $input['topics']);

        return <<<PROMPT
Generate a realistic, personalized, structured JSON study plan for a student with the following constraints:

- Subject: {$input['subject_name']}
- Start Date: {$startDate}
- Exam Date: {$examDate}
- Total Calendar Days Available (inclusive): {$daysAvailable}
- Available Study Hours Per Day: {$input['available_hours_per_day']}
- Topics to Cover: {$topicsList}
- Current Preparation Level: {$input['preparation_level']}
- Preferred Session Duration (minutes): {$input['preferred_session_duration']}

STRICT RULES:
1. Return ONLY valid JSON matching the exact schema below. Do not include markdown fences or commentary.
2. Every date in "daily_schedules" and "final_revision_schedule" MUST be in YYYY-MM-DD format, MUST be >= {$startDate}, and MUST NOT exceed {$examDate}.
3. Distribute all listed topics proportionally based on difficulty and the student's preparation level ({$input['preparation_level']}).
4. Include dedicated "practice" and "revision" sessions inside daily_schedules, plus break recommendations matching {$input['preferred_session_duration']}-minute study blocks.
5. Every day MUST include clear "learning_objectives".
6. Include a "final_revision_schedule" covering the final 1-3 days up to {$examDate}.

JSON SCHEMA:
{
  "plan_title": "string",
  "summary": "string",
  "break_strategy": "string",
  "topic_distribution": [
    {
      "topic": "string",
      "allocated_hours": number,
      "priority": "High" | "Medium" | "Low",
      "rationale": "string"
    }
  ],
  "daily_schedules": [
    {
      "day_number": integer,
      "date": "YYYY-MM-DD",
      "focus_theme": "string",
      "learning_objectives": ["string"],
      "sessions": [
        {
          "session_number": integer,
          "type": "study" | "practice" | "revision",
          "topic": "string",
          "duration_minutes": integer,
          "activity": "string",
          "break_after_minutes": integer
        }
      ],
      "breaks_recommendation": "string"
    }
  ],
  "final_revision_schedule": [
    {
      "date": "YYYY-MM-DD",
      "focus": "string",
      "revision_topics": ["string"],
      "mock_practice": "string",
      "checklist": ["string"]
    }
  ],
  "study_tips": ["string"]
}
PROMPT;
    }

    /**
     * Validate AI plan schema and enforce that no schedule dates extend past exam_date.
     *
     * @param  array<string, mixed>  $plan
     * @return array<string, mixed>
     */
    private function validateAndNormalizePlan(
        array $plan,
        string $startDate,
        string $examDate,
    ): array {
        $title = trim((string) ($plan['plan_title'] ?? ''));
        $dailySchedules = $plan['daily_schedules'] ?? null;
        $topicDistribution = $plan['topic_distribution'] ?? null;
        $finalRevision = $plan['final_revision_schedule'] ?? null;

        if (
            $title === ''
            || ! is_array($dailySchedules) || $dailySchedules === []
            || ! is_array($topicDistribution) || $topicDistribution === []
            || ! is_array($finalRevision) || $finalRevision === []
        ) {
            throw new AiIntegrationException(
                'AI response did not contain the required study plan sections.',
                502,
            );
        }

        foreach ($dailySchedules as $dayIndex => $day) {
            if (! is_array($day)) {
                throw new AiIntegrationException('Invalid daily schedule entry from AI.', 502);
            }

            $date = $this->parseDateWithinBounds($day['date'] ?? null, $startDate, $examDate, 'daily_schedules');

            if (empty($day['sessions']) || ! is_array($day['sessions'])) {
                throw new AiIntegrationException("Day {$date} is missing study sessions.", 502);
            }

            if (empty($day['learning_objectives']) || ! is_array($day['learning_objectives'])) {
                throw new AiIntegrationException("Day {$date} is missing learning objectives.", 502);
            }

            $dailySchedules[$dayIndex]['date'] = $date;
        }

        foreach ($finalRevision as $revIndex => $revItem) {
            if (! is_array($revItem)) {
                throw new AiIntegrationException('Invalid final revision entry from AI.', 502);
            }

            $date = $this->parseDateWithinBounds(
                $revItem['date'] ?? null,
                $startDate,
                $examDate,
                'final_revision_schedule',
            );

            $finalRevision[$revIndex]['date'] = $date;
        }

        return [
            'plan_title' => $title,
            'summary' => trim((string) ($plan['summary'] ?? '')),
            'break_strategy' => trim((string) ($plan['break_strategy'] ?? '')),
            'topic_distribution' => array_values($topicDistribution),
            'daily_schedules' => array_values($dailySchedules),
            'final_revision_schedule' => array_values($finalRevision),
            'study_tips' => is_array($plan['study_tips'] ?? null)
                ? array_values($plan['study_tips'])
                : [],
        ];
    }

    private function parseDateWithinBounds(
        mixed $rawDate,
        string $startDate,
        string $examDate,
        string $section,
    ): string {
        if (! is_string($rawDate) || preg_match('/^\d{4}-\d{2}-\d{2}$/', trim($rawDate)) !== 1) {
            throw new AiIntegrationException(
                "AI returned an invalid date format in {$section}.",
                502,
            );
        }

        try {
            $parsed = Carbon::createFromFormat('Y-m-d', trim($rawDate))->toDateString();
        } catch (Throwable $e) {
            throw new AiIntegrationException(
                "AI returned an unparseable date in {$section}.",
                502,
                $e,
            );
        }

        if ($parsed < $startDate || $parsed > $examDate) {
            throw new AiIntegrationException(
                "AI generated date {$parsed} outside the allowed range ({$startDate} to {$examDate}).",
                502,
            );
        }

        return $parsed;
    }
}
