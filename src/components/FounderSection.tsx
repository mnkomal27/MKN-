import { useState } from 'react';
import { motion } from 'motion/react';
import { FOUNDER_PORTRAIT_LOCAL } from '../lib/defaults';
import { isSafeHttpOrLocalUrl } from '../lib/firebase';
import type { SiteSettings } from '../types/mkn';

export function FounderSection({ settings }: { settings: SiteSettings }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [imgError, setImgError] = useState(false);

  const portraitSrc =
    !imgError && isSafeHttpOrLocalUrl(settings.founderPhotoUrl) && settings.founderPhotoUrl
      ? settings.founderPhotoUrl
      : FOUNDER_PORTRAIT_LOCAL;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 7, ry: px * 7 });
  };

  return (
    <section
      id="founder"
      className="relative bg-[#050505] border-t border-white/10 py-24 sm:py-32 overflow-hidden"
    >
      {/* Subtle violet ambient glow behind portrait */}
      <div
        className="absolute left-0 top-1/2 -translate-y-1/2 w-[520px] h-[520px] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(139, 92, 246, 0.14) 0%, rgba(5, 5, 5, 0) 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
          {/* Portrait Column */}
          <div className="lg:col-span-5 flex items-center">
            <div
              onPointerMove={handlePointerMove}
              onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
              style={{
                transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
              className="relative w-full aspect-[4/5] max-h-[560px] rounded-2xl overflow-hidden bg-[#101014] border border-white/15 shadow-2xl transition-transform duration-200 ease-out"
            >
              <img
                src={portraitSrc}
                alt={`${settings.founderName} — ${settings.founderRole} at MKN`}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover object-top"
              />
              <div
                className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(to top, rgba(5, 5, 5, 0.92) 0%, rgba(5, 5, 5, 0) 100%)',
                }}
              />
              <div className="absolute bottom-5 left-6 right-6">
                <p className="font-display text-lg font-semibold text-white">
                  {settings.founderName}
                </p>
                <p className="text-xs text-[#DDD6FE]">{settings.founderRole} · MKN</p>
              </div>
            </div>
          </div>

          {/* Editorial Copy Column */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="text-xs font-medium tracking-wider text-[#A855F7] mb-3">
                Leadership
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-tight text-white mb-6 [text-wrap:balance]">
                MEET THE MIND BEHIND MKN
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-sm text-[#A1A1AA] mb-8 pb-6 border-b border-white/10">
                <span className="font-semibold text-white">{settings.founderName}</span>
                <span aria-hidden="true">·</span>
                <span>{settings.founderRole}</span>
                <span aria-hidden="true">·</span>
                <span>MKN</span>
              </div>

              <p className="text-base sm:text-lg text-[#E4E4E7] leading-relaxed mb-10 max-w-2xl">
                {settings.founderIntro}
              </p>

              <blockquote className="bg-[#101014] border border-white/10 rounded-2xl p-6 sm:p-8 max-w-2xl">
                <p className="font-display text-lg sm:text-xl font-medium text-white leading-snug mb-3">
                  “{settings.founderQuote}”
                </p>
                <footer className="text-xs text-[#A855F7]">
                  {settings.founderName}, Founder of MKN
                </footer>
              </blockquote>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
