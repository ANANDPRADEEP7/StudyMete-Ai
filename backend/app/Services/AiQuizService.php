<?php

namespace App\Services;

use App\Exceptions\AiIntegrationException;
use App\Models\AiQuiz;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;

class AiQuizService
{
    public function __construct(
        private readonly AiGatewayService $aiGateway,
    ) {}

    /**
     * @return Collection<int, AiQuiz>
     */
    public function listForUser(User $user): Collection
    {
        return AiQuiz::query()
            ->ownedBy($user)
            ->with('subject:id,subject_name,subject_code,color')
            ->latest('created_at')
            ->get();
    }

    /**
     * Generate a multiple-choice quiz via server-side AI and persist it.
     *
     * @param  array<string, mixed>  $data
     */
    public function generateQuiz(User $user, array $data): AiQuiz
    {
        $subject = ! empty($data['subject_id'])
            ? Subject::query()->ownedBy($user)->find((int) $data['subject_id'])
            : null;

        $subjectContext = $subject
            ? "Subject: {$subject->subject_code} ({$subject->subject_name})"
            : 'General Academic Study';

        $count = (int) $data['question_count'];

        $prompt = <<<PROMPT
Generate a {$count}-question multiple-choice quiz for a student.

- {$subjectContext}
- Topic: {$data['topic']}
- Difficulty: {$data['difficulty']}
- Number of Questions: {$count}

STRICT RULES:
1. Return ONLY valid JSON matching the schema below.
2. Provide exactly {$count} questions with 4 distinct options labeled "A", "B", "C", "D".
3. "correct_option" MUST be one of "A", "B", "C", or "D".
4. Include a clear, educational "explanation" for why the correct answer is right.

JSON SCHEMA:
{
  "title": "string",
  "questions": [
    {
      "id": 1,
      "question": "string",
      "options": {
        "A": "string",
        "B": "string",
        "C": "string",
        "D": "string"
      },
      "correct_option": "A" | "B" | "C" | "D",
      "explanation": "string"
    }
  ]
}
PROMPT;

        $aiResult = $this->aiGateway->generateJson(
            systemInstruction: 'You are StudyMate AI Quiz Master. Generate accurate multiple-choice questions strictly in JSON.',
            userPrompt: $prompt,
            temperature: 0.4,
        );

        $raw = $aiResult['data'];
        $questions = $this->validateQuestions($raw['questions'] ?? null, $count);
        $title = trim((string) ($raw['title'] ?? "{$data['topic']} ({$data['difficulty']} Quiz)"));

        $quiz = AiQuiz::create([
            'user_id' => $user->id,
            'subject_id' => $subject?->id,
            'title' => $title,
            'topic' => $data['topic'],
            'difficulty' => $data['difficulty'],
            'question_count' => count($questions),
            'questions' => $questions,
            'ai_provider' => $aiResult['provider'],
            'ai_model' => $aiResult['model'],
        ]);

        return $quiz->load('subject:id,subject_name,subject_code,color');
    }

    /**
     * Grade submitted MCQ answers against the stored answer key and save the score.
     *
     * @param  array<string|int, string>  $answers
     */
    public function submitQuiz(AiQuiz $quiz, array $answers): AiQuiz
    {
        $questions = $quiz->questions ?? [];
        $total = count($questions);
        $score = 0;

        foreach ($questions as $question) {
            $qId = (string) $question['id'];
            $chosen = strtoupper(trim((string) ($answers[$qId] ?? '')));
            if ($chosen !== '' && $chosen === strtoupper((string) $question['correct_option'])) {
                $score++;
            }
        }

        $percentage = $total > 0 ? round(($score / $total) * 100, 2) : 0.0;

        $quiz->update([
            'user_answers' => $answers,
            'score' => $score,
            'percentage' => $percentage,
            'completed_at' => Carbon::now(),
        ]);

        return $quiz->fresh()->load('subject:id,subject_name,subject_code,color');
    }

    public function delete(AiQuiz $quiz): void
    {
        $quiz->delete();
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function validateQuestions(mixed $rawQuestions, int $expectedCount): array
    {
        if (! is_array($rawQuestions) || count($rawQuestions) === 0) {
            throw new AiIntegrationException('AI returned no quiz questions.', 502);
        }

        $normalized = [];
        foreach (array_values($rawQuestions) as $index => $q) {
            if (! is_array($q)) {
                throw new AiIntegrationException('Invalid quiz question format from AI.', 502);
            }

            $questionText = trim((string) ($q['question'] ?? ''));
            $options = $q['options'] ?? null;
            $correct = strtoupper(trim((string) ($q['correct_option'] ?? '')));

            if (
                $questionText === ''
                || ! is_array($options)
                || ! in_array($correct, ['A', 'B', 'C', 'D'], true)
            ) {
                throw new AiIntegrationException('AI returned incomplete quiz question data.', 502);
            }

            foreach (['A', 'B', 'C', 'D'] as $letter) {
                if (trim((string) ($options[$letter] ?? '')) === '') {
                    throw new AiIntegrationException("Quiz question missing option {$letter}.", 502);
                }
            }

            $normalized[] = [
                'id' => $index + 1,
                'question' => $questionText,
                'options' => [
                    'A' => trim((string) $options['A']),
                    'B' => trim((string) $options['B']),
                    'C' => trim((string) $options['C']),
                    'D' => trim((string) $options['D']),
                ],
                'correct_option' => $correct,
                'explanation' => trim((string) ($q['explanation'] ?? '')),
            ];

            if (count($normalized) >= $expectedCount) {
                break;
            }
        }

        return $normalized;
    }
}

