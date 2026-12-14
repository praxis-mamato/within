/**
 * The chart library. A member (or class member) picks a picture or PDF of a birth chart; the chart-read function
 * has the Oracle read the placements off it, write a short reading, and save it to her library in her account.
 * Pictures are shrunk on the device first. She sees her own charts; the hosts of her classes can see them too.
 */
import type { ChartFileType, ChartRead, ReadPlacement } from '../../../supabase/functions/_shared/chartUpload.ts';
import { placementLine } from '../../../supabase/functions/_shared/chartUpload.ts';
import { LIVE } from './config';
import { supabase } from './supabase';

export type { ChartRead, ReadPlacement };
export { placementLine };

export const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,application/pdf,.heic';

const toBase64 = (buf: ArrayBuffer) => {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

async function drawn(file: File, maxSide: number, quality: number): Promise<string | null> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale);
    c.height = Math.round(bmp.height * scale);
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff'; // transparent PNG charts read better on white than on black
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    return c.toDataURL('image/jpeg', quality);
  } catch {
    return null;
  }
}

/** The file ready to send, and a small picture for the library. Pictures are redrawn as JPEG, at most 2000 px. */
export async function prepareChartFile(file: File): Promise<{ mediaType: ChartFileType; data: string; thumb: string } | string> {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    if (file.size > 8_000_000) return 'That PDF is too large (up to 8 MB). Try a screenshot of the chart page.';
    return { mediaType: 'application/pdf', data: toBase64(await file.arrayBuffer()), thumb: '' };
  }
  const big = await drawn(file, 2000, 0.88);
  if (!big) return 'That picture couldn’t be opened. Try a screenshot (PNG or JPG) or a PDF.';
  const thumb = (await drawn(file, 360, 0.72)) ?? '';
  return { mediaType: 'image/jpeg', data: big.slice(big.indexOf(',') + 1), thumb };
}

const DEMO: ChartRead = {
  is_chart: true,
  name: '',
  birth: { date: '', time: '', place: '' },
  zodiac: 'tropical',
  house_system: 'Placidus',
  placements: [
    { body: 'Sun', sign: 'Cancer', degree: 9, minute: 14, house: 4, retrograde: false },
    { body: 'Moon', sign: 'Scorpio', degree: 22, minute: 3, house: 8, retrograde: false },
    { body: 'Ascendant', sign: 'Aries', degree: 2, minute: 40, house: 1, retrograde: false },
  ],
  unclear: '',
  reading: {
    title: 'A sample reading',
    paragraphs: ['In live mode the Oracle reads the placements off your chart and writes its reading here, from those placements only.'],
    reflection: 'What part of this feels most like you?',
  },
};

export interface SavedChart {
  id: string;
  user_id: string;
  name: string;
  file_name: string;
  file_path: string | null;
  media_type: ChartFileType;
  /** A small picture of the upload, as a data: URL, or "" for a PDF. */
  thumb: string;
  read: ChartRead;
  /** The person in Relationships (on her device) made from this chart's birth details, if any. */
  person_id: string | null;
  created_at: string;
}

const COLUMNS = 'id, user_id, name, file_name, file_path, media_type, thumb, read, person_id, created_at';
let demo: SavedChart[] = [];

/** Has the Oracle read the chart and saves it to the library. Throws with a message to show when it can't. */
export async function readChart(file: { mediaType: ChartFileType; data: string; thumb: string }, opts: { name: string; note: string; fileName: string }): Promise<SavedChart> {
  if (!LIVE) {
    await new Promise((r) => setTimeout(r, 900));
    const chart: SavedChart = { id: Math.random().toString(36).slice(2), user_id: 'demo', name: opts.name || 'Sample chart', file_name: opts.fileName, file_path: null, media_type: file.mediaType, thumb: file.thumb, read: DEMO, person_id: null, created_at: new Date().toISOString() };
    demo = [chart, ...demo];
    return chart;
  }
  const { data, error } = await supabase()!.functions.invoke('chart-read', {
    body: { mediaType: file.mediaType, data: file.data, thumb: file.thumb, note: opts.note.slice(0, 300), name: opts.name.slice(0, 80), fileName: opts.fileName.slice(0, 120) },
  });
  if (error) {
    const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Error(body?.error ?? 'The Oracle couldn’t read that chart right now. Try again later.');
  }
  return (data as { chart: SavedChart }).chart;
}

/** Every chart this person can open: her own, and (for a class host) her students'. Newest first. */
export async function libraryCharts(): Promise<SavedChart[]> {
  const sb = supabase();
  if (!LIVE || !sb) return demo;
  const { data } = await sb.from('saved_charts').select(COLUMNS).order('created_at', { ascending: false }).limit(500);
  return (data as SavedChart[]) ?? [];
}

export async function chartById(id: string): Promise<SavedChart | null> {
  const sb = supabase();
  if (!LIVE || !sb) return demo.find((c) => c.id === id) ?? null;
  const { data } = await sb.from('saved_charts').select(COLUMNS).eq('id', id).maybeSingle();
  return (data as SavedChart | null) ?? null;
}

export async function updateChart(id: string, patch: { name?: string; person_id?: string }): Promise<void> {
  const sb = supabase();
  if (!LIVE || !sb) return void (demo = demo.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const { error } = await sb.from('saved_charts').update(patch).eq('id', id);
  if (error) throw new Error('That change didn’t save. Try again.');
}

export async function deleteChart(c: SavedChart): Promise<void> {
  const sb = supabase();
  if (!LIVE || !sb) return void (demo = demo.filter((x) => x.id !== c.id));
  if (c.file_path) await sb.storage.from('charts').remove([c.file_path]);
  const { error } = await sb.from('saved_charts').delete().eq('id', c.id);
  if (error) throw new Error('The chart couldn’t be deleted. Try again.');
}

/** A link to the original file that works for ten minutes. */
export async function originalUrl(c: SavedChart): Promise<string | null> {
  const sb = supabase();
  if (!LIVE || !sb || !c.file_path) return null;
  const { data } = await sb.storage.from('charts').createSignedUrl(c.file_path, 600);
  return data?.signedUrl ?? null;
}

/** The classes this person is in, and the members' names (as hosts see them), so a host can see whose chart is whose. */
export async function classInfo(userId: string): Promise<{ inClass: boolean; host: boolean; names: Record<string, string> }> {
  const sb = supabase();
  if (!LIVE || !sb) return { inClass: false, host: false, names: {} };
  const { data: mine } = await sb.from('cohort_members').select('cohort_id, role').eq('user_id', userId);
  const host = (mine ?? []).filter((r) => r.role === 'host').map((r) => r.cohort_id as string);
  const names: Record<string, string> = {};
  if (host.length) {
    const { data } = await sb.from('cohort_members').select('user_id, display_name').in('cohort_id', host);
    for (const m of data ?? []) names[m.user_id as string] = m.display_name as string;
  }
  return { inClass: !!mine?.length, host: host.length > 0, names };
}

/** The chart as fact lines for talking it through with the Oracle. */
export function chartFacts(r: ChartRead): string[] {
  const z = r.zodiac === 'sidereal' ? 'sidereal (Vedic) zodiac' : r.zodiac === 'tropical' ? 'tropical (Western) zodiac' : 'zodiac not stated';
  return [
    `This conversation is about a chart the person uploaded (their own or someone else's), read from a picture of it: ${z}${r.house_system ? `, ${r.house_system} houses` : ''}. These placements are the only chart facts; there is no sky-now data for this chart.`,
    ...r.placements.map(placementLine),
  ].map((f) => f.slice(0, 240));
}
