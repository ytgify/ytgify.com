import { describe, expect, it, vi } from 'vitest';
import {
  dispatchStudioEvent,
  sanitizeProperties,
  studioDurationBucket,
  studioEntryPoint,
  studioFileSizeBucket,
  studioFileTypeBucket,
  studioSourceBucket,
  trackStudioEvent,
} from './analytics';

describe('Studio analytics privacy', () => {
  it('restricts new measurement fields to known categories at dispatch', () => {
    expect(sanitizeProperties('studio_page_view', { entry_point: 'private.mp4' })).toEqual({ entry_point: 'unknown' });
    expect(sanitizeProperties('studio_page_view', { entry_point: 'tutorial' })).toEqual({ entry_point: 'tutorial' });
    expect(sanitizeProperties('studio_file_picker_opened', { filename: 'private.mp4' })).toEqual({});
    expect(
      sanitizeProperties('studio_export_succeeded', {
        size_target: 5,
        size_target_outcome: 'met',
        output_duration: 3,
      }),
    ).toEqual({ size_target: 5, size_target_outcome: 'met', output_duration: 3 });
    expect(
      sanitizeProperties('studio_export_succeeded', {
        size_target: 'private',
        size_target_outcome: 'private',
        output_duration: Number.NaN,
      }),
    ).toEqual({});
    expect(sanitizeProperties('studio_size_target_selected', { size_target: 'auto' })).toEqual({ size_target: 'auto' });
  });
  it('uses an event-specific allowlist and rejects private or unexpected values', () => {
    expect(
      sanitizeProperties('studio_export_started', {
        filename: 'private.mov',
        topText: 'secret caption',
        objectUrl: 'blob:secret',
        output_fps: 10,
        output_encoder: 'gifenc',
        captions_enabled: true,
        source_page: 'https://private.example/path?token=secret',
      }),
    ).toEqual({ output_fps: 10, output_encoder: 'gifenc', captions_enabled: true });
  });

  it('separates sample conversions without accepting a private source value', () => {
    expect(sanitizeProperties('studio_sample_selected', { filename: 'private.mov' })).toEqual({});
    expect(sanitizeProperties('studio_sample_failed', { error_code: 'fetch_failed', url: 'private.example' })).toEqual({
      error_code: 'fetch_failed',
    });
    expect(sanitizeProperties('studio_export_started', { input_source: 'sample_clip' })).toEqual({
      input_source: 'sample_clip',
    });
    expect(sanitizeProperties('studio_download_clicked', { input_source: 'user_file' })).toEqual({
      input_source: 'user_file',
    });
    expect(sanitizeProperties('studio_download_clicked', { input_source: 'private.mov' })).toEqual({});
  });

  it('dispatches the same sanitized funnel payload to PostHog and GA', () => {
    const posthog = vi.fn();
    const ga = vi.fn();
    const safe = dispatchStudioEvent(
      'studio_export_succeeded',
      {
        output_duration: 3,
        output_fps: 10,
        output_resolution: 360,
        output_encoder: 'gifenc',
        captions_enabled: true,
        output_file_size_bucket: '0-5mb',
        filename: 'PRIVATE-family-video.mov',
        topText: 'SECRET CAPTION',
      },
      { posthog, ga },
    );

    expect(safe).toEqual({
      output_duration: 3,
      output_fps: 10,
      output_resolution: 360,
      output_encoder: 'gifenc',
      captions_enabled: true,
      output_file_size_bucket: '0-5mb',
    });
    expect(posthog).toHaveBeenCalledWith('studio_export_succeeded', safe);
    expect(ga).toHaveBeenCalledWith('studio_export_succeeded', safe);
    expect(JSON.stringify(posthog.mock.calls)).not.toMatch(/PRIVATE|SECRET/);
    expect(JSON.stringify(ga.mock.calls)).not.toMatch(/PRIVATE|SECRET/);
  });

  it('sends only the allowlisted converter placement to both analytics sinks', () => {
    const posthog = vi.fn();
    const ga = vi.fn();
    const safe = dispatchStudioEvent(
      'studio_entry_clicked',
      { entry_point: 'footer', href: 'https://ytgify.com/video-to-gif?private=secret' },
      { posthog, ga },
    );

    expect(safe).toEqual({ entry_point: 'footer' });
    expect(posthog).toHaveBeenCalledExactlyOnceWith('studio_entry_clicked', safe);
    expect(ga).toHaveBeenCalledExactlyOnceWith('studio_entry_clicked', safe);
    expect(sanitizeProperties('studio_entry_clicked', { entry_point: 'private.mov' })).toEqual({
      entry_point: 'unknown',
    });
  });

  it('coarsens source, media type, duration, and size values', () => {
    expect(studioSourceBucket('', 'ytgify.com')).toBe('direct');
    expect(studioSourceBucket('https://ytgify.com/blog?private=yes', 'ytgify.com')).toBe('internal');
    expect(studioSourceBucket('https://search.example/result?private=yes', 'ytgify.com')).toBe('external');
    expect(studioSourceBucket('not a url', 'ytgify.com')).toBe('unknown');
    expect(studioEntryPoint('?entry=home_hero')).toBe('home_hero');
    expect(studioEntryPoint('?entry=https%3A%2F%2Fprivate.example')).toBe('unknown');
    expect(studioEntryPoint('?entry=private_filename.mp4')).toBe('unknown');
    expect(studioEntryPoint('')).toBe('unknown');
    expect(studioFileTypeBucket('video/quicktime')).toBe('mov');
    expect(studioFileTypeBucket('private/caption')).toBe('other');
    expect(studioDurationBucket(45)).toBe('31-60s');
    expect(studioFileSizeBucket(30 * 1024 * 1024)).toBe('25-100mb');
  });

  it('is safe when analytics is unavailable during server rendering', () => {
    expect(() => trackStudioEvent('studio_page_view', { source_page: 'direct' })).not.toThrow();
  });
});
