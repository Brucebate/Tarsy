import { env } from '@/config/env';
import { AiService, AiServiceError } from '@/services/ai/aiService';
import {
  buildRecallPromptPayload,
  buildRouterSystemInstruction,
} from '@/services/ai/prompts';
import {
  AiRouterDecision,
  ConversationHistoryTurn,
  GEMINI_RECALL_RESPONSE_SCHEMA,
  GEMINI_ROUTER_RESPONSE_SCHEMA,
  MemoryRecallAnswer,
  MemorySnippetContext,
  parseMemoryRecallAnswer,
  parseRouterDecision,
} from '@/services/ai/schemas';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_RETRY_DELAYS_MS = [700, 1500] as const;

function waitMs(ms: number): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

function isHighDemandMessage(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('temporarily unavailable')
  );
}

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
        thought?: boolean;
      }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function extractJsonTextFromCandidate(
  payload: GeminiGenerateContentResponse,
): string | null {
  const parts = payload.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) {
    return null;
  }

  // Gemini 2.5/3.x models can emit `thought: true` parts before the JSON answer.
  const outputParts = parts
    .filter(part => !part.thought && typeof part.text === 'string')
    .map(part => part.text!.trim())
    .filter(Boolean);

  const combined =
    outputParts.length > 0
      ? outputParts.join('\n')
      : parts
          .map(part => (typeof part.text === 'string' ? part.text.trim() : ''))
          .filter(Boolean)
          .join('\n');

  if (!combined) {
    return null;
  }

  const fenceMatch = combined.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }

  const firstBrace = combined.indexOf('{');
  const lastBrace = combined.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return combined.slice(firstBrace, lastBrace + 1).trim();
  }

  return combined;
}

/**
 * Provider-isolated Gemini REST API client using React Native fetch and Zod validation.
 */
export class GeminiRestClient implements AiService {
  private readonly model: string;
  private readonly retryDelaysMs: readonly number[];

  constructor(
    model: string = DEFAULT_GEMINI_MODEL,
    retryDelaysMs: readonly number[] = DEFAULT_RETRY_DELAYS_MS,
  ) {
    this.model = model;
    this.retryDelaysMs = retryDelaysMs;
  }

  private async executeGenerateRequest(params: {
    endpoint: string;
    systemInstruction: string;
    contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
    responseSchema: Record<string, unknown>;
  }): Promise<string> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(params.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemInstruction }],
          },
          contents: params.contents,
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
          },
        }),
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new AiServiceError(
          'TIMEOUT',
          'Gemini took too long to respond. Tap Retry to try again.',
        );
      }
      throw new AiServiceError(
        'NETWORK_ERROR',
        'Unable to reach Gemini. Check your internet connection—you can still add memories and tasks manually.',
      );
    } finally {
      clearTimeout(timeoutId);
    }

    let payload: GeminiGenerateContentResponse;
    try {
      payload = (await response.json()) as GeminiGenerateContentResponse;
    } catch {
      throw new AiServiceError(
        'INVALID_RESPONSE',
        'Received an unreadable response from Gemini.',
      );
    }

    if (!response.ok) {
      const apiMessage = payload.error?.message || `HTTP ${response.status}`;
      if (response.status === 503 || isHighDemandMessage(apiMessage)) {
        throw new AiServiceError(
          'HIGH_DEMAND',
          'Gemini is experiencing high demand right now. Tap Retry below, or add your memory or task manually.',
        );
      }
      if (response.status === 429) {
        throw new AiServiceError(
          'RATE_LIMITED',
          'Gemini free-tier rate limit reached. Wait a moment and tap Retry.',
        );
      }
      throw new AiServiceError(
        'API_ERROR',
        `Gemini request failed (${apiMessage}).`,
      );
    }

    const rawText = extractJsonTextFromCandidate(payload);
    if (!rawText) {
      throw new AiServiceError(
        'INVALID_RESPONSE',
        'Gemini returned an empty response.',
      );
    }

    return rawText;
  }

  private async generateStructuredJson(params: {
    systemInstruction: string;
    contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
    responseSchema: Record<string, unknown>;
  }): Promise<string> {
    const apiKey = env.geminiApiKey;
    if (!apiKey) {
      throw new AiServiceError(
        'MISSING_API_KEY',
        'GEMINI_API_KEY is not configured. Add it to your .env file and rebuild Android.',
      );
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    let lastError: unknown;
    for (let attempt = 0; attempt <= this.retryDelaysMs.length; attempt++) {
      try {
        return await this.executeGenerateRequest({
          endpoint,
          systemInstruction: params.systemInstruction,
          contents: params.contents,
          responseSchema: params.responseSchema,
        });
      } catch (error) {
        lastError = error;
        const isTransient =
          error instanceof AiServiceError &&
          (error.code === 'HIGH_DEMAND' ||
            error.code === 'RATE_LIMITED' ||
            error.code === 'TIMEOUT');
        if (!isTransient || attempt >= this.retryDelaysMs.length) {
          throw error;
        }
        await waitMs(this.retryDelaysMs[attempt]);
      }
    }

    throw lastError;
  }

  async classifyAndExtract(params: {
    userText: string;
    userName: string;
    history?: ConversationHistoryTurn[];
    now?: Date;
  }): Promise<AiRouterDecision> {
    const historyContents = (params.history ?? [])
      .slice(-6)
      .filter(turn => turn.content.trim().length > 0)
      .map(turn => ({
        role: (turn.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
        parts: [{ text: turn.content }],
      }));

    const rawText = await this.generateStructuredJson({
      systemInstruction: buildRouterSystemInstruction(
        params.now ?? new Date(),
        params.userName,
      ),
      contents: [
        ...historyContents,
        {
          role: 'user',
          parts: [{ text: params.userText }],
        },
      ],
      responseSchema: GEMINI_ROUTER_RESPONSE_SCHEMA,
    });

    const parsed = parseRouterDecision(rawText, params.userText);
    if (!parsed) {
      throw new AiServiceError(
        'INVALID_RESPONSE',
        'Gemini returned an unrecognized action format.',
      );
    }
    return parsed;
  }

  async answerFromMemories(params: {
    userQuestion: string;
    userName: string;
    snippets: MemorySnippetContext[];
  }): Promise<MemoryRecallAnswer> {
    const { systemInstruction, userPrompt } = buildRecallPromptPayload(
      params.userQuestion,
      params.snippets,
      params.userName,
    );

    const rawText = await this.generateStructuredJson({
      systemInstruction,
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      responseSchema: GEMINI_RECALL_RESPONSE_SCHEMA,
    });

    const parsed = parseMemoryRecallAnswer(rawText);
    if (!parsed) {
      throw new AiServiceError(
        'INVALID_RESPONSE',
        'Gemini returned an invalid memory recall format.',
      );
    }
    return parsed;
  }
}

export const geminiAiService: AiService = new GeminiRestClient();
