<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudySessionResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $start = substr((string) $this->start_time, 0, 5);
        $end = substr((string) $this->end_time, 0, 5);

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'subject_id' => $this->subject_id,
            'study_date' => $this->study_date?->toDateString(),
            'start_time' => $start,
            'end_time' => $end,
            'duration_minutes' => $this->durationMinutes(),
            'topic' => $this->topic,
            'notes' => $this->notes,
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
