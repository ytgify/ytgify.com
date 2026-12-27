import { WizardProgress } from './WizardFrame';

export function MobileUploadExtras({
  onSample,
  sampleLoading,
  sampleError,
}: {
  onSample: () => void;
  sampleLoading: boolean;
  sampleError: boolean;
}) {
  return (
    <div className="w-full sm:hidden">
      <div className="mt-4 rounded-xl border border-gray-800 bg-gray-950/60 p-2">
        <WizardProgress currentStep="upload" mobileLabels />
      </div>
      <button
        type="button"
        onClick={onSample}
        disabled={sampleLoading}
        className="mt-4 min-h-11 w-full rounded-xl border border-gray-600 bg-white/5 px-3 text-sm font-semibold text-white transition-colors hover:border-gray-400 disabled:cursor-wait disabled:opacity-70"
      >
        {sampleLoading ? 'Loading sample…' : 'No video handy? Try a sample →'}
      </button>
      <p className="mt-2 text-xs text-gray-400">
        Sample: Tears of Steel © Blender Foundation ·{' '}
        <a
          href="https://creativecommons.org/licenses/by/3.0/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#9ff3ea] underline underline-offset-2 hover:text-white"
        >
          CC BY 3.0
        </a>
      </p>
      {sampleError ? (
        <p role="alert" className="mt-2 text-sm text-rose-300">
          The sample could not load. Try again or choose your own video.
        </p>
      ) : null}
      <details className="mt-4 border-t border-gray-800 pt-3 text-left text-xs text-gray-400">
        <summary className="min-h-8 cursor-pointer font-semibold text-gray-300 focus-visible:outline-2 focus-visible:outline-[#4fd1c5]">
          Codec tips and file help
        </summary>
        <p className="mt-1 leading-5">
          Use media you own. Codec support varies by browser; H.264 MP4 or WebM works best.
        </p>
      </details>
    </div>
  );
}
