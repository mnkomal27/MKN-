import { useEffect, useMemo, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Film,
  FolderKanban,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useFirebase } from '../../context/FirebaseContext';
import { FOUNDER_PORTRAIT_LOCAL } from '../../lib/defaults';
import {
  db,
  handleFirestoreError,
  isSafeHttpOrLocalUrl,
  OperationType,
  storage,
} from '../../lib/firebase';
import { uploadMediaToFirebase } from '../../lib/storageUpload';
import type {
  EnquiryStatus,
  MediaAssetRecord,
  ProjectRecord,
  SiteSettings,
} from '../../types/mkn';
import { ProjectEditor } from './ProjectEditor';

type AdminTab =
  | 'overview'
  | 'portfolio'
  | 'editor'
  | 'media'
  | 'enquiries'
  | 'settings';

export function AdminDashboard({ onExitToSite }: { onExitToSite: () => void }) {
  const {
    user,
    authReady,
    isAuthorizedAdmin,
    adminVerifying,
    authError,
    signInWithGoogle,
    logout,
    allProjects,
    enquiries,
    mediaAssets,
    settings,
    adminDataLoading,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState<ProjectRecord | null>(null);
  const [enquiryFilter, setEnquiryFilter] = useState<'all' | EnquiryStatus>('all');
  const [enquirySearch, setEnquirySearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Media Library upload state
  const [mediaProgress, setMediaProgress] = useState<number | null>(null);

  // Website Settings local form state
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [portraitProgress, setPortraitProgress] = useState<number | null>(null);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const showToast = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 5000);
  };

  const publishedCount = useMemo(
    () => allProjects.filter((p) => p.status === 'published').length,
    [allProjects]
  );
  const draftCount = useMemo(
    () => allProjects.filter((p) => p.status === 'draft').length,
    [allProjects]
  );

  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((item) => {
      const matchesStatus = enquiryFilter === 'all' || item.status === enquiryFilter;
      const q = enquirySearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.fullName.toLowerCase().includes(q) ||
        item.businessName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.serviceRequired.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [enquiries, enquiryFilter, enquirySearch]);

  // --- Portfolio Actions ---
  const handleToggleStatus = async (project: ProjectRecord) => {
    const nextStatus = project.status === 'published' ? 'draft' : 'published';
    try {
      await updateDoc(doc(db, 'projects', project.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(
        'success',
        nextStatus === 'published'
          ? `"${project.title}" is now published on MKN.`
          : `"${project.title}" moved to drafts.`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${project.id}`);
    }
  };

  const handleToggleFeatured = async (project: ProjectRecord) => {
    try {
      await updateDoc(doc(db, 'projects', project.id), {
        featured: !project.featured,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${project.id}`);
    }
  };

  const handleMoveOrder = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= allProjects.length) return;
    const current = allProjects[index];
    const swap = allProjects[targetIndex];
    try {
      await Promise.all([
        updateDoc(doc(db, 'projects', current.id), {
          displayOrder: targetIndex + 1,
          updatedAt: serverTimestamp(),
        }),
        updateDoc(doc(db, 'projects', swap.id), {
          displayOrder: index + 1,
          updatedAt: serverTimestamp(),
        }),
      ]);
      showToast('success', 'Project display order updated.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `projects/${current.id}`);
    }
  };

  const handleConfirmDeleteProject = async () => {
    if (!confirmDeleteProject) return;
    const target = confirmDeleteProject;
    setConfirmDeleteProject(null);
    try {
      await deleteDoc(doc(db, 'projects', target.id));
      showToast('success', `"${target.title}" deleted from portfolio.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `projects/${target.id}`);
    }
  };

  // --- Media Library Actions ---
  const handleLibraryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setMediaProgress(0);
    try {
      for (let i = 0; i < files.length; i++) {
        const isVideo = files[i].type === 'video/mp4';
        await uploadMediaToFirebase(
          files[i],
          isVideo ? 'portfolio/videos' : 'portfolio/gallery',
          (pct) => setMediaProgress(Math.round(((i + pct / 100) / files.length) * 100))
        );
      }
      showToast('success', 'Media uploaded to Firebase Storage.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setMediaProgress(null);
      e.target.value = '';
    }
  };

  const handleDeleteMedia = async (asset: MediaAssetRecord) => {
    try {
      await deleteObject(ref(storage, asset.storagePath)).catch(() => null);
      await deleteDoc(doc(db, 'media', asset.id));
      showToast('success', `Removed "${asset.name}" from Media Library.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `media/${asset.id}`);
    }
  };

  const handleCopyUrl = (id: string, url: string) => {
    void navigator.clipboard.writeText(url);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  // --- Enquiries Actions ---
  const handleUpdateEnquiryStatus = async (id: string, status: EnquiryStatus) => {
    try {
      await updateDoc(doc(db, 'enquiries', id), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Enquiry marked as ${status}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
    }
  };

  const handleDeleteEnquiry = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'enquiries', id));
      showToast('success', 'Enquiry deleted.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `enquiries/${id}`);
    }
  };

  // --- Website Settings Actions ---
  const handleFounderPortraitUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPortraitProgress(0);
    try {
      const res = await uploadMediaToFirebase(file, 'settings', setPortraitProgress);
      setSettingsForm((prev) => ({ ...prev, founderPhotoUrl: res.url }));
      showToast('success', 'Founder photograph uploaded. Click Save Settings to apply.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Portrait upload failed.');
    } finally {
      setPortraitProgress(null);
      e.target.value = '';
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !isSafeHttpOrLocalUrl(settingsForm.founderPhotoUrl) ||
      !isSafeHttpOrLocalUrl(settingsForm.instagramUrl) ||
      !isSafeHttpOrLocalUrl(settingsForm.linkedinUrl) ||
      !isSafeHttpOrLocalUrl(settingsForm.youtubeUrl)
    ) {
      showToast('error', 'All URLs must begin with https://, http://, or /.');
      return;
    }
    setSettingsSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'site'), {
        tagline: settingsForm.tagline.trim(),
        founderName: settingsForm.founderName.trim(),
        founderRole: settingsForm.founderRole.trim(),
        founderIntro: settingsForm.founderIntro.trim(),
        founderQuote: settingsForm.founderQuote.trim(),
        founderPhotoUrl: settingsForm.founderPhotoUrl.trim() || FOUNDER_PORTRAIT_LOCAL,
        whatsappNumber: settingsForm.whatsappNumber.trim(),
        email: settingsForm.email.trim(),
        instagramUrl: settingsForm.instagramUrl.trim(),
        linkedinUrl: settingsForm.linkedinUrl.trim(),
        youtubeUrl: settingsForm.youtubeUrl.trim(),
        updatedAt: serverTimestamp(),
      });
      showToast('success', 'Website settings saved and synced live.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/site');
    } finally {
      setSettingsSaving(false);
    }
  };

  // --- Auth Loading / Sign-In Gate ---
  if (!authReady || adminVerifying) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <p className="font-display text-xl font-bold">MKN Admin Console</p>
          <p className="text-sm text-[#A1A1AA]">Verifying administrator session...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#101014] border border-white/10 rounded-2xl p-8 space-y-6">
          <div className="flex items-center justify-between">
            <span className="font-display text-xl font-bold text-white">MKN</span>
            <ShieldCheck className="w-5 h-5 text-[#A855F7]" />
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-white mb-2">
              Authorized Administrator Access
            </h1>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Sign in with the authorized MKN Google account to manage portfolio projects,
              promotional media, client enquiries, and site settings.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200 leading-relaxed"
            >
              {authError}
            </div>
          )}

          <div className="space-y-3">
            {!user ? (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors cursor-pointer"
              >
                Sign in with Google
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void logout().then(() => signInWithGoogle())}
                className="w-full py-3 px-5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors cursor-pointer"
              >
                Switch Google Account
              </button>
            )}

            <button
              type="button"
              onClick={onExitToSite}
              className="w-full py-3 px-5 text-sm font-medium text-[#A1A1AA] hover:text-white border border-white/15 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to MKN Website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'portfolio', label: 'Portfolio Management', icon: FolderKanban },
    { id: 'editor', label: editingProject ? 'Edit Project' : 'Add New Project', icon: Plus },
    { id: 'media', label: 'Media Library', icon: ImageIcon },
    { id: 'enquiries', label: 'Enquiries', icon: Inbox },
    { id: 'settings', label: 'Website Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between bg-[#101014] border-r border-white/10 p-5">
        <div className="space-y-8">
          <div className="flex items-center justify-between px-2 pt-1">
            <span className="font-display text-xl font-bold text-white">MKN Admin</span>
          </div>

          <nav aria-label="Admin Navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'editor' && activeTab !== 'editor') {
                      setEditingProject(null);
                    }
                    setActiveTab(item.id);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#8B5CF6] text-white'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-5 border-t border-white/10">
          <div className="px-3 py-2">
            <p className="text-xs font-medium text-white truncate">{user.displayName || 'MKN Admin'}</p>
            <p className="text-[11px] text-[#A1A1AA] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={onExitToSite}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-[#A1A1AA] hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View Live Site</span>
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-red-300 hover:text-red-200 rounded-lg hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/75 flex"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-72 bg-[#101014] border-r border-white/10 p-5 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="font-display text-xl font-bold">MKN Admin</span>
                <button
                  type="button"
                  aria-label="Close sidebar"
                  onClick={() => setSidebarOpen(false)}
                  className="p-2 text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.id === 'editor') setEditingProject(null);
                        setActiveTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg ${
                        active ? 'bg-[#8B5CF6] text-white' : 'text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="space-y-2 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={onExitToSite}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-[#A1A1AA]"
              >
                <ExternalLink className="w-4 h-4" />
                <span>View Live Site</span>
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-red-300"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 px-5 sm:px-8 border-b border-white/10 bg-[#050505] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-white/10 bg-[#101014] text-white cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-medium text-white truncate">
              MKN / {navItems.find((n) => n.id === activeTab)?.label}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingProject(null);
                setActiveTab('editor');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Project</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {toast && (
            <div
              role="status"
              className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-4 ${
                toast.kind === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-red-500/10 border-red-500/30 text-red-200'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-xs opacity-80 hover:opacity-100 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Projects', value: allProjects.length },
                  { label: 'Published Projects', value: publishedCount },
                  { label: 'Draft Projects', value: draftCount },
                  { label: 'Total Enquiries', value: enquiries.length },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-[#101014] border border-white/10 rounded-xl p-6"
                  >
                    <p className="text-xs text-[#A1A1AA] mb-2">{stat.label}</p>
                    <p className="font-mono-tabular text-3xl font-bold text-white">
                      {adminDataLoading ? '—' : stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="bg-[#101014] border border-white/10 rounded-2xl overflow-hidden">
                <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-white">
                    Recent Client Enquiries
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('enquiries')}
                    className="text-xs text-[#A855F7] hover:text-white cursor-pointer"
                  >
                    View all
                  </button>
                </div>

                {enquiries.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#A1A1AA]">
                    No client enquiries submitted yet. Enquiries sent from the MKN contact form
                    appear here in real time.
                  </div>
                ) : (
                  <div className="divide-y divide-white/10">
                    {enquiries.slice(0, 5).map((enq) => (
                      <div
                        key={enq.id}
                        className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-white">
                            {enq.fullName}{' '}
                            {enq.businessName ? `· ${enq.businessName}` : ''}
                          </p>
                          <p className="text-xs text-[#A1A1AA]">
                            {enq.serviceRequired} · {enq.budgetRange}
                          </p>
                        </div>
                        <span className="font-mono-tabular text-xs text-[#DDD6FE] capitalize">
                          {enq.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PORTFOLIO MANAGEMENT TAB */}
          {activeTab === 'portfolio' && (
            <div className="bg-[#101014] border border-white/10 rounded-2xl overflow-hidden">
              <div className="px-6 py-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Portfolio Projects
                  </h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Published projects appear immediately on the public MKN site. Drafts stay
                    private.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setActiveTab('editor');
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#8B5CF6] hover:bg-[#A855F7] text-white rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Project</span>
                </button>
              </div>

              {allProjects.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm text-[#A1A1AA]">No projects in Firestore yet.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(null);
                      setActiveTab('editor');
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-[#8B5CF6] text-white rounded-lg cursor-pointer"
                  >
                    Create First Project
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {allProjects.map((project, idx) => (
                    <div
                      key={project.id}
                      className="p-5 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-white/[0.02]"
                    >
                      <div className="flex items-start sm:items-center gap-4 min-w-0">
                        <div className="w-20 h-14 rounded-lg overflow-hidden bg-[#050505] border border-white/10 shrink-0">
                          {project.thumbnailUrl ? (
                            <img
                              src={project.thumbnailUrl}
                              alt={project.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-[#A1A1AA]">
                              No Cover
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A1A1AA] mb-1">
                            <span className="font-mono-tabular text-[#DDD6FE]">
                              #{project.displayOrder}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{project.category}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                project.status === 'published'
                                  ? 'text-emerald-400 font-medium'
                                  : 'text-amber-300 font-medium'
                              }
                            >
                              {project.status === 'published' ? 'Published' : 'Draft'}
                            </span>
                          </div>
                          <p className="font-display text-base font-semibold text-white truncate">
                            {project.title}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          title="Move up"
                          disabled={idx === 0}
                          onClick={() => void handleMoveOrder(idx, -1)}
                          className="p-2 rounded-lg border border-white/10 text-[#A1A1AA] hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title="Move down"
                          disabled={idx === allProjects.length - 1}
                          onClick={() => void handleMoveOrder(idx, 1)}
                          className="p-2 rounded-lg border border-white/10 text-[#A1A1AA] hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          title={project.featured ? 'Remove featured' : 'Mark featured'}
                          onClick={() => void handleToggleFeatured(project)}
                          className={`p-2 rounded-lg border border-white/10 transition-colors cursor-pointer ${
                            project.featured
                              ? 'text-[#A855F7] border-[#8B5CF6]/50'
                              : 'text-[#A1A1AA] hover:text-white'
                          }`}
                        >
                          <Star className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(project)}
                          className="px-3 py-2 text-xs font-medium rounded-lg border border-white/15 text-white hover:border-[#8B5CF6] transition-colors cursor-pointer"
                        >
                          {project.status === 'published' ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProject(project);
                            setActiveTab('editor');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-white/15 text-white hover:border-[#8B5CF6] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProject(project)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-red-500/30 text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PROJECT EDITOR TAB */}
          {activeTab === 'editor' && (
            <ProjectEditor
              editingProject={editingProject}
              nextDisplayOrder={allProjects.length + 1}
              mediaAssets={mediaAssets}
              onSaved={(msg) => {
                setEditingProject(null);
                setActiveTab('portfolio');
                showToast('success', msg);
              }}
              onCancel={() => {
                setEditingProject(null);
                setActiveTab('portfolio');
              }}
            />
          )}

          {/* MEDIA LIBRARY TAB */}
          {activeTab === 'media' && (
            <div className="space-y-6">
              <div className="bg-[#101014] border border-white/10 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-white">Media Library</h2>
                  <p className="text-xs text-[#A1A1AA]">
                    Supported formats: JPG, PNG, WEBP, and MP4 (up to 50 MB per file).
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>Upload Media</span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,video/mp4"
                    onChange={handleLibraryUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {mediaProgress !== null && (
                <div className="bg-[#101014] border border-white/10 rounded-xl p-4 space-y-2">
                  <div className="h-1.5 bg-[#050505] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#8B5CF6] transition-all"
                      style={{ width: `${mediaProgress}%` }}
                    />
                  </div>
                  <p className="font-mono-tabular text-xs text-[#A1A1AA]">
                    Uploading to Firebase Storage: {mediaProgress}%
                  </p>
                </div>
              )}

              {mediaAssets.length === 0 ? (
                <div className="bg-[#101014] border border-white/10 rounded-2xl p-12 text-center text-sm text-[#A1A1AA]">
                  No uploaded media assets yet. Upload images or MP4 videos above to reuse them
                  across projects and website settings.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {mediaAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="bg-[#101014] border border-white/10 rounded-xl overflow-hidden flex flex-col"
                    >
                      <div className="aspect-[16/10] bg-[#050505] overflow-hidden flex items-center justify-center">
                        {asset.mediaKind === 'image' ? (
                          <img
                            src={asset.url}
                            alt={asset.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <video src={asset.url} controls className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-sm font-medium text-white truncate">{asset.name}</p>
                          <p className="font-mono-tabular text-xs text-[#A1A1AA] mt-0.5">
                            {asset.contentType} · {(asset.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(asset.id, asset.url)}
                            className="inline-flex items-center gap-1.5 text-xs text-[#A855F7] hover:text-white cursor-pointer"
                          >
                            {copiedId === asset.id ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy URL</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteMedia(asset)}
                            className="inline-flex items-center gap-1 text-xs text-red-300 hover:text-red-200 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ENQUIRIES TAB */}
          {activeTab === 'enquiries' && (
            <div className="space-y-5">
              <div className="bg-[#101014] border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'new', 'contacted', 'archived'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setEnquiryFilter(status)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg capitalize cursor-pointer ${
                        enquiryFilter === status
                          ? 'bg-[#8B5CF6] text-white'
                          : 'text-[#A1A1AA] hover:text-white bg-[#050505]'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                <input
                  type="search"
                  value={enquirySearch}
                  onChange={(e) => setEnquirySearch(e.target.value)}
                  placeholder="Search name, business, email..."
                  className="px-4 py-2 text-xs text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none sm:w-64"
                />
              </div>

              {filteredEnquiries.length === 0 ? (
                <div className="bg-[#101014] border border-white/10 rounded-2xl p-12 text-center text-sm text-[#A1A1AA]">
                  No matching client enquiries found.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredEnquiries.map((enq) => (
                    <div
                      key={enq.id}
                      className="bg-[#101014] border border-white/10 rounded-2xl p-6 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div>
                          <h3 className="font-display text-lg font-semibold text-white">
                            {enq.fullName}
                            {enq.businessName ? ` — ${enq.businessName}` : ''}
                          </h3>
                          <p className="text-xs text-[#A855F7] mt-1">
                            {enq.serviceRequired} · {enq.budgetRange}
                          </p>
                          <p className="text-xs text-[#A1A1AA] mt-1">
                            {enq.email} · {enq.phone}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label="Update enquiry status"
                            value={enq.status}
                            onChange={(e) =>
                              void handleUpdateEnquiryStatus(
                                enq.id,
                                e.target.value as EnquiryStatus
                              )
                            }
                            className="px-3 py-1.5 text-xs text-white bg-[#050505] border border-white/15 rounded-lg"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="archived">Archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => void handleDeleteEnquiry(enq.id)}
                            className="p-2 rounded-lg border border-red-500/30 text-red-300 hover:bg-red-500/10 cursor-pointer"
                            title="Delete enquiry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-[#E4E4E7] leading-relaxed pt-3 border-t border-white/10">
                        {enq.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* WEBSITE SETTINGS TAB */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-[#101014] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6"
            >
              <div className="pb-4 border-b border-white/10">
                <h2 className="font-display text-xl font-bold text-white">Website Settings</h2>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  Updates here immediately reflect across the public MKN website.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="set-tagline" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Website tagline
                  </label>
                  <input
                    id="set-tagline"
                    type="text"
                    required
                    value={settingsForm.tagline}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, tagline: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="set-founder-name" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Founder name
                  </label>
                  <input
                    id="set-founder-name"
                    type="text"
                    required
                    value={settingsForm.founderName}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, founderName: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label htmlFor="set-founder-role" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Founder role
                  </label>
                  <input
                    id="set-founder-role"
                    type="text"
                    required
                    value={settingsForm.founderRole}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, founderRole: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="set-whatsapp" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    WhatsApp number
                  </label>
                  <input
                    id="set-whatsapp"
                    type="text"
                    required
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 text-sm font-mono-tabular text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="set-email" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Contact email
                  </label>
                  <input
                    id="set-email"
                    type="email"
                    required
                    value={settingsForm.email}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="set-intro" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                  Founder introduction
                </label>
                <textarea
                  id="set-intro"
                  rows={4}
                  required
                  value={settingsForm.founderIntro}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, founderIntro: e.target.value }))
                  }
                  className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="set-quote" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                  Founder quote
                </label>
                <input
                  id="set-quote"
                  type="text"
                  required
                  value={settingsForm.founderQuote}
                  onChange={(e) =>
                    setSettingsForm((prev) => ({ ...prev, founderQuote: e.target.value }))
                  }
                  className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                />
              </div>

              {/* Founder Photograph */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center pt-2 border-t border-white/10">
                <div className="md:col-span-3">
                  <div className="aspect-[4/5] rounded-xl overflow-hidden bg-[#050505] border border-white/10">
                    <img
                      src={settingsForm.founderPhotoUrl || FOUNDER_PORTRAIT_LOCAL}
                      alt="Founder portrait"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                </div>
                <div className="md:col-span-9 space-y-3">
                  <p className="text-xs font-medium text-white">Founder Photograph</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>Upload New Portrait</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleFounderPortraitUpload}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSettingsForm((prev) => ({
                          ...prev,
                          founderPhotoUrl: FOUNDER_PORTRAIT_LOCAL,
                        }))
                      }
                      className="px-4 py-2 text-xs text-[#A1A1AA] hover:text-white border border-white/15 rounded-lg cursor-pointer"
                    >
                      Use Uploaded Komal MN Portrait
                    </button>
                  </div>
                  {portraitProgress !== null && (
                    <p className="font-mono-tabular text-xs text-[#A855F7]">
                      Uploading portrait: {portraitProgress}%
                    </p>
                  )}
                  <input
                    type="text"
                    value={settingsForm.founderPhotoUrl}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, founderPhotoUrl: e.target.value }))
                    }
                    className="w-full px-4 py-2 text-xs text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>
              </div>

              {/* Social Links */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-white/10">
                <div>
                  <label htmlFor="set-ig" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Instagram URL
                  </label>
                  <input
                    id="set-ig"
                    type="url"
                    value={settingsForm.instagramUrl}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, instagramUrl: e.target.value }))
                    }
                    placeholder="https://instagram.com/..."
                    className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="set-li" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    LinkedIn URL
                  </label>
                  <input
                    id="set-li"
                    type="url"
                    value={settingsForm.linkedinUrl}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, linkedinUrl: e.target.value }))
                    }
                    placeholder="https://linkedin.com/..."
                    className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="set-yt" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    YouTube URL
                  </label>
                  <input
                    id="set-yt"
                    type="url"
                    value={settingsForm.youtubeUrl}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, youtubeUrl: e.target.value }))
                    }
                    placeholder="https://youtube.com/..."
                    className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-end">
                <button
                  type="submit"
                  disabled={settingsSaving}
                  className="px-6 py-3 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {settingsSaving ? 'Saving Settings...' : 'Save Website Settings'}
                </button>
              </div>
            </form>
          )}
        </main>
      </div>

      {/* Delete Project Confirmation Modal */}
      {confirmDeleteProject && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteProject(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-[#101014] border border-white/15 rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-white">Delete Project</h3>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              Are you sure you want to permanently remove{' '}
              <span className="text-white font-medium">“{confirmDeleteProject.title}”</span> from
              the MKN portfolio?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteProject(null)}
                className="px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:text-white border border-white/15 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteProject()}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-500 rounded-lg cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
