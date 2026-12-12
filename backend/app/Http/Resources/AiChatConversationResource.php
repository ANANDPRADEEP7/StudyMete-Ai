<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AiChatConversationResource extends JsonResource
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
            'mode' => $this->mode,
            'messages_count' => $this->whenCounted('messages', fn () => (int) $this->messages_count),
            'subject' => $this->whenLoaded('subject', fn () => [
                'id' => $this->subject->id,
                'subject_name' => $this->subject->subject_name,
                'subject_code' => $this->subject->subject_code,
                'color' => $this->subject->color,
            ]),
            'messages' => AiChatMessageResource::collection($this->whenLoaded('messages')),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
