import { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Film, ImagePlus, Trash2, Upload } from 'lucide-react';
import { auth, db, handleFirestoreError, isSafeHttpOrLocalUrl, OperationType } from '../../lib/firebase';
import { uploadMediaToFirebase } from '../../lib/storageUpload';
import {
  FIELD_LIMITS,
  PROJECT_CATEGORIES,
  type MediaAssetRecord,
  type ProjectCategory,
  type ProjectRecord,
  type ProjectStatus,
} from '../../types/mkn';

interface ProjectEditorProps {
  editingProject: ProjectRecord | null;
  nextDisplayOrder: number;
  mediaAssets: MediaAssetRecord[];
  onSaved: (message: string) => void;
  onCancel: () => void;
}

export function ProjectEditor({
  editingProject,
  nextDisplayOrder,
  mediaAssets,
  onSaved,
  onCancel,
}: ProjectEditorProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('Website Development');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [techInput, setTechInput] = useState('');
  const [featured, setFeatured] = useState(false);
  const [displayOrder, setDisplayOrder] = useState(nextDisplayOrder);

  const [thumbProgress, setThumbProgress] = useState<number | null>(null);
  const [galleryProgress, setGalleryProgress] = useState<number | null>(null);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMediaPicker, setShowMediaPicker] = useState<'thumbnail' | 'video' | null>(null);

  useEffect(() => {
    if (editingProject) {
      setTitle(editingProject.title);
      setCategory(editingProject.category);
      setDescription(editingProject.description);
      setThumbnailUrl(editingProject.thumbnailUrl || '');
      setGalleryUrls(editingProject.galleryUrls || []);
      setVideoUrl(editingProject.videoUrl || '');
      setLiveUrl(editingProject.liveUrl || '');
      setTechInput((editingProject.technologies || []).join(', '));
      setFeatured(Boolean(editingProject.featured));
      setDisplayOrder(editingProject.displayOrder ?? nextDisplayOrder);
    } else {
      setTitle('');
      setCategory('Website Development');
      setDescription('');
      setThumbnailUrl('');
      setGalleryUrls([]);
      setVideoUrl('');
      setLiveUrl('');
      setTechInput('');
      setFeatured(false);
      setDisplayOrder(nextDisplayOrder);
    }
    setError(null);
  }, [editingProject, nextDisplayOrder]);

  const handleThumbUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setThumbProgress(0);
    try {
      const res = await uploadMediaToFirebase(file, 'portfolio/thumbnails', setThumbProgress);
      setThumbnailUrl(res.url);
      if (!galleryUrls.includes(res.url) && galleryUrls.length < FIELD_LIMITS.galleryMax) {
        setGalleryUrls((prev) => [res.url, ...prev]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thumbnail upload failed.');
    } finally {
      setThumbProgress(null);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError(null);
    setGalleryProgress(0);
    try {
      const remaining = FIELD_LIMITS.galleryMax - galleryUrls.length;
      const slice = files.slice(0, Math.max(0, remaining));
      const uploaded: string[] = [];
      for (let i = 0; i < slice.length; i++) {
        const res = await uploadMediaToFirebase(slice[i], 'portfolio/gallery', (pct) => {
          setGalleryProgress(Math.round(((i + pct / 100) / slice.length) * 100));
        });
        uploaded.push(res.url);
      }
      setGalleryUrls((prev) => [...prev, ...uploaded].slice(0, FIELD_LIMITS.galleryMax));
      if (!thumbnailUrl && uploaded[0]) {
        setThumbnailUrl(uploaded[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gallery upload failed.');
    } finally {
      setGalleryProgress(null);
      e.target.value = '';
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setVideoProgress(0);
    try {
      const res = await uploadMediaToFirebase(file, 'portfolio/videos', setVideoProgress);
      setVideoUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setVideoProgress(null);
      e.target.value = '';
    }
  };

  const saveProject = async (targetStatus: ProjectStatus) => {
    setError(null);
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError('You must be signed in as an authorized administrator.');
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();
    const trimmedThumb = thumbnailUrl.trim();
    const trimmedVideo = videoUrl.trim();
    const trimmedLive = liveUrl.trim();

    if (trimmedTitle.length < 1 || trimmedTitle.length > FIELD_LIMITS.projectTitleMax) {
      setError('Project title is required (max 120 characters).');
      return;
    }
    if (trimmedDesc.length < 1 || trimmedDesc.length > FIELD_LIMITS.projectDescMax) {
      setError('Project description is required (max 2000 characters).');
      return;
    }
    if (!isSafeHttpOrLocalUrl(trimmedThumb) || !isSafeHttpOrLocalUrl(trimmedVideo) || !isSafeHttpOrLocalUrl(trimmedLive)) {
      setError('URLs must start with https://, http://, or /.');
      return;
    }

    const parsedTech = techInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.techMax);

    const cleanGallery = galleryUrls
      .map((u) => u.trim())
      .filter((u) => u.length > 0 && isSafeHttpOrLocalUrl(u))
      .slice(0, FIELD_LIMITS.galleryMax);

    const parsedOrder = Math.max(0, Math.min(10000, Math.floor(Number(displayOrder) || 0)));

    setSaving(true);
    try {
      if (editingProject) {
        try {
          await updateDoc(doc(db, 'projects', editingProject.id), {
            title: trimmedTitle,
            category,
            description: trimmedDesc,
            thumbnailUrl: trimmedThumb,
            galleryUrls: cleanGallery,
            videoUrl: trimmedVideo,
            liveUrl: trimmedLive,
            technologies: parsedTech,
            featured,
            status: targetStatus,
            displayOrder: parsedOrder,
            updatedAt: serverTimestamp(),
          });
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.UPDATE, `projects/${editingProject.id}`);
        }
        onSaved(
          targetStatus === 'published'
            ? `"${trimmedTitle}" updated and live on the public portfolio.`
            : `"${trimmedTitle}" saved as draft.`
        );
      } else {
        const slug = trimmedTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 48);
        const projectId = `${slug || 'project'}-${Date.now().toString(36)}`;

        try {
          await setDoc(doc(db, 'projects', projectId), {
            title: trimmedTitle,
            category,
            description: trimmedDesc,
            thumbnailUrl: trimmedThumb,
            galleryUrls: cleanGallery,
            videoUrl: trimmedVideo,
            liveUrl: trimmedLive,
            technologies: parsedTech,
            featured,
            status: targetStatus,
            displayOrder: parsedOrder,
            authorUid: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (fsErr) {
          handleFirestoreError(fsErr, OperationType.CREATE, `projects/${projectId}`);
        }
        onSaved(
          targetStatus === 'published'
            ? `"${trimmedTitle}" published to the live MKN portfolio.`
            : `"${trimmedTitle}" saved as a private draft.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#101014] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {editingProject ? `Edit Project: ${editingProject.title}` : 'Add New Portfolio Project'}
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Upload JPG, PNG, WEBP images or MP4 videos to Firebase Storage and publish directly to
            MKN.
          </p>
        </div>
        {editingProject && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium text-[#A1A1AA] hover:text-white border border-white/15 rounded-lg transition-colors cursor-pointer"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label htmlFor="proj-title" className="block text-xs font-medium text-[#A1A1AA] mb-2">
            Project title *
          </label>
          <input
            id="proj-title"
            type="text"
            maxLength={FIELD_LIMITS.projectTitleMax}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Apex Hospital Digital Platform"
            className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="proj-cat" className="block text-xs font-medium text-[#A1A1AA] mb-2">
            Category *
          </label>
          <select
            id="proj-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value as ProjectCategory)}
            className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
          >
            {PROJECT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="proj-desc" className="block text-xs font-medium text-[#A1A1AA] mb-2">
          Project description *
        </label>
        <textarea
          id="proj-desc"
          rows={4}
          maxLength={FIELD_LIMITS.projectDescMax}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the client challenge, creative direction, and technical deliverables..."
          className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none resize-y"
        />
      </div>

      {/* Thumbnail Upload + Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        <div className="lg:col-span-7 space-y-3">
          <label htmlFor="proj-thumb-url" className="block text-xs font-medium text-[#A1A1AA]">
            Thumbnail image (JPG, PNG, WEBP)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Upload Thumbnail</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleThumbUpload}
                className="sr-only"
              />
            </label>
            {mediaAssets.some((m) => m.mediaKind === 'image') && (
              <button
                type="button"
                onClick={() =>
                  setShowMediaPicker((prev) => (prev === 'thumbnail' ? null : 'thumbnail'))
                }
                className="px-4 py-2.5 text-xs font-medium text-[#A1A1AA] hover:text-white border border-white/15 rounded-lg transition-colors cursor-pointer"
              >
                Pick from Media Library
              </button>
            )}
          </div>
          {thumbProgress !== null && (
            <div className="space-y-1">
              <div className="h-1.5 w-full bg-[#050505] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#8B5CF6] transition-all duration-150"
                  style={{ width: `${thumbProgress}%` }}
                />
              </div>
              <p className="font-mono-tabular text-xs text-[#A1A1AA]">
                Uploading thumbnail: {thumbProgress}%
              </p>
            </div>
          )}
          <input
            id="proj-thumb-url"
            type="url"
            maxLength={FIELD_LIMITS.urlMax}
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            placeholder="Or paste image URL (https://...)"
            className="w-full px-4 py-2.5 text-xs text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div className="lg:col-span-5">
          <p className="text-xs font-medium text-[#A1A1AA] mb-2">Thumbnail Preview</p>
          <div className="aspect-[4/3] rounded-xl bg-[#050505] border border-white/10 overflow-hidden flex items-center justify-center">
            {thumbnailUrl && isSafeHttpOrLocalUrl(thumbnailUrl) ? (
              <img
                src={thumbnailUrl}
                alt="Thumbnail preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs text-[#A1A1AA]">No thumbnail selected</span>
            )}
          </div>
        </div>
      </div>

      {/* Media Library Quick Picker */}
      {showMediaPicker && (
        <div className="p-4 rounded-xl bg-[#050505] border border-white/15 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-white">
              Select {showMediaPicker === 'thumbnail' ? 'Image' : 'MP4 Video'} from Media Library
            </p>
            <button
              type="button"
              onClick={() => setShowMediaPicker(null)}
              className="text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-56 overflow-y-auto">
            {mediaAssets
              .filter((m) =>
                showMediaPicker === 'thumbnail' ? m.mediaKind === 'image' : m.mediaKind === 'video'
              )
              .map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    if (showMediaPicker === 'thumbnail') setThumbnailUrl(asset.url);
                    else setVideoUrl(asset.url);
                    setShowMediaPicker(null);
                  }}
                  className="text-left rounded-lg border border-white/10 hover:border-[#8B5CF6] overflow-hidden bg-[#101014] cursor-pointer"
                >
                  {asset.mediaKind === 'image' ? (
                    <img
                      src={asset.url}
                      alt={asset.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-20 object-cover"
                    />
                  ) : (
                    <div className="w-full h-20 flex items-center justify-center bg-[#050505]">
                      <Film className="w-6 h-6 text-[#A855F7]" />
                    </div>
                  )}
                  <p className="p-2 text-[11px] text-[#A1A1AA] truncate">{asset.name}</p>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Multiple Project Gallery Images */}
      <div className="space-y-3 pt-2 border-t border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-white">Project Gallery Images (up to 10)</p>
            <p className="text-xs text-[#A1A1AA]">
              Upload additional angles or screens shown inside the project modal.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#050505] hover:bg-white/5 border border-white/15 rounded-lg transition-colors cursor-pointer">
            <ImagePlus className="w-4 h-4 text-[#A855F7]" />
            <span>Add Gallery Images</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={handleGalleryUpload}
              className="sr-only"
            />
          </label>
        </div>
        {galleryProgress !== null && (
          <p className="font-mono-tabular text-xs text-[#A855F7]">
            Uploading gallery images: {galleryProgress}%
          </p>
        )}
        {galleryUrls.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {galleryUrls.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="relative group rounded-lg overflow-hidden border border-white/10 aspect-[4/3] bg-[#050505]"
              >
                <img
                  src={url}
                  alt={`Gallery ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Remove gallery image"
                  onClick={() =>
                    setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="absolute top-1.5 right-1.5 p-1.5 rounded bg-black/80 text-white hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Promotional Video Upload / URL */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 border-t border-white/10">
        <div className="lg:col-span-7 space-y-3">
          <label htmlFor="proj-video-url" className="block text-xs font-medium text-[#A1A1AA]">
            Promotional Video (MP4 upload or URL)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#050505] hover:bg-white/5 border border-white/15 rounded-lg transition-colors cursor-pointer">
              <Film className="w-4 h-4 text-[#A855F7]" />
              <span>Upload MP4 Video</span>
              <input
                type="file"
                accept="video/mp4"
                onChange={handleVideoUpload}
                className="sr-only"
              />
            </label>
            {mediaAssets.some((m) => m.mediaKind === 'video') && (
              <button
                type="button"
                onClick={() => setShowMediaPicker((prev) => (prev === 'video' ? null : 'video'))}
                className="px-4 py-2.5 text-xs font-medium text-[#A1A1AA] hover:text-white border border-white/15 rounded-lg transition-colors cursor-pointer"
              >
                Pick Video from Library
              </button>
            )}
          </div>
          {videoProgress !== null && (
            <div className="space-y-1">
              <div className="h-1.5 w-full bg-[#050505] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#A855F7] transition-all duration-150"
                  style={{ width: `${videoProgress}%` }}
                />
              </div>
              <p className="font-mono-tabular text-xs text-[#A1A1AA]">
                Uploading video: {videoProgress}%
              </p>
            </div>
          )}
          <input
            id="proj-video-url"
            type="url"
            maxLength={FIELD_LIMITS.urlMax}
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="Video preview URL (https://...)"
            className="w-full px-4 py-2.5 text-xs text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div className="lg:col-span-5">
          <p className="text-xs font-medium text-[#A1A1AA] mb-2">Video Preview</p>
          <div className="aspect-[16/9] rounded-xl bg-[#050505] border border-white/10 overflow-hidden flex items-center justify-center">
            {videoUrl && isSafeHttpOrLocalUrl(videoUrl) ? (
              <video src={videoUrl} controls playsInline className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs text-[#A1A1AA]">No video attached</span>
            )}
          </div>
        </div>
      </div>

      {/* Live URL, Technologies, Display Order, Featured */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2 border-t border-white/10">
        <div>
          <label htmlFor="proj-live-url" className="block text-xs font-medium text-[#A1A1AA] mb-2">
            Live website URL
          </label>
          <input
            id="proj-live-url"
            type="url"
            maxLength={FIELD_LIMITS.liveUrlMax}
            value={liveUrl}
            onChange={(e) => setLiveUrl(e.target.value)}
            placeholder="https://client-site.com"
            className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="proj-tech" className="block text-xs font-medium text-[#A1A1AA] mb-2">
            Technologies used (comma-separated)
          </label>
          <input
            id="proj-tech"
            type="text"
            value={techInput}
            onChange={(e) => setTechInput(e.target.value)}
            placeholder="React, Three.js, Tailwind CSS"
            className="w-full px-4 py-2.5 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="proj-order" className="block text-xs font-medium text-[#A1A1AA] mb-2">
            Display order
          </label>
          <input
            id="proj-order"
            type="number"
            min={0}
            max={10000}
            value={displayOrder}
            onChange={(e) => setDisplayOrder(Number(e.target.value))}
            className="w-full px-4 py-2.5 text-sm font-mono-tabular text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
        <label className="inline-flex items-center gap-3 text-sm text-white cursor-pointer">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="w-4 h-4 accent-[#8B5CF6] rounded"
          />
          <span>Mark as Featured Project</span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => saveProject('draft')}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#050505] hover:bg-white/5 border border-white/15 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save as Draft'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => saveProject('published')}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Publishing...' : 'Publish Project'}
          </button>
        </div>
      </div>
    </div>
  );
}
