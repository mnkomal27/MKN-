import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { SERVICE_OFFERINGS, type ServiceOffering } from '../lib/defaults';
import type { EnquiryService } from '../types/mkn';

function ServiceCard({
  service,
  onSelectService,
}: {
  service: ServiceOffering;
  onSelectService: (serviceName: EnquiryService) => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 6, ry: px * 6 });
  };

  const mapServiceToEnquiry = (id: string): EnquiryService => {
    switch (id) {
      case 'website-development':
        return 'Website Development';
      case 'ai-video-creation':
        return 'AI Video Creation';
      case 'video-editing-motion':
        return 'Video Editing & Motion Graphics';
      case 'social-media-management':
        return 'Social Media Management';
      default:
        return 'Full Digital Brand Package';
    }
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className="group bg-[#101014] border border-white/10 hover:border-[#8B5CF6]/55 rounded-2xl overflow-hidden transition-transform duration-200 ease-out flex flex-col"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#050505]">
        {!imgFailed ? (
          <img
            src={service.imageUrl}
            alt={service.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#8B5CF6]/20 to-[#101014] p-6">
            <span className="font-display text-lg font-semibold text-white">
              {service.title}
            </span>
          </div>
        )}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(16,16,20,0.96) 0%, rgba(16,16,20,0.25) 55%, rgba(16,16,20,0) 100%)',
          }}
        />
        <span className="absolute top-4 left-4 font-mono-tabular text-xs font-medium text-[#DDD6FE]">
          {service.index}
        </span>
      </div>

      <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
        <div>
          <h3 className="font-display text-xl font-semibold text-white mb-2">
            {service.title}
          </h3>
          <p className="text-sm text-[#A1A1AA] leading-relaxed mb-5">{service.summary}</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#E4E4E7]">
            {service.deliverables.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-[#A855F7] shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <button
          type="button"
          onClick={() => onSelectService(mapServiceToEnquiry(service.id))}
          className="inline-flex items-center justify-between w-full pt-4 border-t border-white/10 text-sm font-medium text-white hover:text-[#A855F7] transition-colors cursor-pointer"
        >
          <span>Request {service.title}</span>
          <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </div>
    </div>
  );
}

export function ServicesSection({
  onSelectService,
}: {
  onSelectService: (serviceName: EnquiryService) => void;
}) {
  return (
    <section id="services" className="bg-[#050505] border-t border-white/10 py-24 sm:py-28">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-14">
          <p className="text-xs font-medium tracking-wider text-[#A855F7] mb-3">
            Services
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mb-4 [text-wrap:balance]">
            Four Core Capabilities. Engineered for Brand Growth.
          </h2>
          <p className="text-base text-[#A1A1AA] leading-relaxed">
            From interactive business websites to AI commercials and high-retention reels, MKN
            delivers end-to-end digital execution.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {SERVICE_OFFERINGS.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              onSelectService={onSelectService}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
