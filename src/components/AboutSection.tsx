import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const PILLARS = [
  {
    index: '01',
    title: 'Creative thinking',
    detail: 'Distinctive visual direction shaped around your brand rather than recycled templates.',
  },
  {
    index: '02',
    title: 'Modern technology',
    detail: 'Interactive 3D web engineering, responsive architecture, and AI-assisted media production.',
  },
  {
    index: '03',
    title: 'Business-focused solutions',
    detail: 'Every website and film is structured to earn trust and convert visitors into paying clients.',
  },
  {
    index: '04',
    title: 'Custom digital experiences',
    detail: 'Tailored web platforms, AI commercials, automotive reels, and cohesive brand systems.',
  },
  {
    index: '05',
    title: 'Professional execution',
    detail: 'Disciplined delivery from initial discovery through production launch and ongoing support.',
  },
];

export function AboutSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('.about-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative bg-[#050505] border-t border-white/10"
    >
      {/* Subtle section marquee divider */}
      <div className="border-b border-white/10 py-3.5 overflow-hidden bg-[#101014]/60">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-6 text-xs tracking-wider text-[#A1A1AA] overflow-x-auto no-scrollbar whitespace-nowrap">
          <span>MKN — WE CREATE. WE INNOVATE. WE BUILD DIGITAL EXPERIENCES.</span>
          <span aria-hidden="true" className="text-[#8B5CF6]">·</span>
          <span>CREATIVE DIGITAL SOLUTIONS AGENCY</span>
          <span aria-hidden="true" className="text-[#8B5CF6]">·</span>
          <span>FOUNDED BY KOMAL MN</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 sm:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          <div className="lg:col-span-5 about-reveal">
            <p className="text-xs font-medium tracking-wider text-[#A855F7] mb-3">
              About MKN
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-tight text-white mb-6 [text-wrap:balance]">
              WE TURN IDEAS INTO IMPACT.
            </h2>
            <p className="text-base text-[#A1A1AA] leading-relaxed">
              MKN is a creative digital solutions brand focused on helping businesses establish a
              strong online presence. We combine modern web development, creative design, AI video
              production and social media strategies to create meaningful digital experiences.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-white/10 border-t border-b border-white/10">
            {PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className="about-reveal py-5 sm:py-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline"
              >
                <div className="sm:col-span-5 flex items-baseline gap-3">
                  <span className="font-mono-tabular text-xs text-[#A855F7]">
                    {pillar.index}.
                  </span>
                  <h3 className="font-display text-lg font-semibold text-white">
                    {pillar.title}
                  </h3>
                </div>
                <p className="sm:col-span-7 text-sm text-[#A1A1AA] leading-relaxed">
                  {pillar.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
