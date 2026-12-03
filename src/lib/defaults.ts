import type { ProjectRecord, SiteSettings } from '../types/mkn';

export const AUTHORIZED_ADMIN_EMAILS = ['mnkomal27@gmail.com', 'mnkomal4@gmail.com'];

export const FOUNDER_PORTRAIT_LOCAL = '/assets/aistudio/komal_ad5020a4.jpeg';
export const MKN_TRADERS_COVER = '/src/assets/images/project_mkn_traders_1796307522685.jpg';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  tagline: 'Turning Ideas Into Digital Reality.',
  founderName: 'Komal MN',
  founderRole: 'Founder & Creative Director',
  founderIntro:
    'Hello, I’m Komal MN, the founder of MKN. I believe creativity and technology can transform the way businesses connect with people. My vision is to help businesses build a powerful digital identity through modern websites, creative AI videos, professional editing and social media management.',
  founderQuote:
    'Creativity is not just about looking different. It’s about creating an experience people remember.',
  founderPhotoUrl: FOUNDER_PORTRAIT_LOCAL,
  whatsappNumber: '8296564256',
  email: 'mnkomal4@gmail.com',
  instagramUrl: 'https://instagram.com',
  linkedinUrl: '',
  youtubeUrl: '',
};

export const INITIAL_MKN_TRADERS_PROJECT: ProjectRecord = {
  id: 'mkn-traders',
  title: 'MKN Traders',
  category: 'Website Development',
  description:
    'A professional business website created for MKN Traders, showcasing construction materials, sand and aggregates with a modern digital business presence.',
  thumbnailUrl: MKN_TRADERS_COVER,
  galleryUrls: [MKN_TRADERS_COVER],
  videoUrl: '',
  liveUrl: 'https://mkn-trader.onrender.com/',
  technologies: ['Web Architecture', 'Responsive UI', 'Business Showcase', 'SEO'],
  featured: true,
  status: 'published',
  displayOrder: 1,
  authorUid: 'seed',
};

export interface ServiceOffering {
  id: string;
  index: string;
  title: string;
  summary: string;
  imageUrl: string;
  deliverables: string[];
}

export const SERVICE_OFFERINGS: ServiceOffering[] = [
  {
    id: 'website-development',
    index: '01',
    title: 'Website Development',
    summary: 'Custom, fast-loading digital flagships engineered to convert visitors into clients.',
    imageUrl: '/src/assets/images/service_web_architecture_1796307522090.jpg',
    deliverables: [
      'Business websites',
      'Hospital websites',
      'Restaurant websites',
      'Portfolio websites',
      'Booking websites',
      'Custom landing pages',
    ],
  },
  {
    id: 'ai-video-creation',
    index: '02',
    title: 'AI Video Creation',
    summary: 'Studio-grade AI commercials and brand storytelling built for modern attention.',
    imageUrl: '/src/assets/images/service_ai_cinema_1796307523914.jpg',
    deliverables: [
      'AI promotional advertisements',
      'AI business commercials',
      'Hospital advertisements',
      'Restaurant advertisements',
      'AI storytelling',
      'Cinematic AI videos',
    ],
  },
  {
    id: 'video-editing-motion',
    index: '03',
    title: 'Video Editing & Motion Graphics',
    summary: 'High-retention pacing, crisp automotive edits, and bespoke motion design.',
    imageUrl: '/src/assets/images/service_motion_automotive_1796307523541.jpg',
    deliverables: [
      'Instagram Reels',
      'Bike and automotive edits',
      'Cinematic editing',
      'Motion graphics',
      'Professional transitions',
      'Promotional video editing',
    ],
  },
  {
    id: 'social-media-management',
    index: '04',
    title: 'Social Media Management',
    summary: 'Consistent brand voice, campaign planning, and audience growth systems.',
    imageUrl: '/src/assets/images/service_social_studio_1796307523537.jpg',
    deliverables: [
      'Instagram page handling',
      'Content planning',
      'Reels and post creation',
      'Account management',
      'Promotions',
      'Digital branding',
    ],
  },
];

export const PROCESS_STEPS = [
  {
    number: '01',
    title: 'Discover',
    description: 'Understand the business, audience positioning, and core project requirements.',
  },
  {
    number: '02',
    title: 'Strategize',
    description: 'Establish a sharp digital direction, visual architecture, and execution plan.',
  },
  {
    number: '03',
    title: 'Create',
    description: 'Design, engineer, and produce the website, AI film, or motion deliverables.',
  },
  {
    number: '04',
    title: 'Deliver',
    description: 'Launch to production with precision verification and ongoing growth support.',
  },
];
