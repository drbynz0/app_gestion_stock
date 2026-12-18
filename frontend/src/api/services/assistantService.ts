import {apiClient} from '@api/client';
import {ENDPOINTS} from '@api/endpoints';

export const assistantService = {
  chat: (payload: {question: string; history?: AssistantMessage[]; company_id?: number | null}) =>
    apiClient.post<{answer: string; scope: string}>(ENDPOINTS.assistantChat, payload).then(r => r.data),
};

export type AssistantMessage = {id?: number; role: 'USER' | 'ASSISTANT'; content: string; created_at?: string};
