<?php

namespace App\Http\Requests\API\Ai;

use App\Models\AiChatConversation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SendChatMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'conversation_id' => [
                'nullable',
                'integer',
                Rule::exists('ai_chat_conversations', 'id')->where('user_id', $this->user()->id),
            ],
            'subject_id' => [
                'nullable',
                'integer',
                Rule::exists('subjects', 'id')->where('user_id', $this->user()->id),
            ],
            'mode' => ['nullable', 'string', Rule::in(AiChatConversation::MODES)],
            'message' => ['required', 'string', 'min:2', 'max:4000'],
        ];
    }
}
