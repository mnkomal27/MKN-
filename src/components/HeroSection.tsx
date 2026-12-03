import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowRight } from 'lucide-react';
import { HeroScene3D } from './three/HeroScene3D';

interface HeroSectionProps {
  tagline: string;
  onExploreWork: () => void;
  onStartProject: () => void;
}

function MagneticButton({
  children,
  onClick,
  variant = 'primary',
}: {
  children: React.ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary';
}) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.16;
    setOffset({ x: dx, y: dy });
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 280, damping: 20, mass: 0.4 }}
      className={
        variant === 'primary'
          ? 'inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer'
          : 'inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#101014] hover:bg-[#191922] border border-white/15 hover:border-[#8B5CF6]/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      }
    >
      {children}
    </motion.button>
  );
}

export function HeroSection({
  tagline,
  onExploreWork,
  onStartProject,
}: HeroSectionProps) {
  return (
    <section
      id="home"
      className="relative min-h-[88vh] lg:min-h-screen flex items-center pt-24 pb-16 overflow-hidden bg-[#050505]"
    >
      <HeroScene3D />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 w-full">
        <div className="max-w-2xl">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="text-sm font-medium text-[#A855F7] tracking-wide mb-5"
          >
            MKN · Creative Digital Solutions Agency — {tagline}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-4xl sm:text-5xl lg:text-[3.65rem] font-bold tracking-tight leading-[1.06] text-white mb-6 [text-wrap:balance]"
          >
            WE DON’T JUST BUILD WEBSITES. WE CREATE{' '}
            <span className="text-[#A855F7]">DIGITAL EXPERIENCES.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="text-base sm:text-lg text-[#A1A1AA] leading-relaxed max-w-xl mb-9"
          >
            Creative websites, AI-powered videos and digital experiences that help ambitious
            businesses stand out.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center gap-4"
          >
            <MagneticButton onClick={onExploreWork} variant="primary">
              <span>Explore Our Work</span>
              <ArrowDownRight className="w-4 h-4" />
            </MagneticButton>
            <MagneticButton onClick={onStartProject} variant="secondary">
              <span>Let’s Build Something</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.36 }}
            className="mt-12 pt-8 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#A1A1AA]"
          >
            <span>Website Development</span>
            <span aria-hidden="true">·</span>
            <span>AI Video Creation</span>
            <span aria-hidden="true">·</span>
            <span>Motion Graphics</span>
            <span aria-hidden="true">·</span>
            <span>Social Media Branding</span>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
