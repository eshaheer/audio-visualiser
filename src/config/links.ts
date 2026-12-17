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
    handle: 'github.com/YOUR_USERNAME',
    url: 'https://github.com/YOUR_USERNAME',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handle: 'youtube.com/@YOUR_CHANNEL',
    url: 'https://youtube.com/@YOUR_CHANNEL',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@YOUR_HANDLE',
    url: 'https://instagram.com/YOUR_HANDLE',
  },
  {
    id: 'twitter',
    label: 'X / Twitter',
    handle: '@YOUR_HANDLE',
    url: 'https://x.com/YOUR_HANDLE',
  },
  {
    id: 'discord',
    label: 'Discord',
    handle: 'Join Community',
    url: 'https://discord.gg/YOUR_INVITE',
  },
];
