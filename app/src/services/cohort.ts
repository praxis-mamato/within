/** Live group classes: claiming a paid seat, the member list and the members' chat. */
import { LIVE } from './config';
import { supabase } from './supabase';
export { COHORTS, COHORT_READING_PACKAGE, cohortById, type Cohort } from '../../../supabase/functions/_shared/cohorts';

export interface Member {
  user_id: string;
  display_name: string;
  role: 'member' | 'host';
}
export interface ChatMessage {
  id: number;
  user_id: string;
  body: string;
  created_at: string;
}

async function serverMessage(error: unknown, fallback: string): Promise<string> {
  const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
  return typeof body?.error === 'string' ? body.error : fallback;
}

/** The classes this person is in, claiming a paid seat first if she has one. */
export async function myCohorts(userId: string, sessionId?: string | null): Promise<string[]> {
  const sb = supabase();
  if (!LIVE || !sb) throw new Error('Your class room opens in the live app.');
  const { data } = await sb.from('cohort_members').select('cohort_id').eq('user_id', userId);
  if (data?.length) return data.map((r) => r.cohort_id as string);
  const { data: res, error } = await sb.functions.invoke('claim-seat', { body: { sessionId: sessionId ?? null } });
  if (error) throw new Error(await serverMessage(error, 'Your seat couldn’t be checked right now. Try again in a minute.'));
  return (res?.cohorts as string[]) ?? [];
}

export async function members(cohortId: string): Promise<Member[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from('cohort_members').select('user_id, display_name, role').eq('cohort_id', cohortId).order('joined_at');
  return (data as Member[]) ?? [];
}

export async function messages(cohortId: string): Promise<ChatMessage[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from('cohort_messages').select('id, user_id, body, created_at').eq('cohort_id', cohortId).order('created_at', { ascending: false }).limit(200);
  return ((data as ChatMessage[]) ?? []).reverse();
}

export async function post(cohortId: string, userId: string, body: string): Promise<void> {
  const sb = supabase();
  if (!sb) throw new Error('The chat opens in the live app.');
  const text = body.trim().slice(0, 2000);
  if (!text) return;
  const { error } = await sb.from('cohort_messages').insert({ cohort_id: cohortId, user_id: userId, body: text });
  if (error) throw new Error('Your message didn’t send. Try again.');
}

export async function remove(id: number): Promise<void> {
  await supabase()?.from('cohort_messages').delete().eq('id', id);
}
