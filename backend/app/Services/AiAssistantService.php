<?php

namespace App\Services;

use App\Models\AiChatConversation;
use App\Models\AiChatMessage;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AiAssistantService
{
    public function __construct(
        private readonly AiGatewayService $aiGateway,
    ) {}

    /**
     * @return Collection<int, AiChatConversation>
     */
    public function listConversations(User $user): Collection
    {
        return AiChatConversation::query()
            ->ownedBy($user)
            ->with('subject:id,subject_name,subject_code,color')
            ->withCount('messages')
            ->latest('updated_at')
            ->get();
    }

    public function getConversation(AiChatConversation $conversation): AiChatConversation
    {
        return $conversation
            ->load('subject:id,subject_name,subject_code,color')
            ->load('messages')
            ->loadCount('messages');
    }

    /**
     * Send a study question and persist both the user prompt and AI reply.
     *
     * @param  array<string, mixed>  $data
     * @return array{conversation: AiChatConversation, reply: AiChatMessage}
     */
    public function sendMessage(User $user, array $data): array
    {
        $existingConversation = ! empty($data['conversation_id'])
            ? AiChatConversation::query()
                ->ownedBy($user)
                ->with(['subject:id,subject_name,subject_code', 'messages'])
                ->findOrFail((int) $data['conversation_id'])
            : null;

        $mode = $data['mode'] ?? $existingConversation?->mode ?? 'general';
        $subject = $existingConversation?->subject;

        if (! $subject && ! empty($data['subject_id'])) {
            $subject = Subject::query()
                ->ownedBy($user)
                ->find((int) $data['subject_id']);
        }

        $history = [];
        if ($existingConversation) {
            foreach ($existingConversation->messages->take(-12) as $msg) {
                $history[] = [
                    'role' => $msg->role,
                    'content' => $msg->content,
                ];
            }
        }
        $history[] = [
            'role' => 'user',
            'content' => trim((string) $data['message']),
        ];

        $systemInstruction = $this->buildSystemInstruction($mode, $subject);

        $aiResult = $this->aiGateway->generateChat(
            systemInstruction: $systemInstruction,
            messages: $history,
            temperature: 0.5,
        );

        return DB::transaction(function () use ($user, $existingConversation, $data, $mode, $subject, $aiResult): array {
            $conversation = $existingConversation ?? AiChatConversation::create([
                'user_id' => $user->id,
                'subject_id' => $subject?->id,
                'title' => Str::limit(trim((string) $data['message']), 75),
                'mode' => $mode,
            ]);

            AiChatMessage::create([
                'conversation_id' => $conversation->id,
                'role' => 'user',
                'content' => trim((string) $data['message']),
            ]);

            $assistantMessage = AiChatMessage::create([
                'conversation_id' => $conversation->id,
                'role' => 'assistant',
                'content' => $aiResult['text'],
                'ai_provider' => $aiResult['provider'],
                'ai_model' => $aiResult['model'],
            ]);

            $conversation->touch();

            return [
                'conversation' => $this->getConversation($conversation->fresh()),
                'reply' => $assistantMessage,
            ];
        });
    }

    public function deleteConversation(AiChatConversation $conversation): void
    {
        $conversation->delete();
    }

    private function buildSystemInstruction(string $mode, ?Subject $subject): string
    {
        $subjectContext = $subject
            ? "The student is asking in the context of subject {$subject->subject_code} ({$subject->subject_name})."
            : 'Help the student clearly across any academic subject.';

        $modeGuidance = match ($mode) {
            'concept' => 'Break down programming or academic concepts step by step using clear analogies, clean code examples where helpful, and time/space intuition.',
            'practice' => 'Provide 3-5 targeted practice questions with clear hints and worked solutions or verification steps.',
            default => 'Answer study questions accurately, clarify academic doubts concisely, and encourage active understanding.',
        };

        return "You are StudyMate AI Tutor, a helpful academic mentor. {$subjectContext} {$modeGuidance}";
    }
}
