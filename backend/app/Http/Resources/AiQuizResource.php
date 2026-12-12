<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AiQuizResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $isCompleted = $this->completed_at !== null;
        $questions = collect($this->questions ?? [])->map(function (array $q) use ($isCompleted): array {
            $item = [
                'id' => $q['id'],
                'question' => $q['question'],
                'options' => $q['options'],
            ];

            if ($isCompleted) {
                $item['correct_option'] = $q['correct_option'];
                $item['explanation'] = $q['explanation'] ?? '';
            }

            return $item;
        })->values()->all();

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'subject_id' => $this->subject_id,
            'title' => $this->title,
            'topic' => $this->topic,
            'difficulty' => $this->difficulty,
            'question_count' => (int) $this->question_count,
            'questions' => $questions,
            'user_answers' => $isCompleted ? $this->user_answers : null,
            'score' => $isCompleted ? (int) $this->score : null,
            'percentage' => $isCompleted ? (float) $this->percentage : null,
            'completed_at' => $this->completed_at?->toIso8601String(),
            'ai_provider' => $this->ai_provider,
            'ai_model' => $this->ai_model,
            'subject' => $this->whenLoaded('subject', fn () => [
                'id' => $this->subject->id,
                'subject_name' => $this->subject->subject_name,
                'subject_code' => $this->subject->subject_code,
                'color' => $this->subject->color,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
