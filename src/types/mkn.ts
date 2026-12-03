import type { Timestamp } from 'firebase/firestore';

export type ProjectCategory =
  | 'Website Development'
  | 'AI Video Creation'
  | 'Video Editing'
  | 'Social Media Branding';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'Website Development',
  'AI Video Creation',
  'Video Editing',
  'Social Media Branding',
];

export type ProjectStatus = 'published' | 'draft';

export interface ProjectRecord {
  id: string;
  title: string;
  category: ProjectCategory;
  description: string;
  thumbnailUrl: string;
  galleryUrls: string[];
  videoUrl: string;
  liveUrl: string;
  technologies: string[];
  featured: boolean;
  status: ProjectStatus;
  displayOrder: number;
  authorUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type EnquiryService =
  | 'Website Development'
  | 'AI Video Creation'
  | 'Video Editing & Motion Graphics'
  | 'Social Media Management'
  | 'Full Digital Brand Package';

export const ENQUIRY_SERVICES: EnquiryService[] = [
  'Website Development',
  'AI Video Creation',
  'Video Editing & Motion Graphics',
  'Social Media Management',
  'Full Digital Brand Package',
];

export type BudgetRange =
  | 'Under ₹25,000 / $300'
  | '₹25,000 – ₹75,000 / $300 – $900'
  | '₹75,000 – ₹1,50,000 / $900 – $1,800'
  | '₹1,50,000+ / $1,800+';

export const BUDGET_RANGES: BudgetRange[] = [
  'Under ₹25,000 / $300',
  '₹25,000 – ₹75,000 / $300 – $900',
  '₹75,000 – ₹1,50,000 / $900 – $1,800',
  '₹1,50,000+ / $1,800+',
];

export type EnquiryStatus = 'new' | 'contacted' | 'archived';

export interface EnquiryRecord {
  id: string;
  fullName: string;
  businessName: string;
  email: string;
  phone: string;
  serviceRequired: EnquiryService;
  budgetRange: BudgetRange;
  description: string;
  status: EnquiryStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SiteSettings {
  tagline: string;
  founderName: string;
  founderRole: string;
  founderIntro: string;
  founderQuote: string;
  founderPhotoUrl: string;
  whatsappNumber: string;
  email: string;
  instagramUrl: string;
  linkedinUrl: string;
  youtubeUrl: string;
  updatedAt?: Timestamp | null;
}

export interface MediaAssetRecord {
  id: string;
  name: string;
  url: string;
  storagePath: string;
  contentType: string;
  sizeBytes: number;
  mediaKind: 'image' | 'video';
  uploadedBy: string;
  createdAt?: Timestamp | null;
}

export const FIELD_LIMITS = {
  projectTitleMax: 120,
  projectDescMax: 2000,
  urlMax: 1500,
  liveUrlMax: 1000,
  galleryMax: 10,
  techMax: 15,
  enquiryNameMax: 120,
  enquiryBusinessMax: 160,
  enquiryEmailMax: 200,
  enquiryPhoneMax: 40,
  enquiryDescMax: 3000,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  idPattern: /^[a-zA-Z0-9_-]{1,128}$/,
} as const;
