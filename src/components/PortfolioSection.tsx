import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ExternalLink, Film, Play, Plus, X } from 'lucide-react';
import { isSafeHttpOrLocalUrl } from '../lib/firebase';
import { PROJECT_CATEGORIES, type ProjectCategory, type ProjectRecord } from '../types/mkn';

interface PortfolioSectionProps {
  projects: ProjectRecord[];
  loading: boolean;
  onOpenAdmin: () => void;
  onStartProject: () => void;
}

function ProjectMediaCover({
  src,
  alt,
  title,
}: {
  src: string;
  alt: string;
  title: string;
}) {
  const [failed, setFailed] = useState(false);
  const safeSrc = isSafeHttpOrLocalUrl(src) ? src : '';

  if (!safeSrc || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#8B5CF6]/20 via-[#101014] to-[#050505] p-8 text-center">
        <span className="font-display text-2xl font-bold text-white mb-1">{title}</span>
        <span className="text-xs text-[#A1A1AA]">MKN Digital Showcase</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
}

function ProjectCard({
  project,
  index,
  onInspect,
}: {
  project: ProjectRecord;
  index: number;
  onInspect: (project: ProjectRecord) => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const safeLiveUrl = isSafeHttpOrLocalUrl(project.liveUrl) ? project.liveUrl : '';

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 4.5, ry: px * 4.5 });
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
      style={{
        transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
      className="group bg-[#101014] border border-white/10 hover:border-[#8B5CF6]/60 rounded-2xl overflow-hidden flex flex-col transition-colors duration-200"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onInspect(project)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onInspect(project);
          }
        }}
        className="relative aspect-[4/3] overflow-hidden bg-[#050505] cursor-pointer"
      >
        <ProjectMediaCover
          src={project.thumbnailUrl}
          alt={project.title}
          title={project.title}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, rgba(16,16,20,0.9) 0%, rgba(16,16,20,0.15) 55%, rgba(16,16,20,0) 100%)',
          }}
        />
        <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-[#E4E4E7]">
          <span className="font-mono-tabular text-[#DDD6FE]">
            Project {String(index + 1).padStart(2, '0')}
            {project.featured ? ' · Featured' : ''}
          </span>
          {project.videoUrl && (
            <span className="inline-flex items-center gap-1.5 text-white">
              <Play className="w-3.5 h-3.5 text-[#A855F7]" />
              <span>Video Preview</span>
            </span>
          )}
        </div>
      </div>

      <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
        <div>
          <p className="text-xs text-[#A855F7] font-medium mb-2">{project.category}</p>
          <h3 className="font-display text-2xl font-bold text-white mb-3">
            {project.title}
          </h3>
          <p className="text-sm text-[#A1A1AA] leading-relaxed mb-4">
            {project.description}
          </p>
          {project.technologies.length > 0 && (
            <p className="text-xs text-[#A1A1AA]/90">
              {project.technologies.join(' · ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/10">
          {safeLiveUrl && (
            <a
              href={safeLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Visit Live Website</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          <button
            type="button"
            onClick={() => onInspect(project)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#050505] hover:bg-white/5 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Project Details</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export function PortfolioSection({
  projects,
  loading,
  onOpenAdmin,
  onStartProject,
}: PortfolioSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | ProjectCategory>('All');
  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);
  const [activeGalleryUrl, setActiveGalleryUrl] = useState<string>('');

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [projects, activeCategory]);

  const openModal = (project: ProjectRecord) => {
    setSelectedProject(project);
    setActiveGalleryUrl(project.thumbnailUrl || project.galleryUrls[0] || '');
  };

  return (
    <section id="portfolio" className="bg-[#050505] border-t border-white/10 py-24 sm:py-28">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#A855F7] mb-3">
              Featured Work
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mb-4 [text-wrap:balance]">
              Selected Digital Releases
            </h2>
            <p className="text-base text-[#A1A1AA] leading-relaxed">
              Live websites, AI video productions, and digital brand launches managed directly
              through MKN’s studio platform.
            </p>
          </div>

          {/* Interactive category filter bar */}
          <div
            role="tablist"
            aria-label="Filter portfolio by category"
            className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#101014] border border-white/10 rounded-xl"
          >
            {(['All', ...PROJECT_CATEGORIES] as const).map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/5'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="bg-[#101014] border border-white/10 rounded-2xl h-[460px] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((project, idx) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  index={idx}
                  onInspect={openModal}
                />
              ))}
            </AnimatePresence>

            {/* Project 02 Open Showcase Slot when fewer than 2 published projects exist */}
            {activeCategory === 'All' && filteredProjects.length < 2 && (
              <article className="bg-[#101014]/65 border border-dashed border-white/20 rounded-2xl p-8 sm:p-10 flex flex-col justify-between gap-8 min-h-[420px]">
                <div>
                  <p className="font-mono-tabular text-xs text-[#A855F7] mb-3">
                    Project 02 · Open Showcase Slot
                  </p>
                  <h3 className="font-display text-2xl font-bold text-white mb-3">
                    Ready for Next Featured Release
                  </h3>
                  <p className="text-sm text-[#A1A1AA] leading-relaxed max-w-md">
                    This portfolio slot is dynamically connected to Cloud Firestore. Publish a new
                    website, AI video commercial, or social branding case study from the MKN Admin
                    Dashboard and it will appear here immediately.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-6 border-t border-white/10">
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Project in Admin</span>
                  </button>
                  <button
                    type="button"
                    onClick={onStartProject}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#A1A1AA] hover:text-white border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Book This Slot</span>
                  </button>
                </div>
              </article>
            )}

            {activeCategory !== 'All' && filteredProjects.length === 0 && (
              <div className="lg:col-span-2 bg-[#101014] border border-white/10 rounded-2xl p-10 text-center">
                <p className="text-base font-medium text-white mb-2">
                  No published projects in {activeCategory} yet
                </p>
                <p className="text-sm text-[#A1A1AA] mb-5">
                  Publish a {activeCategory.toLowerCase()} case study from the Admin Dashboard or
                  view all work.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveCategory('All')}
                  className="px-5 py-2.5 text-sm font-medium bg-[#8B5CF6] hover:bg-[#A855F7] text-white rounded-lg transition-colors cursor-pointer"
                >
                  View All Projects
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Project Detail Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
            onClick={() => setSelectedProject(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#101014] border border-white/15 rounded-2xl overflow-hidden my-auto"
            >
              <button
                type="button"
                aria-label="Close project details"
                onClick={() => setSelectedProject(null)}
                className="absolute top-4 right-4 z-10 w-10 h-10 rounded-lg bg-[#050505]/90 border border-white/15 text-white hover:border-[#8B5CF6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="aspect-[16/9] bg-[#050505] overflow-hidden">
                {selectedProject.videoUrl && isSafeHttpOrLocalUrl(selectedProject.videoUrl) ? (
                  <video
                    src={selectedProject.videoUrl}
                    controls
                    playsInline
                    poster={selectedProject.thumbnailUrl || undefined}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ProjectMediaCover
                    src={activeGalleryUrl || selectedProject.thumbnailUrl}
                    alt={selectedProject.title}
                    title={selectedProject.title}
                  />
                )}
              </div>

              {selectedProject.galleryUrls.length > 1 && (
                <div className="px-6 pt-4 flex items-center gap-3 overflow-x-auto">
                  {selectedProject.galleryUrls.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActiveGalleryUrl(url)}
                      className={`w-20 h-14 rounded-lg overflow-hidden border transition-colors shrink-0 cursor-pointer ${
                        activeGalleryUrl === url ? 'border-[#8B5CF6]' : 'border-white/10'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`${selectedProject.title} view ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#A855F7] font-medium mb-2">
                  <span>{selectedProject.category}</span>
                  {selectedProject.videoUrl && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#A1A1AA]">
                        <Film className="w-3.5 h-3.5" /> Video Included
                      </span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mb-4">
                  {selectedProject.title}
                </h3>
                <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed mb-6">
                  {selectedProject.description}
                </p>

                {selectedProject.technologies.length > 0 && (
                  <div className="mb-6 pb-6 border-b border-white/10">
                    <p className="text-xs text-[#A1A1AA] mb-1.5">Stack & Capabilities</p>
                    <p className="text-sm text-white">
                      {selectedProject.technologies.join(' · ')}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  {selectedProject.liveUrl &&
                    isSafeHttpOrLocalUrl(selectedProject.liveUrl) && (
                      <a
                        href={selectedProject.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors"
                      >
                        <span>Visit Live Website</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProject(null);
                      onStartProject();
                    }}
                    className="px-6 py-3 text-sm font-medium text-white bg-[#050505] hover:bg-white/5 border border-white/15 rounded-lg transition-colors cursor-pointer"
                  >
                    Start Similar Project
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
