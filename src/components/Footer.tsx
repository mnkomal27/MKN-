import { isSafeHttpOrLocalUrl } from '../lib/firebase';
import type { SiteSettings } from '../types/mkn';

interface FooterProps {
  settings: SiteSettings;
  onScrollTo: (sectionId: string) => void;
  onOpenAdmin: () => void;
}

const QUICK_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'founder', label: 'Founder' },
  { id: 'contact', label: 'Contact' },
] as const;

export function Footer({ settings, onScrollTo, onOpenAdmin }: FooterProps) {
  const cleanDigits = settings.whatsappNumber.replace(/\D/g, '');
  const whatsappDigits =
    cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits || '918296564256';
  const whatsappHref = `https://wa.me/${whatsappDigits}`;
  const safeInstagram = isSafeHttpOrLocalUrl(settings.instagramUrl) ? settings.instagramUrl : '';
  const safeLinkedin = isSafeHttpOrLocalUrl(settings.linkedinUrl) ? settings.linkedinUrl : '';
  const safeYoutube = isSafeHttpOrLocalUrl(settings.youtubeUrl) ? settings.youtubeUrl : '';

  return (
    <footer className="bg-[#050505] border-t border-white/10 py-14 sm:py-16">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-bold text-white mb-2">MKN</p>
            <p className="text-sm text-[#A1A1AA] max-w-sm leading-relaxed">
              “{settings.tagline}”
            </p>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-medium text-white mb-4">Quick Links</p>
            <nav aria-label="Footer Navigation" className="grid grid-cols-2 gap-y-2.5 gap-x-6 text-sm">
              {QUICK_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onScrollTo(link.id);
                  }}
                  className="text-[#A1A1AA] hover:text-white transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="text-xs font-medium text-white mb-4">Contact & Channels</p>
            <p>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-tabular text-[#A1A1AA] hover:text-white transition-colors"
              >
                {settings.whatsappNumber}
              </a>
            </p>
            <p>
              <a
                href={`mailto:${settings.email}`}
                className="text-[#A1A1AA] hover:text-white transition-colors"
              >
                {settings.email}
              </a>
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#A855F7] hover:text-white transition-colors"
              >
                WhatsApp
              </a>
              {safeInstagram && (
                <a
                  href={safeInstagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#A855F7] hover:text-white transition-colors"
                >
                  Instagram
                </a>
              )}
              {safeLinkedin && (
                <a
                  href={safeLinkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#A855F7] hover:text-white transition-colors"
                >
                  LinkedIn
                </a>
              )}
              {safeYoutube && (
                <a
                  href={safeYoutube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#A855F7] hover:text-white transition-colors"
                >
                  YouTube
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A1A1AA]">
          <p>© 2026 MKN. All Rights Reserved.</p>
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              onOpenAdmin();
            }}
            className="text-[#A1A1AA] hover:text-white transition-colors"
          >
            Admin Console
          </a>
        </div>
      </div>
    </footer>
  );
}
