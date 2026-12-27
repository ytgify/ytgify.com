'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { trackStudioEvent } from '@/lib/studio/analytics';
import type { StudioInputSource } from '@/lib/studio/analytics';

const sampleBase = '/samples/video-to-gif/tears-of-steel-sample';

function sampleFormat() {
  const webmSupported = document.createElement('video').canPlayType('video/webm; codecs="vp8"') !== '';
  return webmSupported
    ? { path: `${sampleBase}.webm`, name: 'tears-of-steel-sample.webm', type: 'video/webm' }
    : { path: `${sampleBase}.mp4`, name: 'tears-of-steel-sample.mp4', type: 'video/mp4' };
}

function useStudioSample(onFile: (file: File) => void) {
  const requestRef = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const cancel = useCallback(() => {
    requestRef.current?.abort();
    requestRef.current = null;
    setLoading(false);
    setError(false);
  }, []);

  useEffect(
    () => () => {
      requestRef.current?.abort();
      requestRef.current = null;
    },
    [],
  );

  const load = useCallback(async () => {
    if (requestRef.current) return;
    const request = new AbortController();
    requestRef.current = request;
    setLoading(true);
    setError(false);
    trackStudioEvent('studio_sample_selected');
    try {
      const sample = sampleFormat();
      const response = await fetch(sample.path, { signal: request.signal });
      if (!response.ok) throw new Error('sample_fetch_failed');
      const blob = await response.blob();
      if (requestRef.current !== request || request.signal.aborted) return;
      onFile(new File([blob], sample.name, { type: sample.type }));
    } catch {
      if (requestRef.current === request && !request.signal.aborted) {
        setError(true);
        trackStudioEvent('studio_sample_failed', { error_code: 'fetch_failed' });
      }
    } finally {
      if (requestRef.current === request) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }, [onFile]);

  return { load, cancel, loading, error };
}

export function useStudioFileActions(
  handleFile: (file: File, source?: StudioInputSource) => void,
  resetStudio: () => void,
) {
  const handleSampleFile = useCallback((file: File) => handleFile(file, 'sample_clip'), [handleFile]);
  const { cancel, load, loading, error } = useStudioSample(handleSampleFile);
  const handleUserFile = useCallback(
    (file: File) => {
      cancel();
      handleFile(file);
    },
    [cancel, handleFile],
  );
  const resetWithSample = useCallback(() => {
    cancel();
    resetStudio();
  }, [cancel, resetStudio]);

  return { handleUserFile, resetWithSample, loadSample: load, sampleLoading: loading, sampleError: error };
}
