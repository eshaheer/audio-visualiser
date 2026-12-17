/**
 * Centralized Branding, Donation & Social Links Configuration
 * -----------------------------------------------------------
 * Update the placeholder values below with your real details.
 * Security note: Keep only public URLs and handles here.
 * Never store bank account numbers, IBANs, CNICs, or API secrets.
 */

export const SITE_CONFIG = {
  // Paste your studio / website name here:
  siteName: 'WarmTone Studio',
  tagline: 'Handcrafted audio-to-video bench. 100% free, zero paywalls.',
  creatorName: 'Electrical Shaheer',
};

export const DONATION_CONFIG = {
  // International (Cards / Apple Pay / Google Pay) via Gumroad overlay:
  gumroadUrl: 'https://YOUR_USERNAME.gumroad.com/l/coffee',

  // Pakistan Local (Raast / JazzCash / EasyPaisa / Bank) via SadaPay link:
  sadapayUrl: 'https://sadapay.me/@YOUR_HANDLE',
  sadapayHandle: '@YOUR_HANDLE',
};

export interface SocialLinkItem {
  id: 'github' | 'youtube' | 'instagram' | 'twitter' | 'discord';
  label: string;
  handle: string;
  url: string;
}

export const SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'github',
    label: 'GitHub',
    handle: 'eshaheer/audio-visualiser',
    url: 'https://github.com/eshaheer/audio-visualiser',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@mshaheersiddiqui',
    url: 'https://www.instagram.com/mshaheersiddiqui',
  },
];
