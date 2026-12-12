<?php

namespace App\Http\Requests\API\Ai;

use App\Models\AiQuiz;
use Illuminate\Foundation\Http\FormRequest;

class SubmitQuizRequest extends FormRequest
{
    public function authorize(): bool
    {
        $quiz = $this->route('quiz');

        return $quiz instanceof AiQuiz
            && $this->user() !== null
            && $this->user()->can('update', $quiz);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'answers' => ['required', 'array', 'min:1'],
            'answers.*' => ['required', 'string', 'in:A,B,C,D'],
        ];
    }
}
