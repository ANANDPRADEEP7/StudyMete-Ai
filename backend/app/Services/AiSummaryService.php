<?php

namespace App\Services;

use App\Exceptions\AiIntegrationException;
use App\Models\AiNoteSummary;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class AiSummaryService
{
    public function __construct(
        private readonly AiGatewayService $aiGateway,
    ) {}

    /**
     * @return Collection<int, AiNoteSummary>
     */
    public function listForUser(User $user): Collection
    {
        return AiNoteSummary::query()
            ->ownedBy($user)
            ->with('subject:id,subject_name,subject_code,color')
            ->latest('created_at')
            ->get();
    }

    /**
     * Summarize student-provided notes via server-side AI and persist to MySQL.
     *
     * @param  array<string, mixed>  $data
     */
    public function summarize(User $user, array $data): AiNoteSummary
    {
        $subject = ! empty($data['subject_id'])
            ? Subject::query()->ownedBy($user)->find((int) $data['subject_id'])
            : null;

        $subjectContext = $subject
            ? "Subject: {$subject->subject_code} ({$subject->subject_name})"
            : 'General Study Notes';

        $lengthInstruction = $data['summary_length'] === 'Brief'
            ? 'Keep concise_summary to 2-3 tight sentences and extract 4-6 high-impact bullet points.'
            : 'Provide a thorough yet clear concise_summary (1-2 paragraphs) and extract 6-10 detailed key points.';

        $prompt = <<<PROMPT
Summarize the student's study notes below and extract key takeaways.

- {$subjectContext}
- Requested Length: {$data['summary_length']} ({$lengthInstruction})

STUDENT NOTES:
{$data['notes']}

STRICT RULES:
1. Return ONLY valid JSON matching the schema below.
2. Stay strictly faithful to the provided notes without inventing unsupported facts.

JSON SCHEMA:
{
  "title": "string",
  "concise_summary": "string",
  "important_points": ["string"],
  "key_terms": [
    {
      "term": "string",
      "definition": "string"
    }
  ],
  "review_questions": ["string"]
}
PROMPT;

        $aiResult = $this->aiGateway->generateJson(
            systemInstruction: 'You are StudyMate AI Notes Summarizer. Respond strictly with valid JSON.',
            userPrompt: $prompt,
            temperature: 0.3,
        );

        $raw = $aiResult['data'];
        $conciseSummary = trim((string) ($raw['concise_summary'] ?? ''));
        $importantPoints = $raw['important_points'] ?? null;

        if ($conciseSummary === '' || ! is_array($importantPoints) || $importantPoints === []) {
            throw new AiIntegrationException(
                'AI returned an incomplete notes summary.',
                502,
            );
        }

        $resolvedTitle = trim((string) ($data['title'] ?? '')) ?: trim((string) ($raw['title'] ?? 'Study Notes Summary'));

        $summary = AiNoteSummary::create([
            'user_id' => $user->id,
            'subject_id' => $subject?->id,
            'title' => $resolvedTitle,
            'original_notes' => $data['notes'],
            'summary_length' => $data['summary_length'],
            'concise_summary' => $conciseSummary,
            'important_points' => array_values($importantPoints),
            'key_terms' => is_array($raw['key_terms'] ?? null)
                ? array_values($raw['key_terms'])
                : [],
            'review_questions' => is_array($raw['review_questions'] ?? null)
                ? array_values($raw['review_questions'])
                : [],
            'ai_provider' => $aiResult['provider'],
            'ai_model' => $aiResult['model'],
        ]);

        return $summary->load('subject:id,subject_name,subject_code,color');
    }

    public function delete(AiNoteSummary $summary): void
    {
        $summary->delete();
    }
}

