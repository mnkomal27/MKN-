import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
const firebaseConfig = fs.existsSync(firebaseConfigPath)
  ? (JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as { projectId?: string })
  : {};

const adminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp(
        firebaseConfig.projectId ? { projectId: firebaseConfig.projectId } : undefined
      );

const AUTHORIZED_ADMIN_EMAILS = new Set(
  [
    'mnkomal27@gmail.com',
    'mnkomal4@gmail.com',
    ...(process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',') : []),
  ]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

interface AuthenticatedRequest extends Request {
  adminUser?: {
    uid: string;
    email: string;
    name?: string;
    picture?: string;
  };
}

async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header.' });
    return;
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    res.status(401).json({ error: 'Empty authentication token.' });
    return;
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(idToken);
    const email = (decoded.email ?? '').toLowerCase();

    if (!decoded.email_verified || !AUTHORIZED_ADMIN_EMAILS.has(email)) {
      res.status(403).json({
        error: 'Access restricted to authorized MKN administrators.',
      });
      return;
    }

    req.adminUser = {
      uid: decoded.uid,
      email,
      name: typeof decoded.name === 'string' ? decoded.name : undefined,
      picture: typeof decoded.picture === 'string' ? decoded.picture : undefined,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

const VALID_SERVICES = new Set([
  'Website Development',
  'AI Video Creation',
  'Video Editing & Motion Graphics',
  'Social Media Management',
  'Full Digital Brand Package',
]);

const VALID_BUDGETS = new Set([
  'Under ₹25,000 / $300',
  '₹25,000 – ₹75,000 / $300 – $900',
  '₹75,000 – ₹1,50,000 / $900 – $1,800',
  '₹1,50,000+ / $1,800+',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', brand: 'MKN' });
  });

  app.get('/api/admin/session', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      authorized: true,
      user: req.adminUser,
    });
  });

  app.post('/api/enquiries/dispatch', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const businessName = typeof body.businessName === 'string' ? body.businessName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const serviceRequired = typeof body.serviceRequired === 'string' ? body.serviceRequired.trim() : '';
    const budgetRange = typeof body.budgetRange === 'string' ? body.budgetRange.trim() : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';

    if (fullName.length < 2 || fullName.length > 120) {
      res.status(400).json({ error: 'Please provide your full name (2–120 characters).' });
      return;
    }
    if (businessName.length > 160) {
      res.status(400).json({ error: 'Business name must be 160 characters or fewer.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (phone.length < 5 || phone.length > 40) {
      res.status(400).json({ error: 'Please provide a valid phone or WhatsApp number.' });
      return;
    }
    if (!VALID_SERVICES.has(serviceRequired)) {
      res.status(400).json({ error: 'Please select a valid service.' });
      return;
    }
    if (!VALID_BUDGETS.has(budgetRange)) {
      res.status(400).json({ error: 'Please select a valid budget range.' });
      return;
    }
    if (description.length < 10 || description.length > 3000) {
      res.status(400).json({ error: 'Project description must be between 10 and 3000 characters.' });
      return;
    }

    let webhookDelivered = false;
    const webhookUrl = process.env.ENQUIRY_WEBHOOK_URL?.trim();
    if (webhookUrl && webhookUrl.startsWith('https://')) {
      try {
        const hookRes = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brand: 'MKN',
            fullName,
            businessName,
            email,
            phone,
            serviceRequired,
            budgetRange,
            description,
            receivedAt: new Date().toISOString(),
          }),
        });
        webhookDelivered = hookRes.ok;
      } catch {
        webhookDelivered = false;
      }
    }

    res.status(200).json({
      validated: true,
      webhookDelivered,
      sanitized: {
        fullName,
        businessName,
        email,
        phone,
        serviceRequired,
        budgetRange,
        description,
      },
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MKN Agency server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MKN server:', err);
  process.exit(1);
});
