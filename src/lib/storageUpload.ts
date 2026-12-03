import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from './firebase';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4']);
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export interface UploadResult {
  url: string;
  storagePath: string;
  mediaKind: 'image' | 'video';
  name: string;
  sizeBytes: number;
  contentType: string;
}

export function validateMediaFile(file: File, allowVideo: boolean): string | null {
  const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
  const isVideo = allowVideo && ALLOWED_VIDEO_TYPES.has(file.type);

  if (!isImage && !isVideo) {
    return allowVideo
      ? 'Unsupported file type. Please upload JPG, PNG, WEBP, or MP4.'
      : 'Unsupported image type. Please upload JPG, PNG, or WEBP.';
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return 'File exceeds the 50 MB maximum upload size.';
  }

  return null;
}

export async function uploadMediaToFirebase(
  file: File,
  folder: 'portfolio/thumbnails' | 'portfolio/gallery' | 'portfolio/videos' | 'settings',
  onProgress?: (percent: number) => void
): Promise<UploadResult> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Authentication required to upload media.');
  }

  const allowVideo = folder === 'portfolio/videos' || folder === 'portfolio/gallery';
  const validationError = validateMediaFile(file, allowVideo);
  if (validationError) {
    throw new Error(validationError);
  }

  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
  const storagePath = `${folder}/${Date.now()}_${safeFileName}`;
  const storageRef = ref(storage, storagePath);

  const downloadUrl = await new Promise<string>((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error) => {
        reject(
          new Error(
            error.code === 'storage/unauthorized'
              ? 'Firebase Storage upload denied. Ensure Storage is enabled and rules allow verified admin writes.'
              : error.message || 'Upload to Firebase Storage failed.'
          )
        );
      },
      async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });

  const mediaKind: 'image' | 'video' = ALLOWED_VIDEO_TYPES.has(file.type) ? 'video' : 'image';
  const mediaId = `med_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    await setDoc(doc(db, 'media', mediaId), {
      name: file.name.slice(0, 200),
      url: downloadUrl,
      storagePath,
      contentType: file.type,
      sizeBytes: file.size,
      mediaKind,
      uploadedBy: currentUser.uid,
      createdAt: serverTimestamp(),
    });
  } catch (fsErr) {
    handleFirestoreError(fsErr, OperationType.CREATE, `media/${mediaId}`);
  }

  return {
    url: downloadUrl,
    storagePath,
    mediaKind,
    name: file.name,
    sizeBytes: file.size,
    contentType: file.type,
  };
}
