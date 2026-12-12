<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudyPlanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'subject_id' => $this->subject_id,
            'subject_name' => $this->subject_name,
            'start_date' => $this->start_date?->toDateString(),
            'exam_date' => $this->exam_date?->toDateString(),
            'available_hours_per_day' => (float) $this->available_hours_per_day,
            'topics' => $this->topics ?? [],
            'preparation_level' => $this->preparation_level,
            'preferred_session_duration' => (int) $this->preferred_session_duration,
            'plan_title' => $this->plan_title,
            'summary' => $this->summary,
            'break_strategy' => $this->break_strategy,
            'plan_data' => $this->plan_data,
            'ai_provider' => $this->ai_provider,
            'ai_model' => $this->ai_model,
            'subject' => $this->whenLoaded('subject', fn () => [
                'id' => $this->subject->id,
                'subject_name' => $this->subject->subject_name,
                'subject_code' => $this->subject->subject_code,
                'color' => $this->subject->color,
            ]),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
