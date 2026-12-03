import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { PROCESS_STEPS } from '../lib/defaults';

gsap.registerPlugin(ScrollTrigger);

export function ProcessSection() {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('.process-card', {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.1,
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
      id="process"
      ref={sectionRef}
      className="bg-[#050505] border-t border-white/10 py-24 sm:py-28"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-medium tracking-wider text-[#A855F7] mb-3">
            Our Creative Process
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mb-4 [text-wrap:balance]">
            Four Structured Phases from Concept to Launch
          </h2>
          <p className="text-base text-[#A1A1AA] leading-relaxed">
            A clear, accountable workflow designed for speed, precision, and measurable brand
            impact.
          </p>
        </div>

        <div className="relative">
          {/* Connecting progression rule on desktop */}
          <div
            className="hidden lg:block absolute top-11 left-0 right-0 h-px bg-gradient-to-r from-[#8B5CF6]/60 via-[#A855F7]/30 to-white/10"
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROCESS_STEPS.map((step) => (
              <div
                key={step.number}
                className="process-card relative bg-[#101014] border border-white/10 hover:border-[#8B5CF6]/55 rounded-2xl p-6 sm:p-7 transition-all duration-200 hover:-translate-y-1"
              >
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#050505] border border-[#8B5CF6]/40 font-mono-tabular text-sm font-semibold text-[#DDD6FE] mb-6">
                  {step.number}
                </div>
                <h3 className="font-display text-xl font-bold text-white mb-2.5">
                  {step.title}
                </h3>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
