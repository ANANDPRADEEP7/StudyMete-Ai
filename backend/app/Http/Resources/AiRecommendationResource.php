<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AiRecommendationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'summary' => $this->summary,
            'recommendations_data' => $this->recommendations_data,
            'context_snapshot' => $this->context_snapshot,
            'ai_provider' => $this->ai_provider,
            'ai_model' => $this->ai_model,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
