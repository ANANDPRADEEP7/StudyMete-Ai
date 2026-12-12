<?php

namespace App\Http\Requests\API\Ai;

class StoreStudyPlanRequest extends GenerateStudyPlanRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return array_merge(parent::rules(), [
            'start_date' => ['required', 'date_format:Y-m-d', 'before_or_equal:exam_date'],
            'plan_title' => ['required', 'string', 'min:2', 'max:180'],
            'summary' => ['nullable', 'string', 'max:5000'],
            'break_strategy' => ['nullable', 'string', 'max:2000'],
            'plan_data' => ['required', 'array'],
            'plan_data.topic_distribution' => ['required', 'array', 'min:1'],
            'plan_data.daily_schedules' => ['required', 'array', 'min:1'],
            'plan_data.final_revision_schedule' => ['required', 'array', 'min:1'],
            'plan_data.study_tips' => ['nullable', 'array'],
            'ai_provider' => ['nullable', 'string', 'max:40'],
            'ai_model' => ['nullable', 'string', 'max:80'],
        ]);
    }
}
