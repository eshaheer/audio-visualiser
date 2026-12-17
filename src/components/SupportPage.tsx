import React, { useState } from 'react';
import {
  Heart,
  ArrowLeft,
  Globe,
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DONATION_CONFIG, SITE_CONFIG } from '../config/links';
import { SocialLinksBar } from './SocialLinksBar';

interface SupportPageProps {
  onBackToStudio: () => void;
}

export const SupportPage: React.FC<SupportPageProps> = ({ onBackToStudio }) => {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  const handleCopyHandle = async () => {
    try {
      await navigator.clipboard.writeText(DONATION_CONFIG.sadapayHandle);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
    setTimeout(() => setCopyStatus('idle'), 2200);
  };

  return (
    <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8">
      {/* Top Return Action */}
      <div>
        <button
          type="button"
          onClick={onBackToStudio}
          className="tactile-btn inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl border border-[#f3ede2]/15 bg-[#1b1714] hover:bg-[#26201c] text-sm font-medium text-[#f3ede2] cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Studio Workbench</span>
        </button>
      </div>

      {/* Hero Card */}
      <section className="workbench-panel rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full workbench-well text-xs font-mono-tech text-[#e5a94e]">
          <Heart size={13} aria-hidden="true" />
          <span>100% Free · Creator-Supported</span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#f3ede2] tracking-tight">
          Support {SITE_CONFIG.siteName}
        </h1>

        <p className="text-sm sm:text-base text-[#d6cbb9] leading-relaxed max-w-2xl">
          Every visualizer theme, aspect ratio export, and watermark toggle here is completely free
          for musicians, podcasters, and bedroom producers—no accounts, no subscriptions, and no
          paywalls. Your audio stays on your own device and renders directly in your browser.
        </p>

        <p className="text-sm text-[#b4a897] leading-relaxed max-w-2xl">
          If this tool saved you time on a release, reel, or live set and you&apos;d like to buy me
          a coffee, tips below go directly toward keeping this workbench open and maintained.
        </p>
      </section>

      {/* Dual-Region Tip Jar */}
      <section aria-labelledby="tip-options-heading" className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 id="tip-options-heading" className="font-display text-2xl text-[#f3ede2]">
            Choose a Tip Method
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono-tech text-[#6ea87a]">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Zero accounts required · External secure checkout</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Option 1: International (Gumroad Overlay) */}
          <article className="workbench-panel rounded-2xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="w-11 h-11 rounded-xl workbench-well flex items-center justify-center text-[#e5a94e]">
                  <Globe size={20} aria-hidden="true" />
                </span>
                <span className="text-[11px] font-mono-tech uppercase px-2.5 py-1 rounded-md workbench-well text-[#d6cbb9]">
                  International
                </span>
              </div>
              <h3 className="font-display text-xl font-semibold text-[#f3ede2]">
                Cards / Apple Pay / Google Pay
              </h3>
              <p className="text-sm text-[#b4a897] leading-relaxed">
                Opens a quick Gumroad tip jar overlay supporting international credit/debit cards,
                Apple Pay, and Google Pay.
              </p>
            </div>

            <div className="space-y-2 pt-2">
              <a
                href={DONATION_CONFIG.gumroadUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-gumroad-overlay-checkout="true"
                className="tactile-btn w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#d97736] hover:bg-[#e58444] text-[#14110f] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Sparkles size={16} aria-hidden="true" />
                <span>Send a Tip via Gumroad</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <p className="text-[11px] font-mono-tech text-[#9c8f7e] text-center">
                Opens securely via Gumroad
              </p>
            </div>
          </article>

          {/* Option 2: Pakistan Local (SadaPay / Raast / JazzCash / EasyPaisa) */}
          <article className="workbench-panel rounded-2xl p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="w-11 h-11 rounded-xl workbench-well flex items-center justify-center text-[#6ea87a]">
                  <Smartphone size={20} aria-hidden="true" />
                </span>
                <span className="text-[11px] font-mono-tech uppercase px-2.5 py-1 rounded-md workbench-well text-[#d6cbb9]">
                  Pakistan Local
                </span>
              </div>
              <h3 className="font-display text-xl font-semibold text-[#f3ede2]">
                Raast / JazzCash / EasyPaisa / Bank
              </h3>
              <p className="text-sm text-[#b4a897] leading-relaxed">
                Send from any Pakistani bank app, Raast ID, JazzCash, or EasyPaisa directly via my
                public SadaPay link—or copy the handle below.
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-2 workbench-well rounded-xl p-1.5 pl-3.5">
                <span className="text-xs font-mono-tech text-[#f3ede2] flex-1 truncate">
                  {DONATION_CONFIG.sadapayHandle}
                </span>
                <button
                  type="button"
                  onClick={handleCopyHandle}
                  className="tactile-btn min-h-[44px] px-3.5 rounded-lg bg-[#26201c] hover:bg-[#312924] border border-[#f3ede2]/12 text-xs font-semibold text-[#f3ede2] flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  {copyStatus === 'copied' ? (
                    <>
                      <Check size={14} className="text-[#6ea87a]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} className="text-[#e5a94e]" aria-hidden="true" />
                      <span>Copy Handle</span>
                    </>
                  )}
                </button>
              </div>
              <span role="status" className="visually-hidden">
                {copyStatus === 'copied'
                  ? 'SadaPay handle copied to clipboard'
                  : copyStatus === 'failed'
                    ? 'Copy failed'
                    : ''}
              </span>

              <a
                href={DONATION_CONFIG.sadapayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#26201c] hover:bg-[#302823] border border-[#6ea87a]/45 text-[#f3ede2] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <span>Open SadaPay Tip Link</span>
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </article>
        </div>
      </section>

      {/* Connect & Socials */}
      <section aria-labelledby="socials-heading" className="workbench-panel rounded-2xl p-6 space-y-4">
        <div>
          <h2 id="socials-heading" className="font-display text-xl text-[#f3ede2]">
            Follow & Share What You Make
          </h2>
          <p className="text-sm text-[#9c8f7e] mt-1">
            Built by {SITE_CONFIG.creatorName}. Tag your exports or drop feature ideas anytime.
          </p>
        </div>
        <SocialLinksBar variant="cards" />
      </section>
    </main>
  );
};
