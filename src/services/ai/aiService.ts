import {
  AiRouterDecision,
  ConversationHistoryTurn,
  MemoryRecallAnswer,
  MemorySnippetContext,
} from '@/services/ai/schemas';

export type AiErrorCode =
  | 'MISSING_API_KEY'
  | 'HIGH_DEMAND'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'INVALID_RESPONSE'
  | 'API_ERROR';

export class AiServiceError extends Error {
  readonly code: AiErrorCode;

  constructor(code: AiErrorCode, message: string) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
  }
}

export interface AiService {
  classifyAndExtract(params: {
    userText: string;
    userName: string;
    history?: ConversationHistoryTurn[];
    now?: Date;
  }): Promise<AiRouterDecision>;

  answerFromMemories(params: {
    userQuestion: string;
    userName: string;
    snippets: MemorySnippetContext[];
  }): Promise<MemoryRecallAnswer>;
}
