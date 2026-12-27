import {
  studioDurationBucket,
  studioFileSizeBucket,
  studioFileTypeBucket,
  trackStudioEvent,
  type StudioInputSource,
} from '@/lib/studio/analytics';
import type { StudioError, StudioVideoMetadata } from '@/lib/studio/types';

export function trackStudioFileStarted(file: File, source: StudioInputSource) {
  if (source === 'sample_clip') return;
  trackStudioEvent('studio_upload_started', {
    file_type: studioFileTypeBucket(file.type),
    file_size_bucket: studioFileSizeBucket(file.size),
  });
}

export function trackStudioFileLoaded(metadata: StudioVideoMetadata, source: StudioInputSource) {
  trackStudioEvent(source === 'sample_clip' ? 'studio_sample_loaded' : 'studio_upload_loaded', {
    file_type: studioFileTypeBucket(metadata.type),
    source_duration_bucket: studioDurationBucket(metadata.duration),
  });
}

export function trackStudioFileFailed(
  code: StudioError['code'] | 'fetch_failed',
  type: string,
  source: StudioInputSource,
) {
  trackStudioEvent(source === 'sample_clip' ? 'studio_sample_failed' : 'studio_upload_failed', {
    error_code: code,
    file_type: studioFileTypeBucket(type),
  });
}
