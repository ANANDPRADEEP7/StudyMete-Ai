<?php

namespace App\Services;

use App\Exceptions\AiIntegrationException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

class AiGatewayService
{
    /**
     * Send a prompt expecting a structured JSON object response from the configured AI provider.
     *
     * @return array{data: array<string, mixed>, provider: string, model: string}
     */
    public function generateJson(
        string $systemInstruction,
        string $userPrompt,
        float $temperature = 0.4,
    ): array {
        $config = $this->resolveConfig();

        $raw = match ($config['provider']) {
            'openai' => $this->callOpenAi(
                apiKey: $config['api_key'],
                model: $config['model'],
                timeout: $config['timeout'],
                messages: [
                    ['role' => 'system', 'content' => $systemInstruction],
                    ['role' => 'user', 'content' => $userPrompt],
                ],
                expectJson: true,
                temperature: $temperature,
            ),
            'gemini' => $this->callGemini(
                apiKey: $config['api_key'],
                model: $config['model'],
                timeout: $config['timeout'],
                systemInstruction: $systemInstruction,
                contents: [
                    ['role' => 'user', 'parts' => [['text' => $userPrompt]]],
                ],
                expectJson: true,
                temperature: $temperature,
            ),
            default => throw new AiIntegrationException(
                "Unsupported AI provider [{$config['provider']}]. Use 'gemini' or 'openai'.",
                500,
            ),
        };

        return [
            'data' => $this->decodeJsonContent($raw),
            'provider' => $config['provider'],
            'model' => $config['model'],
        ];
    }

    /**
     * Send a multi-turn conversation expecting a plain/markdown text reply.
     *
     * @param  list<array{role: string, content: string}>  $messages
     * @return array{text: string, provider: string, model: string}
     */
    public function generateChat(
        string $systemInstruction,
        array $messages,
        float $temperature = 0.5,
    ): array {
        $config = $this->resolveConfig();

        if ($config['provider'] === 'openai') {
            $openAiMessages = array_merge(
                [['role' => 'system', 'content' => $systemInstruction]],
                array_map(fn (array $m): array => [
                    'role' => $m['role'] === 'assistant' ? 'assistant' : 'user',
                    'content' => $m['content'],
                ], $messages),
            );

            $text = $this->callOpenAi(
                apiKey: $config['api_key'],
                model: $config['model'],
                timeout: $config['timeout'],
                messages: $openAiMessages,
                expectJson: false,
                temperature: $temperature,
            );
        } elseif ($config['provider'] === 'gemini') {
            $contents = array_map(fn (array $m): array => [
                'role' => $m['role'] === 'assistant' ? 'model' : 'user',
                'parts' => [['text' => $m['content']]],
            ], $messages);

            $text = $this->callGemini(
                apiKey: $config['api_key'],
                model: $config['model'],
                timeout: $config['timeout'],
                systemInstruction: $systemInstruction,
                contents: $contents,
                expectJson: false,
                temperature: $temperature,
            );
        } else {
            throw new AiIntegrationException(
                "Unsupported AI provider [{$config['provider']}]. Use 'gemini' or 'openai'.",
                500,
            );
        }

        return [
            'text' => trim($text),
            'provider' => $config['provider'],
            'model' => $config['model'],
        ];
    }

    /**
     * @return array{provider: string, api_key: string, model: string, timeout: int}
     */
    private function resolveConfig(): array
    {
        $apiKey = trim((string) config('services.ai.api_key'));
        if ($apiKey === '') {
            throw new AiIntegrationException(
                'AI provider is not configured on the server. Set AI_API_KEY in backend/.env to use AI features.',
                503,
            );
        }

        return [
            'provider' => strtolower((string) config('services.ai.provider', 'gemini')),
            'api_key' => $apiKey,
            'model' => (string) config('services.ai.model', 'gemini-2.5-flash'),
            'timeout' => max(10, (int) config('services.ai.timeout', 60)),
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $contents
     */
    private function callGemini(
        string $apiKey,
        string $model,
        int $timeout,
        string $systemInstruction,
        array $contents,
        bool $expectJson,
        float $temperature,
    ): string {
        $baseUrl = rtrim((string) (config('services.ai.base_url') ?: 'https://generativelanguage.googleapis.com/v1beta'), '/');
        $endpoint = "{$baseUrl}/models/{$model}:generateContent";

        $generationConfig = ['temperature' => $temperature];
        if ($expectJson) {
            $generationConfig['responseMimeType'] = 'application/json';
        }

        $json = $this->sendJsonPost(
            endpoint: $endpoint,
            headers: ['x-goog-api-key' => $apiKey],
            payload: [
                'systemInstruction' => [
                    'parts' => [['text' => $systemInstruction]],
                ],
                'contents' => $contents,
                'generationConfig' => $generationConfig,
            ],
            timeout: $timeout,
        );

        $text = data_get($json, 'candidates.0.content.parts.0.text');
        if (! is_string($text) || trim($text) === '') {
            throw new AiIntegrationException('AI provider returned an empty response.', 502);
        }

        return $text;
    }

    /**
     * @param  list<array<string, string>>  $messages
     */
    private function callOpenAi(
        string $apiKey,
        string $model,
        int $timeout,
        array $messages,
        bool $expectJson,
        float $temperature,
    ): string {
        $baseUrl = rtrim((string) (config('services.ai.base_url') ?: 'https://api.openai.com/v1'), '/');
        $endpoint = "{$baseUrl}/chat/completions";

        $payload = [
            'model' => $model,
            'temperature' => $temperature,
            'messages' => $messages,
        ];

        if ($expectJson) {
            $payload['response_format'] = ['type' => 'json_object'];
        }

        $json = $this->sendJsonPost(
            endpoint: $endpoint,
            headers: ['Authorization' => "Bearer {$apiKey}"],
            payload: $payload,
            timeout: $timeout,
        );

        $text = data_get($json, 'choices.0.message.content');
        if (! is_string($text) || trim($text) === '') {
            throw new AiIntegrationException('AI provider returned an empty response.', 502);
        }

        return $text;
    }

    /**
     * @param  array<string, string>  $headers
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function sendJsonPost(string $endpoint, array $headers, array $payload, int $timeout): array
    {
        try {
            $response = Http::timeout($timeout)
                ->withHeaders(array_merge($headers, ['Content-Type' => 'application/json']))
                ->post($endpoint, $payload);
        } catch (ConnectionException $e) {
            throw new AiIntegrationException(
                'Could not connect to the AI provider. Please try again shortly.',
                504,
                $e,
            );
        }

        if ($response->failed()) {
            $status = $response->status();
            $message = match (true) {
                $status === 401 || $status === 403 => 'AI provider rejected the configured server API key.',
                $status === 429 => 'AI provider rate limit exceeded. Please wait a moment and try again.',
                default => "AI provider returned an error (HTTP {$status}).",
            };

            throw new AiIntegrationException($message, 502);
        }

        $json = $response->json();

        return is_array($json) ? $json : [];
    }

    /**
     * @return array<string, mixed>
     */
    private function decodeJsonContent(string $rawContent): array
    {
        $cleaned = trim($rawContent);
        $cleaned = preg_replace('/^```(?:json)?\s*|\s*```$/i', '', $cleaned) ?? $cleaned;

        $decoded = json_decode(trim($cleaned), true);

        if (! is_array($decoded)) {
            throw new AiIntegrationException(
                'AI returned malformed JSON that could not be parsed.',
                502,
            );
        }

        return $decoded;
    }
}

