<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AiNoteSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'subject_id' => $this->subject_id,
            'title' => $this->title,
            'original_notes' => $this->original_notes,
            'summary_length' => $this->summary_length,
            'concise_summary' => $this->concise_summary,
            'important_points' => $this->important_points ?? [],
            'key_terms' => $this->key_terms ?? [],
            'review_questions' => $this->review_questions ?? [],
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
