import { X } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#FAF8F4] rounded-2xl border border-[#E6DFD3] shadow-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#6B655D]">Editorial Guide</p>
            <h2
              id="about-modal-title"
              className="font-display text-2xl font-semibold text-[#1C1917] mt-0.5"
            >
              About Munich Café Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="w-9 h-9 rounded-lg border border-[#E2DACD] bg-white hover:bg-[#F1ECE3] flex items-center justify-center text-[#1C1917] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-3 text-sm leading-relaxed text-[#4B443E]">
          <p>
            Munich Café Guide helps locals and visitors explore specialty roasteries, historic coffeehouses, and neighborhood bakeries across Munich’s distinct Stadtteile—from Maxvorstadt and Schwabing to Glockenbachviertel and Haidhausen.
          </p>
          <p>
            Every café listing, opening status, rating, price indicator, and gallery photo is retrieved live from Google Maps Platform and Google Places.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E6DFD3] p-4 space-y-2 text-xs text-[#5C544D]">
          <div className="font-semibold text-[#1C1917]">Price Tiers</div>
          <p>€ — Inexpensive espresso bars &amp; takeaway bakeries (typically €4–€9)</p>
          <p>€€ — Moderate sit-down cafés &amp; specialty roasters (typically €9–€18)</p>
          <p>€€€ — Upscale brunch salons &amp; historic grand cafés (€18+)</p>
        </div>

        <div className="pt-2 border-t border-[#E6DFD3] text-xs text-[#6B655D] leading-relaxed">
          This application integrates Google Maps features and is subject to the{' '}
          <a
            href="https://maps.google.com/help/terms_maps/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-[#1C1917]"
          >
            Google Maps / Google Earth Additional Terms of Service
          </a>{' '}
          and the{' '}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-[#1C1917]"
          >
            Google Privacy Policy
          </a>
          .
        </div>
      </div>
    </div>
  );
}
