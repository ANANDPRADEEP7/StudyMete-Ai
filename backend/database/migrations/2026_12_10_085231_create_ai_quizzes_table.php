<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_quizzes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('subject_id')->nullable()->constrained()->nullOnDelete();
            $table->string('title', 180);
            $table->string('topic', 180);
            $table->string('difficulty', 30)->default('Medium');
            $table->unsignedSmallInteger('question_count');
            $table->json('questions');
            $table->json('user_answers')->nullable();
            $table->unsignedSmallInteger('score')->nullable();
            $table->decimal('percentage', 5, 2)->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->string('ai_provider', 40)->nullable();
            $table->string('ai_model', 80)->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_quizzes');
    }
};
