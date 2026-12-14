// Reads an uploaded birth chart (a picture or PDF) for a member or a class (cohort) member, with Claude Sonnet 5.5:
// the placements shown on it, and a short reading written from those placements only. Then saves it to her chart
// library (saved_charts, with the file in the private "charts" bucket), where she and the hosts of her classes
// can open it. Daily counts keep the cost under a cap.
import Anthropic from 'npm:@anthropic-ai/sdk@0.131';
import { admin, callingUser, cors, json } from '../_shared/clients.ts';
import { cleanPlacements, READ_SCHEMA, READ_SYSTEM, readingProblems, uploadContent, validateUpload, type ChartRead } from '../_shared/chartUpload.ts';

const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
const DAILY_CAP_USD = Number(Deno.env.get('AI_DAILY_CAP_USD') ?? '10');
const PER_DAY = Number(Deno.env.get('AI_CHART_UPLOADS_PER_DAY') ?? '20');
const MODEL = 'claude-sonnet-5-5';
/** Dollars per million tokens, input and output (as PRICES in _shared/oracleAnswer.ts), for the daily cost cap. */
const PRICE: [number, number] = [2, 10];
const MAX_CHARTS = 300;
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) : '');
const THUMB = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await callingUser(req);
  if (!user) return json({ error: 'Sign in first.' }, 401);

  // Members and class members only (a class seat normally includes membership; this also covers hosts).
  const [{ data: ent }, { data: seats }] = await Promise.all([
    admin.from('entitlements').select('status').eq('user_id', user.id).maybeSingle(),
    admin.from('cohort_members').select('cohort_id').eq('user_id', user.id).limit(1),
  ]);
  const member = (!!ent && ['active', 'trialing'].includes(ent.status)) || !!seats?.length;
  if (!member) return json({ error: 'Reading uploaded charts is part of a membership.' }, 402);

  const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const parsed = validateUpload(body);
  if (typeof parsed === 'string') return json({ error: parsed }, 400);

  const { count } = await admin.from('saved_charts').select('id', { count: 'exact', head: true }).eq('user_id', user.id);
  if ((count ?? 0) >= MAX_CHARTS) return json({ error: `Your library is full (${MAX_CHARTS} charts). Delete some to add more.` }, 409);

  const { data: ok } = await admin.rpc('ai_answer_take', { p_key: `chart:${user.id}`, p_limit: PER_DAY, p_cap_micro: Math.round(DAILY_CAP_USD * 1e6) });
  if (!ok) return json({ error: `You’ve read ${PER_DAY} charts today. Try again tomorrow.` }, 429);

  let micro = 0;
  const read = async (fix?: string[]) => {
    const response = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 6000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [
        { type: 'text', text: READ_SYSTEM, cache_control: { type: 'ephemeral' } },
        ...(fix ? [{ type: 'text' as const, text: `Your last draft of the reading broke these rules, so read the chart again and write the reading without them: ${fix.join('; ')}.` }] : []),
      ],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: READ_SCHEMA } },
      messages: [{ role: 'user', content: uploadContent(parsed) }],
    });
    const [pin, pout] = PRICE;
    micro += (response.usage.input_tokens + (response.usage.cache_read_input_tokens ?? 0) + (response.usage.cache_creation_input_tokens ?? 0)) * pin + response.usage.output_tokens * pout;
    if (response.stop_reason === 'refusal') return null;
    const text = response.content.find((b) => b.type === 'text');
    try {
      const r = JSON.parse(text && 'text' in text ? text.text : '') as ChartRead;
      return { ...r, placements: cleanPlacements(r.placements ?? []) };
    } catch {
      return null;
    }
  };

  let result: ChartRead | null = null;
  try {
    result = await read();
    const problems = result ? readingProblems(result) : [];
    if (problems.length) {
      console.warn('chart reading rewrite', JSON.stringify(problems));
      result = await read(problems);
      // The placements still count when the reading can't be fixed; only the reading is dropped.
      if (result && readingProblems(result).length) result = { ...result, reading: { title: '', paragraphs: [], reflection: '' } };
    }
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'Too many requests right now. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.APIError) {
      console.error('anthropic error', e.status, e.message);
      return json({ error: 'The Oracle couldn’t read that chart right now. Try again later.' }, 502);
    }
    throw e;
  } finally {
    if (micro) await admin.rpc('ai_spend_add', { p_micro: Math.round(micro) });
  }

  if (!result) return json({ error: 'The Oracle couldn’t read that file. Try a clearer picture of the chart.' }, 422);
  if (!result.is_chart) return json({ error: 'That doesn’t look like a birth chart. Upload a chart wheel or a table of planet positions.' }, 422);
  if (!result.placements.length) return json({ error: 'The Oracle couldn’t make out the placements. Try a sharper or closer picture.' }, 422);

  // Save it to her library: the file first, then the chart. A failed save still shows her the reading.
  const id = crypto.randomUUID();
  const path = `${user.id}/${id}.${EXT[parsed.mediaType]}`;
  const bytes = Uint8Array.from(atob(parsed.data), (c) => c.charCodeAt(0));
  const { error: upErr } = await admin.storage.from('charts').upload(path, bytes, { contentType: parsed.mediaType, upsert: false });
  if (upErr) console.error('chart file save failed', upErr.message);
  const thumb = typeof body.thumb === 'string' && body.thumb.length <= 150000 && THUMB.test(body.thumb) ? body.thumb : '';
  const row = {
    id,
    user_id: user.id,
    name: clean(body.name, 80) || clean(result.name, 80) || clean(body.fileName, 80).replace(/\.[a-z0-9]+$/i, '') || 'Uploaded chart',
    file_name: clean(body.fileName, 120),
    file_path: upErr ? null : path,
    media_type: parsed.mediaType,
    thumb,
    read: result,
  };
  const { data: saved, error: saveErr } = await admin.from('saved_charts').insert(row).select('id, user_id, name, file_name, file_path, media_type, thumb, read, person_id, created_at').single();
  if (saveErr) {
    console.error('chart save failed', saveErr.message);
    return json({ chart: { ...row, person_id: null, created_at: new Date().toISOString() }, saved: false });
  }
  return json({ chart: saved, saved: true });
});
