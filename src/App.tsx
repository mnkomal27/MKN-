import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { EnquirySection } from './components/EnquirySection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { FounderSection } from './components/FounderSection';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { PortfolioSection } from './components/PortfolioSection';
import { ProcessSection } from './components/ProcessSection';
import { ServicesSection } from './components/ServicesSection';
import { FirebaseProvider, useFirebase } from './context/FirebaseContext';
import type { EnquiryService } from './types/mkn';

function isAdminRoute(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

function MknAgencyShell() {
  const { settings, publishedProjects, projectsLoading } = useFirebase();
  const [adminView, setAdminView] = useState<boolean>(() => isAdminRoute());
  const [selectedService, setSelectedService] = useState<EnquiryService | undefined>(undefined);

  useEffect(() => {
    const onPopState = () => {
      setAdminView(isAdminRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setAdminView(path === '/admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectService = useCallback(
    (serviceName: EnquiryService) => {
      setSelectedService(serviceName);
      scrollToSection('contact');
    },
    [scrollToSection]
  );

  if (adminView) {
    return <AdminDashboard onExitToSite={() => navigateTo('/')} />;
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <Navbar onScrollTo={scrollToSection} />
      <main>
        <HeroSection
          tagline={settings.tagline}
          onExploreWork={() => scrollToSection('portfolio')}
          onStartProject={() => scrollToSection('contact')}
        />
        <AboutSection />
        <ServicesSection onSelectService={handleSelectService} />
        <PortfolioSection
          projects={publishedProjects}
          loading={projectsLoading}
          onOpenAdmin={() => navigateTo('/admin')}
          onStartProject={() => scrollToSection('contact')}
        />
        <FounderSection settings={settings} />
        <ProcessSection />
        <EnquirySection settings={settings} preselectedService={selectedService} />
      </main>
      <Footer
        settings={settings}
        onScrollTo={scrollToSection}
        onOpenAdmin={() => navigateTo('/admin')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <MknAgencyShell />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}
