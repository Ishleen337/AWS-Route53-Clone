"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Upload,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { SignupNewView } from "@/components/SignupNewView";
import { SignupAdvancedView } from "@/components/SignupAdvancedView";

const LANGUAGES = [
  "English",
  "Deutsch",
  "Español",
  "Français",
  "日本語",
  "한국어",
  "Português",
  "中文(简体)",
];

function AwsSignInBackdrop() {
  const cubes = [
    { x: 95, y: 85, s: 1.05, o: 0.72 },
    { x: -45, y: 270, s: 1.25, o: 0.8 },
    { x: 520, y: 65, s: 1.15, o: 0.7 },
    { x: 595, y: 290, s: 1.3, o: 0.82 },
    { x: 310, y: 195, s: 1.05, o: 0.45 },
    { x: 300, y: 495, s: 1.18, o: 0.72 },
    { x: 75, y: 540, s: 1.08, o: 0.65 },
  ];

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-full w-full select-none"
      viewBox="0 0 900 760"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="awsCubeTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#fcfaf7" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id="awsCubeLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5f1ea" stopOpacity="0.9" />
          <stop offset="75%" stopColor="#f8f5ef" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="awsCubeRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#efe9df" stopOpacity="0.9" />
          <stop offset="75%" stopColor="#f5f1ea" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="900" height="760" fill="#fcfbf9" />
      {cubes.map((c, idx) => (
        <g
          key={idx}
          transform={`translate(${c.x}, ${c.y}) scale(${c.s})`}
          opacity={c.o}
        >
          <polygon
            points="90,0 180,52 90,104 0,52"
            fill="url(#awsCubeTop)"
          />
          <polygon
            points="0,52 90,104 90,216 0,164"
            fill="url(#awsCubeLeft)"
          />
          <polygon
            points="180,52 90,104 90,216 180,164"
            fill="url(#awsCubeRight)"
          />
        </g>
      ))}
    </svg>
  );
}

export function LoginView() {
  const { login, register } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup" | "signup-new">("signin");
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<"root" | "iam">("root");
  const [notSureOpen, setNotSureOpen] = useState(false);

  const [accountId, setAccountId] = useState("");
  const [rootEmail, setRootEmail] = useState("");
  const [iamUsername, setIamUsername] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Footer dropdowns & feedback modal
  const [multiSessionEnabled, setMultiSessionEnabled] = useState(false);
  const [multiSessionOpen, setMultiSessionOpen] = useState(false);
  const [language, setLanguage] = useState("English");
  const [langOpen, setLangOpen] = useState(false);

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackType, setFeedbackType] = useState("");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackSatisfied, setFeedbackSatisfied] = useState<"yes" | "no" | "">(
    ""
  );
  const [feedbackEmail, setFeedbackEmail] = useState("");
  const [feedbackFile, setFeedbackFile] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (role === "root" && !rootEmail.trim()) {
      setError("Enter your root user email address.");
      return;
    }
    if (role === "iam" && !accountId.trim()) {
      setError("Enter a 12-digit AWS account ID or account alias.");
      return;
    }
    setStep(2);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login({
        account_id: accountId.trim() || "1234-5678-9012",
        username: role === "root" ? rootEmail.trim() : iamUsername.trim(),
        password,
        role,
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to reach authentication service."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackSubmitted(true);
    setTimeout(() => {
      setFeedbackOpen(false);
      setFeedbackSubmitted(false);
      setFeedbackType("");
      setFeedbackMessage("");
      setFeedbackSatisfied("");
      setFeedbackEmail("");
      setFeedbackFile("");
    }, 1200);
  };

  const feedbackModal = feedbackOpen ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
    >
      <div className="w-full max-w-lg rounded-[10px] border border-[#d5dbdb] bg-white text-[#16191f] shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#d5dbdb] px-5 py-4">
          <div>
            <h2 id="feedback-modal-title" className="text-[18px] font-bold">
              Feedback for AWS Sign-in
            </h2>
            <p className="mt-0.5 text-[12px] text-[#5f6b7a]">
              Thank you for taking the time to provide feedback.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackOpen(false)}
            className="rounded p-1 text-[#5f6b7a] hover:bg-black/5"
            aria-label="Close feedback modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {feedbackSubmitted ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
            <CheckCircle2 className="h-10 w-10 text-[#037f0c]" />
            <div className="text-[16px] font-bold">
              Feedback submitted — thank you!
            </div>
          </div>
        ) : (
          <form onSubmit={handleFeedbackSubmit} className="space-y-4 px-5 py-4">
            <div>
              <label className="mb-1 block text-[13px] font-bold">Type</label>
              <select
                required
                value={feedbackType}
                onChange={(e) => setFeedbackType(e.target.value)}
                className="h-9 w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[13px]"
              >
                <option value="">
                  Choose the type of feedback you are submitting.
                </option>
                <option value="feature">Feature request</option>
                <option value="bug">Report an issue</option>
                <option value="general">General feedback</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-bold">
                Enter your message below
              </label>
              <textarea
                rows={3}
                required
                maxLength={1000}
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                className="w-full rounded-[6px] border border-[#879596] bg-white p-2.5 text-[13px]"
              />
              <p className="mt-1 text-[11px] text-[#5f6b7a]">
                {1000 - feedbackMessage.length} characters available. Do not
                disclose any personal, commercially sensitive, or confidential
                information.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-bold">
                Are you satisfied with your experience?
              </label>
              <div className="space-y-1 text-[13px]">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="satisfied"
                    checked={feedbackSatisfied === "yes"}
                    onChange={() => setFeedbackSatisfied("yes")}
                    className="accent-[#0972d3]"
                  />
                  Yes
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="satisfied"
                    checked={feedbackSatisfied === "no"}
                    onChange={() => setFeedbackSatisfied("no")}
                    className="accent-[#0972d3]"
                  />
                  No
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[13px] font-bold">
                We may want to contact you about your feedback. If you agree,
                provide your email address. -{" "}
                <span className="font-normal italic">optional</span>
              </label>
              <input
                type="email"
                value={feedbackEmail}
                onChange={(e) => setFeedbackEmail(e.target.value)}
                placeholder="email@example.com"
                className="h-9 w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[13px]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[13px] font-bold">
                File attachment
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0972d3] px-3.5 py-1 text-[13px] font-bold text-[#0972d3] hover:bg-[#0972d3]/5">
                <Upload className="h-3.5 w-3.5" />
                Choose files
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) =>
                    setFeedbackFile(e.target.files?.[0]?.name || "")
                  }
                />
              </label>
              <span className="ml-2 text-[11px] text-[#5f6b7a]">
                {feedbackFile || "File size cannot be more than 100MB"}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-[#d5dbdb] pt-3">
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="rounded-full px-4 py-1.5 text-[13px] font-bold text-[#0972d3] hover:bg-black/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#ff9900] px-5 py-1.5 text-[13px] font-bold text-[#0f1b2a] hover:bg-[#ec8e00]"
              >
                Submit
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  ) : null;

  if (mode === "signup-new") {
    return (
      <>
        <SignupNewView
          language={language}
          languages={LANGUAGES}
          onSelectLanguage={setLanguage}
          onGoSignIn={() => {
            setMode("signin");
            setStep(1);
            setError("");
          }}
          onGoAdvanced={() => {
            setMode("signup");
            setError("");
          }}
          onOpenFeedback={() => setFeedbackOpen(true)}
          onLogin={login}
          onRegister={register}
        />
        {feedbackModal}
      </>
    );
  }

  if (mode === "signup") {
    return (
      <>
        <SignupAdvancedView
          language={language}
          languages={LANGUAGES}
          onSelectLanguage={setLanguage}
          onGoSignIn={() => {
            setMode("signin");
            setStep(1);
            setError("");
          }}
          onGoNewSignup={() => {
            setMode("signup-new");
            setError("");
          }}
          onOpenFeedback={() => setFeedbackOpen(true)}
          onRegister={register}
        />
        {feedbackModal}
      </>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center overflow-x-hidden bg-[#fcfbf9] px-4 pb-12 pt-[34px] text-[#16191f]">
      <AwsSignInBackdrop />

      {/* Gentle top fade behind AWS logo */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28"
        style={{
          background:
            "linear-gradient(to bottom, rgba(255,255,255,0.85) 0%, rgba(252,251,249,0) 100%)",
        }}
      />

      {/* Main Centered AWS Sign-In Column */}
      <div className="relative z-10 flex w-full max-w-[376px] flex-col items-center">
        {/* Authentic AWS Logo (aligned vertically with signin.aws.amazon.com) */}
        <div className="mb-[26px] flex flex-col items-center select-none">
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
            {/* Tapered AWS Smile Path */}
            <path
              d="M 18 55.5 C 46 68, 84 68.5, 111.5 55 C 113.3 54.2, 114.3 55.2, 112.7 56.7 C 85 72.2, 45 72, 17.2 57.2 C 15.9 56.5, 16.7 55, 18 55.5 Z"
              fill="#ff9900"
            />
            {/* Tapered Arrowhead */}
            <path
              d="M 104 51.8 C 111.5 51.3, 116.8 52.6, 117.7 54.3 C 118.4 55.9, 115.2 61.3, 110.5 64.7 C 109.2 65.6, 108 64.8, 108.8 63.3 C 111.1 59.2, 112.3 56.4, 111.4 55.3 C 110.6 54.3, 107.1 54, 104.2 53.8 C 102.8 53.7, 102.7 51.9, 104 51.8 Z"
              fill="#ff9900"
            />
          </svg>
        </div>

        {/* Sign In Card */}
        <div className="w-full rounded-[12px] border border-[#c8cdd2] bg-white px-[24px] py-[30px] shadow-[0_2px_8px_rgba(0,0,0,0.06)]">
          <h1 className="text-[22px] font-bold leading-[28px] text-[#16191f]">
            Sign In
          </h1>
              <p className="mt-2.5 text-[14px] font-normal leading-[20px] text-[#414d5c]">
                Access your AWS account by user type.
              </p>

              {error && (
                <div className="mt-3 flex items-start gap-2 rounded-[6px] border border-[#d91515] bg-[#d91515]/10 p-2.5 text-[12px] text-[#d91515]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {step === 1 ? (
                <form onSubmit={handleNext} className="mt-5">
                  {/* User type + (not sure?) popover */}
                  <div className="relative">
                    <div className="mb-3 flex items-center gap-1 text-[14px] font-normal text-[#16191f]">
                      <span>User type</span>
                      <button
                        type="button"
                        onClick={() => setNotSureOpen((v) => !v)}
                        className="border-b border-dotted border-[#5f6b7a] text-[14px] font-normal text-[#16191f] hover:opacity-80"
                      >
                        (not sure?)
                      </button>
                    </div>

                    {notSureOpen && (
                      <div className="absolute left-8 top-7 z-30 w-72 rounded-[8px] border border-[#d5dbdb] bg-white p-4 shadow-xl">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-[14px] font-bold text-[#16191f]">
                            Sign in to AWS
                          </h3>
                          <button
                            type="button"
                            onClick={() => setNotSureOpen(false)}
                            className="rounded p-0.5 text-[#5f6b7a] hover:bg-black/5"
                            aria-label="Close help popover"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1.5 text-[12px] leading-4 text-[#414d5c]">
                          Sign in depends on your AWS user type. You can manage
                          an AWS account as a root user, an IAM user, a user in
                          IAM Identity Center, or a federated identity.
                        </p>
                        <a
                          href="https://docs.aws.amazon.com/signin/latest/userguide/how-to-choose-user-type.html"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold text-[#0972d3] underline"
                        >
                          Learn more
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}

                    {/* Stacked Radio Cards */}
                    <div className="space-y-3">
                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-[8px] border px-4 py-3.5 transition-colors ${
                          role === "root"
                            ? "border-[#0972d3] bg-[#eff6fc] ring-1 ring-[#0972d3]"
                            : "border-[#aab7b8] bg-white hover:border-[#879596]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="userType"
                          checked={role === "root"}
                          onChange={() => {
                            setRole("root");
                            setError("");
                          }}
                          className="mt-0.5 h-4 w-4 accent-[#0972d3]"
                        />
                        <div>
                          <div className="text-[14px] font-bold leading-5 text-[#16191f]">
                            Root user
                          </div>
                          <p className="mt-0.5 text-[12px] leading-[16px] text-[#414d5c]">
                            Account owner that performs tasks requiring
                            unrestricted access.
                          </p>
                        </div>
                      </label>

                      <label
                        className={`flex cursor-pointer items-start gap-2.5 rounded-[8px] border px-4 py-3.5 transition-colors ${
                          role === "iam"
                            ? "border-[#0972d3] bg-[#eff6fc] ring-1 ring-[#0972d3]"
                            : "border-[#aab7b8] bg-white hover:border-[#879596]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="userType"
                          checked={role === "iam"}
                          onChange={() => {
                            setRole("iam");
                            setError("");
                          }}
                          className="mt-0.5 h-4 w-4 accent-[#0972d3]"
                        />
                        <div>
                          <div className="text-[14px] font-semibold leading-5 text-[#16191f]">
                            IAM user
                          </div>
                          <p className="mt-0.5 text-[12px] leading-[16px] text-[#5f6b7a]">
                            User within an account that performs daily tasks.
                          </p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Step 1 Input */}
                  <div className="mt-6">
                    {role === "root" ? (
                      <div>
                        <label className="mb-1.5 block text-[14px] font-bold text-[#16191f]">
                          Email address
                        </label>
                        <input
                          type="email"
                          required
                          value={rootEmail}
                          onChange={(e) => setRootEmail(e.target.value)}
                          placeholder="username@example.com"
                          className="h-[36px] w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[14px] text-[#16191f] placeholder:italic placeholder:text-[#687078] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="mb-1.5 block text-[14px] font-bold text-[#16191f]">
                          Account ID (12 digits) or account alias
                        </label>
                        <input
                          type="text"
                          required
                          value={accountId}
                          onChange={(e) => setAccountId(e.target.value)}
                          placeholder="1234-5678-9012"
                          className="h-[36px] w-full rounded-[6px] border border-[#879596] bg-white px-3 font-mono text-[14px] text-[#16191f] placeholder:italic placeholder:text-[#687078] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Rounded Orange AWS Pill Button */}
                  <button
                    type="submit"
                    className="mt-6 h-[36px] w-full rounded-full bg-[#ff9900] text-[14px] font-bold text-[#0f1b2a] transition-colors hover:bg-[#ec8e00]"
                  >
                    Next
                  </button>
                </form>
              ) : (
                <form onSubmit={handleSignIn} className="mt-5 space-y-4">
                  <div className="flex items-center justify-between rounded-[6px] border border-[#d5dbdb] bg-[#f8f9fa] px-3 py-2 text-[12px]">
                    <div>
                      <div className="text-[11px] text-[#5f6b7a]">
                        {role === "root" ? "Root user email" : "Account ID"}
                      </div>
                      <div className="font-mono font-bold text-[#16191f]">
                        {role === "root" ? rootEmail : accountId}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1);
                        setError("");
                      }}
                      className="font-semibold text-[#0972d3] hover:underline"
                    >
                      Change
                    </button>
                  </div>

                  {role === "iam" && (
                    <div>
                      <label className="mb-1.5 block text-[14px] font-bold text-[#16191f]">
                        IAM user name
                      </label>
                      <input
                        type="text"
                        required
                        value={iamUsername}
                        onChange={(e) => setIamUsername(e.target.value)}
                        placeholder="admin"
                        className="h-[36px] w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[14px] text-[#16191f] placeholder:italic placeholder:text-[#687078] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-[14px] font-bold text-[#16191f]">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="h-[36px] w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[14px] text-[#16191f] placeholder:italic placeholder:text-[#687078] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-[36px] w-full rounded-full bg-[#ff9900] text-[14px] font-bold text-[#0f1b2a] transition-colors hover:bg-[#ec8e00] disabled:opacity-50"
                  >
                    {submitting ? "Signing in..." : "Sign in"}
                  </button>
                </form>
              )}

              {/* Centered OR */}
              <div className="my-4 text-center text-[13px] font-bold uppercase text-[#16191f]">
                OR
              </div>

              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
                className="h-[36px] w-full rounded-full border-[1.5px] border-[#0972d3] bg-white text-[14px] font-bold text-[#0972d3] transition-colors hover:bg-[#0972d3]/5"
              >
                New to AWS? Sign up
              </button>
        </div>

        {/* Legal + Working Footer Controls matching signin.aws.amazon.com */}
        <div className="mt-5 w-full text-center text-[12px] font-normal leading-[18px] text-[#5f6b7a]">
          <p>
            By continuing, you agree to{" "}
            <a
              href="https://aws.amazon.com/agreement/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0972d3] underline"
            >
              AWS Customer Agreement
            </a>{" "}
            or other agreement for AWS services, and the{" "}
            <a
              href="https://aws.amazon.com/privacy/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0972d3] underline"
            >
              Privacy Notice
            </a>
            . This site uses essential cookies. See our{" "}
            <a
              href="https://aws.amazon.com/legal/cookies/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0972d3] underline"
            >
              Cookie Notice
            </a>{" "}
            for more information.
          </p>
          <p className="mt-1">
            © 2026 Amazon Web Services, Inc. or its affiliates. All rights
            reserved.
          </p>

          <div className="mt-6 flex flex-col items-center gap-6 text-[14px] font-bold text-[#0972d3]">
            {/* Provide feedback button */}
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="hover:underline"
            >
              Provide feedback
            </button>

            {/* Multi-session dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMultiSessionOpen((v) => !v);
                  setLangOpen(false);
                }}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <span>
                  {multiSessionEnabled
                    ? "Multi-session enabled"
                    : "Multi-session disabled"}
                </span>
                <span className="text-[10px] leading-none">
                  {multiSessionOpen ? "▲" : "▼"}
                </span>
              </button>

              {multiSessionOpen && (
                <div className="absolute bottom-full left-1/2 z-30 mb-2 w-48 -translate-x-1/2 rounded-[8px] border border-[#d5dbdb] bg-white py-1 text-left text-[13px] font-normal text-[#16191f] shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setMultiSessionEnabled(true);
                      setMultiSessionOpen(false);
                    }}
                    className={`block w-full px-3.5 py-1.5 text-left hover:bg-[#f2f8fd] ${
                      multiSessionEnabled ? "font-bold text-[#0972d3]" : ""
                    }`}
                  >
                    Multi-session enabled
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMultiSessionEnabled(false);
                      setMultiSessionOpen(false);
                    }}
                    className={`block w-full px-3.5 py-1.5 text-left hover:bg-[#f2f8fd] ${
                      !multiSessionEnabled ? "font-bold text-[#0972d3]" : ""
                    }`}
                  >
                    Multi-session disabled
                  </button>
                  <a
                    href="https://docs.aws.amazon.com/awsconsolehelpdocs/latest/gsg/multisession.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMultiSessionOpen(false)}
                    className="flex items-center justify-between border-t border-[#d5dbdb] px-3.5 py-1.5 hover:bg-[#f2f8fd]"
                  >
                    <span>Learn More</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>

            {/* Language dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setLangOpen((v) => !v);
                  setMultiSessionOpen(false);
                }}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <span>{language}</span>
                <span className="text-[10px] leading-none">
                  {langOpen ? "▲" : "▼"}
                </span>
              </button>

              {langOpen && (
                <div className="absolute bottom-full left-1/2 z-30 mb-2 w-44 -translate-x-1/2 rounded-[8px] border border-[#d5dbdb] bg-white py-1 text-left text-[13px] font-normal text-[#16191f] shadow-xl">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setLanguage(lang);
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
        </div>
      </div>

      {/* Feedback for AWS Sign-in Modal (matches real AWS modal) */}
      {feedbackOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
        >
          <div className="w-full max-w-lg rounded-[10px] border border-[#d5dbdb] bg-white text-[#16191f] shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#d5dbdb] px-5 py-4">
              <div>
                <h2 id="feedback-modal-title" className="text-[18px] font-bold">
                  Feedback for AWS Sign-in
                </h2>
                <p className="mt-0.5 text-[12px] text-[#5f6b7a]">
                  Thank you for taking the time to provide feedback.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="rounded p-1 text-[#5f6b7a] hover:bg-black/5"
                aria-label="Close feedback modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {feedbackSubmitted ? (
              <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
                <CheckCircle2 className="h-10 w-10 text-[#037f0c]" />
                <div className="text-[16px] font-bold">
                  Feedback submitted — thank you!
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleFeedbackSubmit}
                className="space-y-4 px-5 py-4"
              >
                <div>
                  <label className="mb-1 block text-[13px] font-bold">
                    Type
                  </label>
                  <select
                    required
                    value={feedbackType}
                    onChange={(e) => setFeedbackType(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[13px]"
                  >
                    <option value="">
                      Choose the type of feedback you are submitting.
                    </option>
                    <option value="feature">Feature request</option>
                    <option value="bug">Report an issue</option>
                    <option value="general">General feedback</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-bold">
                    Enter your message below
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={1000}
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    className="w-full rounded-[6px] border border-[#879596] bg-white p-2.5 text-[13px]"
                  />
                  <p className="mt-1 text-[11px] text-[#5f6b7a]">
                    {1000 - feedbackMessage.length} characters available. Do not
                    disclose any personal, commercially sensitive, or
                    confidential information.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-bold">
                    Are you satisfied with your experience?
                  </label>
                  <div className="space-y-1 text-[13px]">
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="satisfied"
                        checked={feedbackSatisfied === "yes"}
                        onChange={() => setFeedbackSatisfied("yes")}
                        className="accent-[#0972d3]"
                      />
                      Yes
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="satisfied"
                        checked={feedbackSatisfied === "no"}
                        onChange={() => setFeedbackSatisfied("no")}
                        className="accent-[#0972d3]"
                      />
                      No
                    </label>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[13px] font-bold">
                    We may want to contact you about your feedback. If you
                    agree, provide your email address. -{" "}
                    <span className="font-normal italic">optional</span>
                  </label>
                  <input
                    type="email"
                    value={feedbackEmail}
                    onChange={(e) => setFeedbackEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="h-9 w-full rounded-[6px] border border-[#879596] bg-white px-3 text-[13px]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-bold">
                    File attachment
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0972d3] px-3.5 py-1 text-[13px] font-bold text-[#0972d3] hover:bg-[#0972d3]/5">
                    <Upload className="h-3.5 w-3.5" />
                    Choose files
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) =>
                        setFeedbackFile(e.target.files?.[0]?.name || "")
                      }
                    />
                  </label>
                  <span className="ml-2 text-[11px] text-[#5f6b7a]">
                    {feedbackFile || "File size cannot be more than 100MB"}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2.5 border-t border-[#d5dbdb] pt-3">
                  <button
                    type="button"
                    onClick={() => setFeedbackOpen(false)}
                    className="rounded-full px-4 py-1.5 text-[13px] font-bold text-[#0972d3] hover:bg-black/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-full bg-[#ff9900] px-5 py-1.5 text-[13px] font-bold text-[#0f1b2a] hover:bg-[#ec8e00]"
                  >
                    Submit
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
