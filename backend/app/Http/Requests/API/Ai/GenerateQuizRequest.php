<?php

namespace App\Http\Requests\API\Ai;

use App\Models\AiQuiz;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GenerateQuizRequest extends FormRequest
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
            'subject_id' => [
                'nullable',
                'integer',
                Rule::exists('subjects', 'id')->where('user_id', $this->user()->id),
            ],
            'topic' => ['required', 'string', 'min:2', 'max:180'],
            'difficulty' => ['required', 'string', Rule::in(AiQuiz::DIFFICULTIES)],
            'question_count' => ['required', 'integer', 'min:3', 'max:10'],
        ];
    }
}
