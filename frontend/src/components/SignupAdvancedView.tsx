"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
  Mail,
  Search,
  X,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";

function AwsSignupBackdrop() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full select-none"
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Left wireframe isometric cubes matching signin.aws.amazon.com/signup */}
      <g
        fill="none"
        stroke="#7b83cb"
        strokeWidth="1.4"
        opacity="0.55"
        transform="translate(-40, 470)"
      >
        <g transform="translate(80, 0)">
          <polygon points="75,0 150,43 75,86 0,43" />
          <polyline points="0,43 0,132 75,175 150,132 150,43" />
          <line x1="75" y1="86" x2="75" y2="175" />
        </g>
        <g transform="translate(0, 88)">
          <polygon points="82,0 164,47 82,94 0,47" fill="#ffffff" />
          <polyline
            points="0,47 0,145 82,192 164,145 164,47"
            fill="#ffffff"
          />
          <polygon points="82,0 164,47 82,94 0,47" />
          <polyline points="0,47 0,145 82,192 164,145 164,47" />
          <line x1="82" y1="94" x2="82" y2="192" />
        </g>
        <g transform="translate(155, 132)" opacity="0.7">
          <polygon points="62,0 124,36 62,72 0,36" fill="#ffffff" />
          <polyline points="0,36 0,108 62,144 124,108 124,36" />
          <line x1="62" y1="72" x2="62" y2="144" />
        </g>
      </g>

      {/* Right wireframe isometric cubes */}
      <g
        fill="none"
        stroke="#7b83cb"
        strokeWidth="1.6"
        opacity="0.65"
        transform="translate(915, 455)"
      >
        <g transform="translate(0, 55)">
          <polygon points="88,0 176,51 88,102 0,51" fill="#ffffff" />
          <polyline
            points="0,51 0,158 88,209 176,158 176,51"
            fill="#ffffff"
          />
          <polygon points="88,0 176,51 88,102 0,51" />
          <polyline points="0,51 0,158 88,209 176,158 176,51" />
          <line x1="88" y1="102" x2="88" y2="209" />
        </g>
        <g transform="translate(170, 0)">
          <polygon points="88,0 176,51 88,102 0,51" fill="#ffffff" />
          <polyline
            points="0,51 0,158 88,209 176,158 176,51"
            fill="#ffffff"
          />
          <polygon points="88,0 176,51 88,102 0,51" />
          <polyline points="0,51 0,158 88,209 176,158 176,51" />
          <line x1="88" y1="102" x2="88" y2="209" />
        </g>
      </g>
    </svg>
  );
}

interface SignupAdvancedViewProps {
  language: string;
  languages: string[];
  onSelectLanguage: (lang: string) => void;
  onGoSignIn: () => void;
  onGoNewSignup: () => void;
  onOpenFeedback: () => void;
  onRegister: (payload: {
    username: string;
    email: string;
    password: string;
    role: "root" | "iam";
  }) => Promise<void>;
}

export function SignupAdvancedView({
  language,
  languages,
  onSelectLanguage,
  onGoSignIn,
  onGoNewSignup,
  onOpenFeedback,
  onRegister,
}: SignupAdvancedViewProps) {
  const [langOpen, setLangOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [email, setEmail] = useState("");
  const [accountName, setAccountName] = useState("");
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(30);
  const [sentVia, setSentVia] = useState<
    "smtp" | "resend" | "brevo" | "mock" | null
  >(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [verifiedBanner, setVerifiedBanner] = useState(true);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Contact Information (step 2 of 5)
  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [countryCode, setCountryCode] = useState("+1");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("United States");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [city, setCity] = useState("");
  const [stateRegion, setStateRegion] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (step !== 2 || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, countdown]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const sendOtpToEmail = async () => {
    setError("");
    setSendingOtp(true);
    try {
      const res = await api.sendOtp({
        email: email.trim(),
        account_name: accountName.trim(),
      });
      setSentVia(res.sent_via);
      setPreviewCode(res.preview_code);
      setCountdown(30);
      setCode("");
      return true;
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to send verification code."
      );
      return false;
    } finally {
      setSendingOtp(false);
    }
  };

  const handleStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !accountName.trim()) {
      setError("Enter both root user email address and AWS account name.");
      return;
    }
    const ok = await sendOtpToEmail();
    if (ok) {
      setStep(2);
    }
  };

  const handleStep2Verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!code.trim()) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    setVerifyingOtp(true);
    try {
      await api.verifyOtp({ email: email.trim(), code: code.trim() });
      setVerifiedBanner(true);
      setEmailModalOpen(false);
      setStep(3);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "The verification code you entered is incorrect."
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleStep3Password = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 4) {
      setError("Password must be at least 4 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setStep(4);
  };

  const handleStep4Contact = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!agreedTerms) {
      setError(
        "You must agree to the terms of the AWS Customer Agreement to continue."
      );
      return;
    }
    setStep(5);
  };

  const handleChoosePlan = async () => {
    setError("");
    setSubmitting(true);
    try {
      await onRegister({
        username: accountName.trim(),
        email: email.trim(),
        password,
        role: "root",
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not create AWS account."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const passwordsMatch =
    password.length > 0 && confirmPassword.length > 0 && password === confirmPassword;

  // Step 4: Contact Information (step 2 of 5)
  if (step === 4) {
    return (
      <div className="min-h-screen bg-white px-4 py-6 text-[#16191f]">
        <div className="mx-auto flex max-w-[960px] flex-col items-center">
          {/* Top Bar */}
          <div className="flex w-full flex-wrap items-start justify-between gap-3">
            <div className="hidden sm:block sm:w-32" />
            <svg
              width="76"
              height="46"
              viewBox="0 0 136 80"
              aria-label="aws"
              className="mt-4 overflow-visible"
            >
              <text
                x="68"
                y="45"
                textAnchor="middle"
                fontFamily='"Segoe UI", "Helvetica Neue", Arial, sans-serif'
                fontWeight="600"
                fontSize="55"
                letterSpacing="-1.6"
                fill="#16191f"
              >
                aws
              </text>
              <path
                d="M 18 55.5 C 46 68, 84 68.5, 111.5 55 C 113.3 54.2, 114.3 55.2, 112.7 56.7 C 85 72.2, 45 72, 17.2 57.2 C 15.9 56.5, 16.7 55, 18 55.5 Z"
                fill="#ff9900"
              />
              <path
                d="M 104 51.8 C 111.5 51.3, 116.8 52.6, 117.7 54.3 C 118.4 55.9, 115.2 61.3, 110.5 64.7 C 109.2 65.6, 108 64.8, 108.8 63.3 C 111.1 59.2, 112.3 56.4, 111.4 55.3 C 110.6 54.3, 107.1 54, 104.2 53.8 C 102.8 53.7, 102.7 51.9, 104 51.8 Z"
                fill="#ff9900"
              />
            </svg>

            <div className="flex items-start gap-6 text-[12px]">
              <div>
                <div className="text-[#414d5c]">How is your experience?</div>
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="font-medium text-[#0972d3] hover:underline"
                >
                  Provide Feedback
                </button>
              </div>
              <div className="relative border-l border-[#d5dbdb] pl-5">
                <div className="text-[#414d5c]">Language</div>
                <button
                  type="button"
                  onClick={() => setLangOpen((v) => !v)}
                  className="font-bold text-[#16191f]"
                >
                  {language} ▾
                </button>
                {langOpen && (
                  <div className="absolute right-0 top-full z-30 mt-1 w-40 rounded border border-[#d5dbdb] bg-white py-1 shadow-lg">
                    {languages.map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => {
                          onSelectLanguage(l);
                          setLangOpen(false);
                        }}
                        className="block w-full px-3 py-1.5 text-left hover:bg-[#f2f8fd]"
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Centered Contact Information Form */}
          <form
            onSubmit={handleStep4Contact}
            className="mt-8 w-full max-w-[360px] space-y-4 pb-10"
          >
            <h1 className="text-[26px] font-normal leading-8">
              Sign up for AWS
            </h1>
            <h2 className="text-[16px] font-bold">Contact Information</h2>

            {error && (
              <div className="flex items-start gap-2 rounded-[6px] border border-[#d91515] bg-[#fdf3f1] p-2.5 text-[12.5px] text-[#d91515]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-[34px] w-full rounded-[3px] border border-[#879596] px-3 text-[13px] focus:border-[#0972d3] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Organization name - <span className="italic">optional</span>
              </label>
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="h-[34px] w-full rounded-[3px] border border-[#879596] px-3 text-[13px] focus:border-[#0972d3] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-5">
                <label className="mb-1 block text-[13px] font-medium">
                  Country Code
                </label>
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="h-[34px] w-full rounded-[3px] border border-[#879596] bg-white px-2 text-[13px]"
                >
                  <option value="+1">🇺🇸 +1</option>
                  <option value="+91">🇮🇳 +91</option>
                  <option value="+44">🇬🇧 +44</option>
                  <option value="+61">🇦🇺 +61</option>
                  <option value="+49">🇩🇪 +49</option>
                  <option value="+81">🇯🇵 +81</option>
                </select>
              </div>
              <div className="col-span-7">
                <label className="mb-1 block text-[13px] font-medium">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="222-333-4444"
                  className="h-[34px] w-full rounded-[3px] border border-[#879596] px-3 text-[13px] placeholder:italic placeholder:text-[#687078] focus:border-[#0972d3] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Country or Region
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="h-[34px] w-full rounded-[3px] border border-[#879596] bg-white px-2.5 text-[13px]"
              >
                <option value="United States">United States</option>
                <option value="India">India</option>
                <option value="United Kingdom">United Kingdom</option>
                <option value="Canada">Canada</option>
                <option value="Australia">Australia</option>
                <option value="Germany">Germany</option>
                <option value="Japan">Japan</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Address line 1
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#5f6b7a]" />
                <input
                  type="text"
                  required
                  value={address1}
                  onChange={(e) => setAddress1(e.target.value)}
                  className="h-[34px] w-full rounded-[3px] border border-[#879596] pl-8 pr-3 text-[13px] focus:border-[#0972d3] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Address line 2 - <span className="italic">optional</span>
              </label>
              <input
                type="text"
                value={address2}
                onChange={(e) => setAddress2(e.target.value)}
                placeholder="Apartment, suite, unit, building, floor, etc."
                className="h-[34px] w-full rounded-[3px] border border-[#879596] px-3 text-[13px] placeholder:italic placeholder:text-[#687078] focus:border-[#0972d3] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-[34px] w-full rounded-[3px] border border-[#879596] px-3 text-[13px] focus:border-[#0972d3] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                State, Province, or Region
              </label>
              <input
                type="text"
                required
                value={stateRegion}
                onChange={(e) => setStateRegion(e.target.value)}
                placeholder="Select or enter state / province"
                className="h-[34px] w-full rounded-[3px] border border-[#879596] px-3 text-[13px] placeholder:text-[#687078] focus:border-[#0972d3] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-medium">
                Postal Code
              </label>
              <input
                type="text"
                required
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="h-[34px] w-full rounded-[3px] border border-[#879596] px-3 text-[13px] focus:border-[#0972d3] focus:outline-none"
              />
            </div>

            <label className="flex items-start gap-2.5 pt-1 text-[13px] leading-[18px]">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0972d3]"
              />
              <span>
                I have read and agree to the terms of the{" "}
                <a
                  href="https://aws.amazon.com/agreement/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-[#0972d3] underline"
                >
                  AWS Customer Agreement
                  <ExternalLink className="h-3 w-3" />
                </a>
                .
              </span>
            </label>

            <button
              type="submit"
              className="h-[36px] w-full rounded-[3px] bg-[#ff9900] text-[13px] font-bold text-[#0f1b2a] hover:bg-[#ec8e00]"
            >
              Agree and Continue (step 2 of 5)
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Step 5: Choose your account plan (Free / Paid)
  if (step === 5) {
    return (
      <div className="min-h-screen bg-white px-4 py-6 text-[#16191f]">
        {/* Top bar matching signup.aws.amazon.com/billing/signup */}
        <div className="mx-auto flex max-w-[960px] flex-col items-center">
          <div className="flex w-full flex-wrap items-start justify-between gap-3">
            <div className="hidden sm:block sm:w-32" />
            <svg
              width="76"
              height="46"
              viewBox="0 0 136 80"
              aria-label="aws"
              className="mt-4 overflow-visible"
            >
              <text
                x="68"
                y="45"
                textAnchor="middle"
                fontFamily='"Segoe UI", "Helvetica Neue", Arial, sans-serif'
                fontWeight="600"
                fontSize="55"
                letterSpacing="-1.6"
                fill="#16191f"
              >
                aws
              </text>
              <path
                d="M 18 55.5 C 46 68, 84 68.5, 111.5 55 C 113.3 54.2, 114.3 55.2, 112.7 56.7 C 85 72.2, 45 72, 17.2 57.2 C 15.9 56.5, 16.7 55, 18 55.5 Z"
                fill="#ff9900"
              />
              <path
                d="M 104 51.8 C 111.5 51.3, 116.8 52.6, 117.7 54.3 C 118.4 55.9, 115.2 61.3, 110.5 64.7 C 109.2 65.6, 108 64.8, 108.8 63.3 C 111.1 59.2, 112.3 56.4, 111.4 55.3 C 110.6 54.3, 107.1 54, 104.2 53.8 C 102.8 53.7, 102.7 51.9, 104 51.8 Z"
                fill="#ff9900"
              />
            </svg>

            <div className="flex items-start gap-6 text-[12px]">
              <div>
                <div className="text-[#414d5c]">How is your experience?</div>
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="font-medium text-[#0972d3] hover:underline"
                >
                  Provide Feedback
                </button>
              </div>
              <div className="relative border-l border-[#d5dbdb] pl-5">
                <div className="text-[#414d5c]">Language</div>
                <button
                  type="button"
                  onClick={() => setLangOpen((v) => !v)}
                  className="font-bold text-[#16191f]"
                >
                  {language} ▾
                </button>
                {langOpen && (
                  <div className="absolute right-0 top-full z-30 mt-1 w-40 rounded border border-[#d5dbdb] bg-white py-1 shadow-lg">
                    {languages.map((l) => (
                      <button
                        key={l}
                        type="button"
                        onClick={() => {
                          onSelectLanguage(l);
                          setLangOpen(false);
                        }}
                        className="block w-full px-3 py-1.5 text-left hover:bg-[#f2f8fd]"
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-8 w-full max-w-[780px]">
            <h1 className="text-[26px] font-bold">Sign up for AWS</h1>
            <h2 className="mt-2 text-[16px] font-bold">
              Choose your account plan
            </h2>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-[#d91515] bg-[#fdf3f1] p-3 text-[13px] text-[#d91515]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="ml-auto font-bold underline"
                >
                  Use different email
                </button>
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Free Plan Card */}
              <div className="flex flex-col justify-between rounded-[12px] border border-[#eaeded] bg-white p-6 shadow-sm">
                <div>
                  <div className="mb-4 flex h-24 items-center justify-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#eff6fc] text-[#0972d3]">
                      <svg
                        width="44"
                        height="44"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      >
                        <path d="M12 2L2 7l10 5 10-5-10-5z" />
                        <path d="M2 17l10 5 10-5" />
                        <path d="M2 12l10 5 10-5" />
                      </svg>
                    </div>
                  </div>
                  <h3 className="text-[18px] font-bold">Free (6 months)</h3>
                  <p className="mt-1 text-[13px] text-[#5f6b7a]">
                    Learn, experiment, and build prototypes
                  </p>
                  <ul className="mt-4 space-y-2.5 text-[13px]">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[#037f0c]" />
                      <span>Receive up to $200 in credits</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[#037f0c]" />
                      <span>Includes free usage of select services</span>
                    </li>
                    <li className="flex items-center gap-2 text-[#5f6b7a]">
                      <X className="h-4 w-4 shrink-0" />
                      <span>Workloads scale beyond credit thresholds</span>
                    </li>
                    <li className="flex items-center gap-2 text-[#5f6b7a]">
                      <X className="h-4 w-4 shrink-0" />
                      <span>Access to all AWS services and features</span>
                    </li>
                  </ul>
                  <div className="mt-5 flex items-start gap-2 text-[12px] text-[#5f6b7a]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      After the 6 month free period or when all credits are
                      used, you can choose to upgrade to a paid plan.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleChoosePlan}
                  className="mt-6 h-9 w-full rounded-[4px] border border-[#aab7b8] bg-white text-[13px] font-bold text-[#16191f] hover:bg-[#f2f3f3] disabled:opacity-50"
                >
                  {submitting ? "Creating account..." : "Choose free plan"}
                </button>
              </div>

              {/* Paid Plan Card */}
              <div className="flex flex-col justify-between rounded-[12px] border border-[#eaeded] bg-white p-6 shadow-sm">
                <div>
                  <div className="mb-4 flex h-24 items-center justify-center">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#fff5e6] text-[#ec7211]">
                      <svg
                        width="44"
                        height="44"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      >
                        <circle cx="12" cy="12" r="9" />
                        <path d="M8 12l3 3 5-6" />
                      </svg>
                    </div>
                  </div>
                  <h3 className="text-[18px] font-bold">Paid</h3>
                  <p className="mt-1 text-[13px] text-[#5f6b7a]">
                    Develop production-ready workloads
                  </p>
                  <ul className="mt-4 space-y-2.5 text-[13px]">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[#037f0c]" />
                      <span>Receive up to $200 in credits</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[#037f0c]" />
                      <span>Includes free usage of select services</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[#037f0c]" />
                      <span>Workloads scale beyond credit thresholds</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[#037f0c]" />
                      <span>Access to all AWS services and features</span>
                    </li>
                  </ul>
                  <div className="mt-5 flex items-start gap-2 text-[12px] text-[#5f6b7a]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      After all of your credits are used, you are charged using
                      pay-as-you-go pricing.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleChoosePlan}
                  className="mt-6 h-9 w-full rounded-[4px] bg-[#ff9900] text-[13px] font-bold text-[#0f1b2a] hover:bg-[#ec8e00] disabled:opacity-50"
                >
                  {submitting ? "Creating account..." : "Choose paid plan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center bg-white px-4 pb-10 pt-5 text-[#16191f]">
      <AwsSignupBackdrop />

      {/* Top-right English dropdown */}
      <div className="relative z-20 flex w-full max-w-[1160px] justify-end">
        <div className="relative">
          <button
            type="button"
            onClick={() => setLangOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0972d3] hover:underline"
          >
            <span>{language}</span>
            <span className="text-[10px] leading-none">
              {langOpen ? "▲" : "▼"}
            </span>
          </button>

          {langOpen && (
            <div className="absolute right-0 top-full z-30 mt-1.5 w-44 rounded-[8px] border border-[#d5dbdb] bg-white py-1 text-left text-[13px] font-normal text-[#16191f] shadow-xl">
              {languages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    onSelectLanguage(lang);
                    setLangOpen(false);
                  }}
                  className={`block w-full px-3.5 py-1.5 text-left hover:bg-[#f2f8fd] ${
                    language === lang ? "font-bold text-[#0972d3]" : ""
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Centered AWS Logo */}
      <div className="relative z-10 mt-1 mb-7 flex flex-col items-center select-none">
        <svg
          width="116"
          height="68"
          viewBox="0 0 136 80"
          aria-label="aws"
          className="overflow-visible"
        >
          <text
            x="68"
            y="45"
            textAnchor="middle"
            fontFamily='"Segoe UI", "Helvetica Neue", Arial, sans-serif'
            fontWeight="600"
            fontSize="55"
            letterSpacing="-1.6"
            fill="#16191f"
          >
            aws
          </text>
          <path
            d="M 18 55.5 C 46 68, 84 68.5, 111.5 55 C 113.3 54.2, 114.3 55.2, 112.7 56.7 C 85 72.2, 45 72, 17.2 57.2 C 15.9 56.5, 16.7 55, 18 55.5 Z"
            fill="#ff9900"
          />
          <path
            d="M 104 51.8 C 111.5 51.3, 116.8 52.6, 117.7 54.3 C 118.4 55.9, 115.2 61.3, 110.5 64.7 C 109.2 65.6, 108 64.8, 108.8 63.3 C 111.1 59.2, 112.3 56.4, 111.4 55.3 C 110.6 54.3, 107.1 54, 104.2 53.8 C 102.8 53.7, 102.7 51.9, 104 51.8 Z"
            fill="#ff9900"
          />
        </svg>
      </div>

      {/* Blue Info Alert Banner (shown on step 1) */}
      {step === 1 && (
        <div className="relative z-10 mb-8 w-full max-w-[740px] rounded-[10px] border border-[#0972d3] bg-[#eff6fc] px-5 py-4 text-[13.5px] leading-[20px] text-[#16191f]">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#0972d3] text-[12px] font-bold text-[#0972d3]">
              i
            </span>
            <div className="space-y-3">
              <p>
                <strong>First time AWS user?</strong>{" "}
                <button
                  type="button"
                  onClick={onGoNewSignup}
                  className="text-[#0972d3] hover:underline"
                >
                  Sign up for AWS (new)
                </button>{" "}
                and build using AWS accounts with preconfigured defaults.
              </p>
              <p>
                <strong>Advanced user?</strong> You&apos;re in the right place.
                Sign up here to create an AWS account where you have complete
                control over the initial account configuration and where your
                content is stored.
              </p>
              <p>
                <strong>Not sure?</strong>{" "}
                <a
                  href="https://docs.aws.amazon.com/accounts/latest/reference/manage-acct-creating.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#0972d3] underline"
                >
                  Compare sign-up options
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>{" "}
                to figure out what sign up is right for you.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Borderless Centered Step Form */}
      <div className="relative z-10 w-full max-w-[330px]">
        <h1 className="text-[22px] font-bold leading-[28px] text-[#16191f]">
          {step === 1 ? "Sign up for AWS (advanced)" : "Sign up for AWS"}
        </h1>

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-[#d91515] bg-[#fdf3f1] p-3 text-[12.5px] text-[#16191f]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#d91515]" />
            <span>{error}</span>
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleStep1} className="mt-5 space-y-5">
            <div>
              <label className="block text-[13px] font-bold text-[#16191f]">
                Root user email address
              </label>
              <p className="mt-1 mb-2 text-[12px] leading-[16px] text-[#5f6b7a]">
                Used for account recovery and as described in the{" "}
                <a
                  href="https://aws.amazon.com/privacy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-[#0972d3] underline"
                >
                  AWS Privacy Notice
                  <ExternalLink className="h-3 w-3" />
                </a>
              </p>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-[34px] w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[13px] text-[#16191f] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold text-[#16191f]">
                AWS account name
              </label>
              <p className="mt-1 mb-2 text-[12px] leading-[16px] text-[#5f6b7a]">
                Choose a name for your account. You can change this name in your
                account settings after you sign up.
              </p>
              <input
                type="text"
                required
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="h-[34px] w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[13px] text-[#16191f] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
              />
            </div>

            <button
              type="submit"
              disabled={sendingOtp}
              className="h-[36px] w-full rounded-full bg-[#ff9900] text-[13px] font-bold text-[#0f1b2a] transition-colors hover:bg-[#ec8e00] disabled:opacity-50"
            >
              {sendingOtp ? "Sending verification code..." : "Verify email address"}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleStep2Verify} className="mt-4 space-y-4">
            <h2 className="text-[18px] font-bold">Confirm you are you</h2>
            <p className="text-[13px] text-[#414d5c]">
              Making sure you are secure -- it&apos;s what we do.
            </p>
            <p className="text-[13px] leading-[19px]">
              We sent an email with a verification code to{" "}
              <strong>{email}</strong>.{" "}
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError("");
                }}
                className="font-bold text-[#0972d3] hover:underline"
              >
                (not you?)
              </button>
            </p>
            <p className="text-[13px] text-[#414d5c]">
              Enter it below to confirm your email.
            </p>

            <div>
              <label className="mb-1.5 block text-[13px] font-bold">
                Verification code
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter 6-digit code"
                className="h-[36px] w-full rounded-[8px] border-[1.5px] border-[#0972d3] bg-white px-3 text-[14px] tracking-widest focus:outline-none"
              />
              {sentVia === "mock" && previewCode && (
                <div className="mt-2 rounded-[8px] border border-[#0972d3] bg-[#eff6fc] px-3 py-2 text-[12px] text-[#16191f]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-[#0972d3]">
                      <Mail className="h-3.5 w-3.5" />
                      Simulated Email Inbox (SMTP not set)
                    </span>
                    <button
                      type="button"
                      onClick={() => setEmailModalOpen(true)}
                      className="font-bold text-[#0972d3] underline"
                    >
                      Open email
                    </button>
                  </div>
                  <div className="mt-1">
                    Verification code:{" "}
                    <span className="font-mono font-bold tracking-wider">
                      {previewCode}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={verifyingOtp}
              className="h-[36px] w-full rounded-full bg-[#ff9900] text-[13px] font-bold text-[#0f1b2a] hover:bg-[#ec8e00] disabled:opacity-50"
            >
              {verifyingOtp ? "Verifying..." : "Verify"}
            </button>

            <button
              type="button"
              disabled={countdown > 0 || sendingOtp}
              onClick={sendOtpToEmail}
              className={`h-[36px] w-full rounded-full border-[1.5px] bg-white text-[13px] font-bold ${
                countdown > 0
                  ? "cursor-not-allowed border-[#aab7b8] text-[#879596]"
                  : "border-[#0972d3] text-[#0972d3] hover:bg-[#0972d3]/5"
              }`}
            >
              {sendingOtp
                ? "Sending..."
                : countdown > 0
                ? `Resend Code ${formatTimer(countdown)}`
                : "Resend Code"}
            </button>

            <div className="pt-1 text-[13px]">
              <div className="font-normal">Didn&apos;t get the code?</div>
              <ul className="mt-1 list-disc pl-5 text-[12.5px] text-[#414d5c]">
                <li>Codes can take up to 5 minutes to arrive.</li>
                <li>Check your spam folder.</li>
              </ul>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleStep3Password} className="mt-4 space-y-4">
            <h2 className="text-[18px] font-bold">Create your password</h2>

            {verifiedBanner && (
              <div className="flex items-start justify-between gap-2 rounded-[10px] border border-[#037f0c] bg-[#f2f8f0] px-3.5 py-3 text-[13px] text-[#16191f]">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#037f0c]" />
                  <span>
                    It&apos;s you! Your email address has been successfully
                    verified.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setVerifiedBanner(false)}
                  className="text-[#414d5c] hover:text-black"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <p className="text-[12.5px] leading-[18px] text-[#414d5c]">
              Your password provides you with sign in access to AWS, so
              it&apos;s important we get it right.
            </p>

            <div>
              <label className="mb-1 block text-[13px] font-bold">
                Root user password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-[34px] w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[13px] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-bold">
                Confirm root user password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={4}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-[34px] w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[13px] text-[#16191f] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
              />
              <div className="mt-2 flex items-center justify-between text-[12.5px]">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={(e) => setShowPassword(e.target.checked)}
                    className="h-4 w-4 accent-[#0972d3]"
                  />
                  <span>Show password</span>
                </label>
                {passwordsMatch && (
                  <span className="font-semibold text-[#037f0c]">Matches</span>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="h-[36px] w-full rounded-full bg-[#ff9900] text-[13px] font-bold text-[#0f1b2a] hover:bg-[#ec8e00]"
            >
              Continue (step 1 of 5)
            </button>
          </form>
        )}

        {step !== 2 && (
          <>
            <div className="my-4 text-center text-[13px] font-bold uppercase text-[#16191f]">
              OR
            </div>

            <button
              type="button"
              onClick={onGoSignIn}
              className="h-[36px] w-full rounded-full border-[1.5px] border-[#0972d3] bg-white text-[13px] font-bold text-[#0972d3] transition-colors hover:bg-[#0972d3]/5"
            >
              Sign in to an existing AWS account
            </button>
          </>
        )}

        <p className="mt-5 text-[12px] leading-[17px] text-[#5f6b7a]">
          This site uses essential cookies. See our{" "}
          <a
            href="https://aws.amazon.com/legal/cookies/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-[#0972d3] underline"
          >
            Cookie Notice
            <ExternalLink className="h-3 w-3" />
          </a>{" "}
          for more information.
        </p>
      </div>

      {/* Signup Footer */}
      <footer className="relative z-10 mt-12 flex flex-col items-center gap-2 text-center text-[12px] text-[#5f6b7a]">
        <div className="flex items-center gap-2">
          <a
            href="https://aws.amazon.com/privacy/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#0972d3] hover:underline"
          >
            Privacy Policy
            <ExternalLink className="h-3 w-3" />
          </a>
          <span className="text-[#879596]">|</span>
          <a
            href="https://aws.amazon.com/terms/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#0972d3] hover:underline"
          >
            Terms of Use
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div>
          Amazon Web Services, Inc. or its affiliates. All rights reserved.
        </div>
      </footer>

      {emailModalOpen && previewCode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="simulated-email-title"
        >
          <div className="w-full max-w-md rounded-[10px] border border-[#d5dbdb] bg-white text-[#16191f] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#d5dbdb] px-5 py-3.5">
              <div>
                <h3 id="simulated-email-title" className="text-[16px] font-bold">
                  AWS Email Verification Code
                </h3>
                <p className="text-[12px] text-[#5f6b7a]">
                  From: no-reply@signup.aws.amazon.com · To: {email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalOpen(false)}
                className="rounded p-1 text-[#5f6b7a] hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 px-5 py-4 text-[13px] leading-5">
              <p>Hello {accountName || "AWS Customer"},</p>
              <p>
                Thank you for signing up for AWS. Enter the verification code
                below to confirm your email address:
              </p>
              <div className="rounded-[8px] border border-[#d5dbdb] bg-[#f8f9fa] py-3 text-center font-mono text-[24px] font-bold tracking-[0.25em] text-[#16191f]">
                {previewCode}
              </div>
              <p className="text-[11.5px] text-[#5f6b7a]">
                Tip: Configure <code>SMTP_HOST</code>, <code>SMTP_USER</code>,
                and <code>SMTP_PASSWORD</code> in <code>backend/.env</code> to
                deliver real emails directly to your inbox.
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#d5dbdb] px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  setCode(previewCode);
                  setEmailModalOpen(false);
                }}
                className="rounded-full bg-[#ff9900] px-4 py-1.5 text-[13px] font-bold text-[#0f1b2a] hover:bg-[#ec8e00]"
              >
                Copy &amp; Fill Code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
