import { supabase } from '@/lib/supabase';
import type { Language } from '@/types';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiAssistantRequest {
  messages: AiChatMessage[];
  lang: Language;
  table_number?: string | null;
}

export async function askAiAssistant({ messages, lang, table_number }: AiAssistantRequest): Promise<string> {
  const { data, error } = await supabase.functions.invoke('ai-assistant', {
    body: { messages, lang, table_number: table_number ?? null },
  });
  if (error) throw error;

  const reply = (data as { reply?: unknown } | null)?.reply;
  if (typeof reply !== 'string' || !reply.trim()) {
    throw new Error('Empty AI response');
  }
  return reply.trim();
}
