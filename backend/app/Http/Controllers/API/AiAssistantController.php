<?php

namespace App\Http\Controllers\API;

use App\Http\Requests\API\Ai\SendChatMessageRequest;
use App\Http\Resources\AiChatConversationResource;
use App\Http\Resources\AiChatMessageResource;
use App\Models\AiChatConversation;
use App\Services\AiAssistantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AiAssistantController extends BaseApiController
{
    public function __construct(
        private readonly AiAssistantService $assistantService,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $conversations = $this->assistantService->listConversations($request->user());

        return $this->successResponse(
            data: AiChatConversationResource::collection($conversations),
            message: 'AI assistant conversations retrieved successfully.',
        );
    }

    public function show(AiChatConversation $conversation): JsonResponse
    {
        Gate::authorize('view', $conversation);

        $loaded = $this->assistantService->getConversation($conversation);

        return $this->successResponse(
            data: new AiChatConversationResource($loaded),
            message: 'Conversation retrieved successfully.',
        );
    }

    public function sendMessage(SendChatMessageRequest $request): JsonResponse
    {
        $result = $this->assistantService->sendMessage(
            $request->user(),
            $request->validated(),
        );

        return $this->successResponse(
            data: [
                'conversation' => new AiChatConversationResource($result['conversation']),
                'reply' => new AiChatMessageResource($result['reply']),
            ],
            message: 'AI response generated successfully.',
        );
    }

    public function destroy(AiChatConversation $conversation): JsonResponse
    {
        Gate::authorize('delete', $conversation);

        $this->assistantService->deleteConversation($conversation);

        return $this->successResponse(
            data: null,
            message: 'Conversation deleted successfully.',
        );
    }
}
