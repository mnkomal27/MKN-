import { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Mail, MessageCircle, Send } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BUDGET_RANGES,
  ENQUIRY_SERVICES,
  FIELD_LIMITS,
  type BudgetRange,
  type EnquiryService,
  type SiteSettings,
} from '../types/mkn';

interface EnquirySectionProps {
  settings: SiteSettings;
  preselectedService?: EnquiryService;
}

export function EnquirySection({ settings, preselectedService }: EnquirySectionProps) {
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceRequired, setServiceRequired] = useState<EnquiryService>(
    preselectedService ?? 'Website Development'
  );
  const [budgetRange, setBudgetRange] = useState<BudgetRange>(BUDGET_RANGES[1]);
  const [description, setDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    if (preselectedService) {
      setServiceRequired(preselectedService);
    }
  }, [preselectedService]);

  const cleanDigits = settings.whatsappNumber.replace(/\D/g, '');
  const whatsappDigits =
    cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits || '918296564256';
  const whatsappHref = `https://wa.me/${whatsappDigits}`;
  const mailtoHref = `mailto:${settings.email}`;

  const validateForm = (): string | null => {
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedDesc = description.trim();

    if (trimmedName.length < 2 || trimmedName.length > FIELD_LIMITS.enquiryNameMax) {
      return 'Please enter your full name (2–120 characters).';
    }
    if (businessName.trim().length > FIELD_LIMITS.enquiryBusinessMax) {
      return 'Business name must be 160 characters or fewer.';
    }
    if (
      !FIELD_LIMITS.emailPattern.test(trimmedEmail) ||
      trimmedEmail.length > FIELD_LIMITS.enquiryEmailMax
    ) {
      return 'Please enter a valid email address.';
    }
    if (trimmedPhone.length < 5 || trimmedPhone.length > FIELD_LIMITS.enquiryPhoneMax) {
      return 'Please enter a valid phone or WhatsApp number.';
    }
    if (trimmedDesc.length < 10 || trimmedDesc.length > FIELD_LIMITS.enquiryDescMax) {
      return 'Please describe your project (at least 10 characters).';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmittedSuccess(false);

    const validationError = validateForm();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const dispatchRes = await fetch('/api/enquiries/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          businessName: businessName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          serviceRequired,
          budgetRange,
          description: description.trim(),
        }),
      });

      const dispatchData = (await dispatchRes.json()) as {
        validated?: boolean;
        error?: string;
        sanitized?: {
          fullName: string;
          businessName: string;
          email: string;
          phone: string;
          serviceRequired: EnquiryService;
          budgetRange: BudgetRange;
          description: string;
        };
      };

      if (!dispatchRes.ok || !dispatchData.validated || !dispatchData.sanitized) {
        setErrorMessage(dispatchData.error || 'Could not validate your enquiry.');
        setSubmitting(false);
        return;
      }

      const enquiryId = `enq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      try {
        await setDoc(doc(db, 'enquiries', enquiryId), {
          ...dispatchData.sanitized,
          status: 'new',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (fsErr) {
        handleFirestoreError(fsErr, OperationType.CREATE, `enquiries/${enquiryId}`);
      }

      setSubmittedSuccess(true);
      setFullName('');
      setBusinessName('');
      setEmail('');
      setPhone('');
      setDescription('');
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Unable to submit your enquiry right now. Please try WhatsApp or email directly.';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="bg-[#050505] border-t border-white/10 py-24 sm:py-28"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Direct Agency Contact */}
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-wider text-[#A855F7] mb-3">
              Start a Project
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-tight text-white mb-5 [text-wrap:balance]">
              YOUR NEXT BIG IDEA STARTS HERE.
            </h2>
            <p className="text-base text-[#A1A1AA] leading-relaxed mb-8">
              Tell MKN what you are building. Whether you need a high-converting business website,
              an AI commercial, or monthly social media production, Komal MN and the MKN team will
              respond with a clear project plan.
            </p>

            <div className="space-y-4 py-6 border-t border-b border-white/10 mb-8 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#A1A1AA]">Agency</span>
                <span className="font-medium text-white">MKN</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#A1A1AA]">Founder</span>
                <span className="font-medium text-white">{settings.founderName}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#A1A1AA]">WhatsApp</span>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-tabular text-white hover:text-[#A855F7] transition-colors"
                >
                  {settings.whatsappNumber}
                </a>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#A1A1AA]">Email</span>
                <a
                  href={mailtoHref}
                  className="text-white hover:text-[#A855F7] transition-colors"
                >
                  {settings.email}
                </a>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Enquiry</span>
              </a>
              <a
                href={mailtoHref}
                className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-medium text-white bg-[#101014] hover:bg-white/5 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Mail className="w-4 h-4" />
                <span>Email MKN</span>
              </a>
            </div>
          </div>

          {/* Right Column: Validated Enquiry Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="bg-[#101014] border border-white/10 rounded-2xl p-6 sm:p-9 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-full-name" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Full name *
                  </label>
                  <input
                    id="enq-full-name"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.enquiryNameMax}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="enq-business" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Business name
                  </label>
                  <input
                    id="enq-business"
                    type="text"
                    maxLength={FIELD_LIMITS.enquiryBusinessMax}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Company or brand name"
                    className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-email" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Email *
                  </label>
                  <input
                    id="enq-email"
                    type="email"
                    required
                    maxLength={FIELD_LIMITS.enquiryEmailMax}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="enq-phone" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Phone / WhatsApp number *
                  </label>
                  <input
                    id="enq-phone"
                    type="tel"
                    required
                    maxLength={FIELD_LIMITS.enquiryPhoneMax}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="enq-service" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Service required *
                  </label>
                  <select
                    id="enq-service"
                    value={serviceRequired}
                    onChange={(e) => setServiceRequired(e.target.value as EnquiryService)}
                    className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
                  >
                    {ENQUIRY_SERVICES.map((svc) => (
                      <option key={svc} value={svc}>
                        {svc}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="enq-budget" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                    Budget range *
                  </label>
                  <select
                    id="enq-budget"
                    value={budgetRange}
                    onChange={(e) => setBudgetRange(e.target.value as BudgetRange)}
                    className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none"
                  >
                    {BUDGET_RANGES.map((range) => (
                      <option key={range} value={range}>
                        {range}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="enq-desc" className="block text-xs font-medium text-[#A1A1AA] mb-2">
                  Project description *
                </label>
                <textarea
                  id="enq-desc"
                  rows={4}
                  required
                  maxLength={FIELD_LIMITS.enquiryDescMax}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Share your goals, timeline, and what you want MKN to create..."
                  className="w-full px-4 py-3 text-sm text-white bg-[#050505] border border-white/15 rounded-lg focus:border-[#8B5CF6] focus:outline-none resize-y"
                />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-sm text-red-200"
                >
                  {errorMessage}
                </div>
              )}

              {submittedSuccess && (
                <div
                  role="status"
                  className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-200 flex items-start gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-white">Enquiry received by MKN</p>
                    <p className="text-xs text-emerald-200/80 mt-0.5">
                      Your project brief has been saved securely. Komal MN will reach out shortly,
                      or you can message directly on WhatsApp for immediate discussion.
                    </p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-[#8B5CF6] hover:bg-[#A855F7] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting Enquiry...' : 'Submit Project Enquiry'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
