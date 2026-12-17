import React from 'react';
import { MessageSquare } from 'lucide-react';
import { SOCIAL_LINKS } from '../config/links';
import type { SocialLinkItem } from '../config/links';

interface SocialLinksBarProps {
  variant?: 'compact' | 'cards';
}

const iconForSocial = (id: SocialLinkItem['id']) => {
  switch (id) {
    case 'github':
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.89 1.57 2.34 1.12 2.91.85.09-.66.35-1.12.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.35 9.35 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.6.69.49A10.24 10.24 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46A2.75 2.75 0 0 0 2.42 7.19C1.96 8.91 1.96 12.5 1.96 12.5s0 3.59.46 5.31a2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95c.46-1.72.46-5.31.46-5.31s0-3.59-.46-5.31ZM9.98 15.8V9.2l5.71 3.3-5.71 3.3Z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="18" height="18" x="3" y="3" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'twitter':
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
        </svg>
      );
    case 'discord':
      return <MessageSquare size={16} aria-hidden="true" />;
  }
};

export const SocialLinksBar: React.FC<SocialLinksBarProps> = ({ variant = 'compact' }) => {
  if (variant === 'cards') {
    return (
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {SOCIAL_LINKS.map((item) => (
          <li key={item.id}>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn workbench-card hover:border-[#e5a94e]/45 hover:bg-[#2a241f] rounded-xl px-4 py-3 min-h-[52px] flex items-center gap-3 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-lg workbench-well flex items-center justify-center text-[#e5a94e] shrink-0">
                {iconForSocial(item.id)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[#f3ede2]">{item.label}</span>
                <span className="block text-xs font-mono-tech text-[#9c8f7e] truncate">{item.handle}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <nav aria-label="Creator social links">
      <ul className="flex flex-wrap items-center gap-1.5">
        {SOCIAL_LINKS.map((item) => (
          <li key={item.id}>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${item.label} (${item.handle})`}
              className="tactile-btn inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg border border-[#f3ede2]/10 bg-[#1b1714] hover:bg-[#26201c] hover:border-[#e5a94e]/40 text-xs font-medium text-[#d6cbb9] hover:text-[#f3ede2]"
            >
              <span className="text-[#e5a94e]">{iconForSocial(item.id)}</span>
              <span>{item.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};
