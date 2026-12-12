<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

class StudyTaskResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $dueDate = $this->due_date?->toDateString();
        $isOverdue = $dueDate !== null
            && $this->status !== 'Completed'
            && $dueDate < Carbon::today()->toDateString();

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'subject_id' => $this->subject_id,
            'title' => $this->title,
            'description' => $this->description,
            'start_date' => $this->start_date?->toDateString(),
            'due_date' => $dueDate,
            'is_overdue' => $isOverdue,
            'priority' => $this->priority,
            'status' => $this->status,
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
