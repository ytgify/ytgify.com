import posthog from 'posthog-js';
import { durationBucket, fileSizeBucket } from './file-validation';

export type StudioEventName =
  | 'studio_page_view'
  | 'studio_entry_clicked'
  | 'studio_file_picker_opened'
  | 'studio_sample_selected'
  | 'studio_sample_loaded'
  | 'studio_sample_failed'
  | 'studio_upload_started'
  | 'studio_upload_loaded'
  | 'studio_upload_failed'
  | 'studio_trim_changed'
  | 'studio_caption_added'
  | 'studio_size_target_selected'
  | 'studio_export_started'
  | 'studio_export_succeeded'
  | 'studio_export_failed'
  | 'studio_download_clicked'
  | 'studio_next_tool_selected';

const studioEntryPoints = [
  'home_hero',
  'home_nav',
  'browser_tool_promo',
  'footer',
  'tutorial',
  'settings_guide',
] as const;
export type StudioEntryPoint = (typeof studioEntryPoints)[number];
export type StudioInputSource = 'user_file' | 'sample_clip';

type StudioEventValue = string | number | boolean | undefined;
export type StudioEventProperties = Record<string, StudioEventValue>;

interface StudioAnalyticsSinks {
  posthog?: (eventName: StudioEventName, properties: StudioEventProperties) => void;
  ga?: (eventName: StudioEventName, properties: StudioEventProperties) => void;
}

declare global {
  interface Window {
    gtag?: (command: 'event', eventName: string, properties?: StudioEventProperties) => void;
  }
}

const hasPostHogKey = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY || process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN);
const safeProperties: Record<StudioEventName, readonly string[]> = {
  studio_page_view: ['source_page', 'entry_point'],
  studio_entry_clicked: ['entry_point'],
  studio_file_picker_opened: [],
  studio_sample_selected: [],
  studio_sample_loaded: ['file_type', 'source_duration_bucket'],
  studio_sample_failed: ['error_code'],
  studio_upload_started: ['file_type', 'file_size_bucket'],
  studio_upload_loaded: ['file_type', 'source_duration_bucket'],
  studio_upload_failed: ['error_code', 'file_type'],
  studio_trim_changed: ['output_duration'],
  studio_caption_added: ['captions_enabled'],
  studio_size_target_selected: ['size_target'],
  studio_export_started: [
    'size_target',
    'source_duration_bucket',
    'output_duration',
    'output_fps',
    'output_resolution',
    'output_encoder',
    'captions_enabled',
    'input_source',
  ],
  studio_export_succeeded: [
    'size_target',
    'size_target_outcome',
    'output_duration',
    'output_fps',
    'output_resolution',
    'output_encoder',
    'captions_enabled',
    'output_file_size_bucket',
    'input_source',
  ],
  studio_export_failed: [
    'size_target',
    'error_code',
    'output_duration',
    'output_fps',
    'output_resolution',
    'output_encoder',
    'captions_enabled',
    'input_source',
  ],
  studio_download_clicked: ['output_file_size_bucket', 'size_target', 'size_target_outcome', 'input_source'],
  studio_next_tool_selected: ['next_tool'],
};

export function trackStudioEvent(eventName: StudioEventName, properties: StudioEventProperties = {}): void {
  if (typeof window === 'undefined') return;
  dispatchStudioEvent(eventName, properties, {
    posthog: hasPostHogKey ? (name, safe) => posthog.capture(name, safe) : undefined,
    ga: typeof window.gtag === 'function' ? (name, safe) => window.gtag?.('event', name, safe) : undefined,
  });
}

/** @internal Exposed for deterministic contract tests. */
export function dispatchStudioEvent(
  eventName: StudioEventName,
  properties: StudioEventProperties,
  sinks: StudioAnalyticsSinks,
): StudioEventProperties {
  const safe = sanitizeProperties(eventName, properties);
  sinks.posthog?.(eventName, safe);
  sinks.ga?.(eventName, safe);
  return safe;
}

/** @internal Exposed for deterministic contract tests. */
export function sanitizeProperties(
  eventName: StudioEventName,
  properties: StudioEventProperties,
): StudioEventProperties {
  const allowed = new Set(safeProperties[eventName]);
  return Object.entries(properties).reduce<StudioEventProperties>((safe, [key, value]) => {
    if (!allowed.has(key) || value === undefined) return safe;
    if (key === 'entry_point') {
      safe[key] = knownEntryPoint(value);
      return safe;
    }
    if (key === 'input_source') {
      if (value === 'user_file' || value === 'sample_clip') safe[key] = value;
      return safe;
    }
    if (key === 'size_target' && !['auto', 5, 10, 25].includes(value as string | number)) return safe;
    if (key === 'size_target_outcome' && !['met', 'exceeded', 'not_requested'].includes(String(value))) return safe;
    if (typeof value === 'number') {
      if (Number.isFinite(value)) safe[key] = value;
      return safe;
    }
    safe[key] = typeof value === 'string' ? safeCategory(value) : value;
    return safe;
  }, {});
}

export function studioSourceBucket(referrer: string, currentHostname: string): string {
  if (!referrer) return 'direct';
  try {
    return new URL(referrer).hostname === currentHostname ? 'internal' : 'external';
  } catch {
    return 'unknown';
  }
}

export function studioEntryPoint(search: string): string {
  const entry = new URLSearchParams(search).get('entry');
  return knownEntryPoint(entry);
}

function knownEntryPoint(entry: unknown): StudioEntryPoint | 'unknown' {
  return studioEntryPoints.find((point) => point === entry) ?? 'unknown';
}

export function studioFileTypeBucket(type: string): string {
  if (type === 'video/mp4') return 'mp4';
  if (type === 'video/quicktime') return 'mov';
  if (type === 'video/webm') return 'webm';
  return 'other';
}

export function studioDurationBucket(duration: number): string {
  return durationBucket(duration);
}

export function studioFileSizeBucket(size: number): string {
  return fileSizeBucket(size);
}

function safeCategory(value: string): string {
  return /^[a-z0-9][a-z0-9_./+-]{0,39}$/i.test(value) ? value : 'other';
}
