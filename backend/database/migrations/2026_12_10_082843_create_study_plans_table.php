<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('study_plans', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->nullable()->constrained()->nullOnDelete();
            $table->string('subject_name', 120);
            $table->date('start_date');
            $table->date('exam_date');
            $table->decimal('available_hours_per_day', 4, 2);
            $table->json('topics');
            $table->string('preparation_level', 30);
            $table->unsignedSmallInteger('preferred_session_duration');
            $table->string('plan_title', 180);
            $table->text('summary')->nullable();
            $table->text('break_strategy')->nullable();
            $table->json('plan_data');
            $table->string('ai_provider', 40)->nullable();
            $table->string('ai_model', 80)->nullable();
            $table->timestamps();

            $table->index(['user_id', 'exam_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('study_plans');
    }
};
