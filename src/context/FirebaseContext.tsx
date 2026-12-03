import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  AUTHORIZED_ADMIN_EMAILS,
  DEFAULT_SITE_SETTINGS,
  INITIAL_MKN_TRADERS_PROJECT,
} from '../lib/defaults';
import type {
  EnquiryRecord,
  MediaAssetRecord,
  ProjectRecord,
  SiteSettings,
} from '../types/mkn';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAuthorizedAdmin: boolean;
  adminVerifying: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  settings: SiteSettings;
  publishedProjects: ProjectRecord[];
  projectsLoading: boolean;
  allProjects: ProjectRecord[];
  enquiries: EnquiryRecord[];
  mediaAssets: MediaAssetRecord[];
  adminDataLoading: boolean;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [adminVerifying, setAdminVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [publishedProjects, setPublishedProjects] = useState<ProjectRecord[]>([
    INITIAL_MKN_TRADERS_PROJECT,
  ]);
  const [projectsLoading, setProjectsLoading] = useState(true);

  const [allProjects, setAllProjects] = useState<ProjectRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetRecord[]>([]);
  const [adminDataLoading, setAdminDataLoading] = useState(false);

  // Boot connectivity check
  useEffect(() => {
    void testConnection();
  }, []);

  // Verify admin authorization on server + Firestore
  const verifyAdminSession = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setIsAuthorizedAdmin(false);
      setAdminVerifying(false);
      return;
    }

    setAdminVerifying(true);
    try {
      const idToken = await currentUser.getIdToken();
      const res = await fetch('/api/admin/session', {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
      });

      if (res.ok) {
        setIsAuthorizedAdmin(true);
        setAuthError(null);
      } else {
        // Fallback check in /admins/{uid} collection if added dynamically
        const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid)).catch(() => null);
        const isListedAdmin = Boolean(adminDoc?.exists() && currentUser.emailVerified);
        setIsAuthorizedAdmin(isListedAdmin);
        if (!isListedAdmin) {
          setAuthError(
            `Signed in as ${currentUser.email ?? 'unknown user'}, which is not authorized for MKN Admin access.`
          );
        }
      }
    } catch {
      const email = (currentUser.email ?? '').toLowerCase();
      const isBootstrapAdmin =
        Boolean(currentUser.emailVerified) && AUTHORIZED_ADMIN_EMAILS.includes(email);
      setIsAuthorizedAdmin(isBootstrapAdmin);
    } finally {
      setAdminVerifying(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      void verifyAdminSession(nextUser);
    });
    return () => unsub();
  }, [verifyAdminSession]);

  // Public site settings listener
  useEffect(() => {
    const settingsRef = doc(db, 'settings', 'site');
    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<SiteSettings>;
          setSettings({
            ...DEFAULT_SITE_SETTINGS,
            ...data,
          });
        } else {
          setSettings(DEFAULT_SITE_SETTINGS);
        }
      },
      (error) => {
        console.warn('Settings listener fallback to defaults:', error.message);
        setSettings(DEFAULT_SITE_SETTINGS);
      }
    );
    return () => unsub();
  }, []);

  // Public published projects listener (enforces status == 'published' per security rules)
  useEffect(() => {
    const q = query(collection(db, 'projects'), where('status', '==', 'published'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (snap.empty) {
          setPublishedProjects([INITIAL_MKN_TRADERS_PROJECT]);
        } else {
          const list: ProjectRecord[] = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ProjectRecord, 'id'>),
          }));
          list.sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
          setPublishedProjects(list);
        }
        setProjectsLoading(false);
      },
      (error) => {
        console.warn('Public projects listener error:', error.message);
        setPublishedProjects([INITIAL_MKN_TRADERS_PROJECT]);
        setProjectsLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Seed initial MKN Traders project & site settings once when authorized admin logs in and collection is empty
  useEffect(() => {
    if (!authReady || !user || !isAuthorizedAdmin) return;

    const ensureInitialSeed = async () => {
      try {
        const settingsSnap = await getDoc(doc(db, 'settings', 'site'));
        if (!settingsSnap.exists()) {
          await setDoc(doc(db, 'settings', 'site'), {
            ...DEFAULT_SITE_SETTINGS,
            updatedAt: serverTimestamp(),
          });
        }

        const tradersRef = doc(db, 'projects', 'mkn-traders');
        const tradersSnap = await getDoc(tradersRef);
        if (!tradersSnap.exists()) {
          const { id: _id, ...rest } = INITIAL_MKN_TRADERS_PROJECT;
          await setDoc(tradersRef, {
            ...rest,
            authorUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        console.warn('Initial admin seed check skipped:', error);
      }
    };

    void ensureInitialSeed();
  }, [authReady, user, isAuthorizedAdmin]);

  // Admin-only listeners for all projects, enquiries, and media
  useEffect(() => {
    if (!authReady || !user || !isAuthorizedAdmin) {
      setAllProjects([]);
      setEnquiries([]);
      setMediaAssets([]);
      setAdminDataLoading(false);
      return;
    }

    setAdminDataLoading(true);

    const unsubProjects = onSnapshot(
      collection(db, 'projects'),
      (snap) => {
        const items: ProjectRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ProjectRecord, 'id'>),
        }));
        items.sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
        setAllProjects(items);
        setAdminDataLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'projects');
      }
    );

    const enquiriesQuery = query(collection(db, 'enquiries'), orderBy('createdAt', 'desc'));
    const unsubEnquiries = onSnapshot(
      enquiriesQuery,
      (snap) => {
        const items: EnquiryRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EnquiryRecord, 'id'>),
        }));
        setEnquiries(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'enquiries');
      }
    );

    const mediaQuery = query(collection(db, 'media'), orderBy('createdAt', 'desc'));
    const unsubMedia = onSnapshot(
      mediaQuery,
      (snap) => {
        const items: MediaAssetRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MediaAssetRecord, 'id'>),
        }));
        setMediaAssets(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'media');
      }
    );

    return () => {
      unsubProjects();
      unsubEnquiries();
      unsubMedia();
    };
  }, [authReady, user, isAuthorizedAdmin]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Google Sign-In failed.';
      setAuthError(msg);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const value = useMemo<FirebaseContextValue>(
    () => ({
      user,
      authReady,
      isAuthorizedAdmin,
      adminVerifying,
      authError,
      signInWithGoogle,
      logout,
      settings,
      publishedProjects,
      projectsLoading,
      allProjects,
      enquiries,
      mediaAssets,
      adminDataLoading,
    }),
    [
      user,
      authReady,
      isAuthorizedAdmin,
      adminVerifying,
      authError,
      signInWithGoogle,
      logout,
      settings,
      publishedProjects,
      projectsLoading,
      allProjects,
      enquiries,
      mediaAssets,
      adminDataLoading,
    ]
  );

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
