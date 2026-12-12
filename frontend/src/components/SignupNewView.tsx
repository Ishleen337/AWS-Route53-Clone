"use client";

import { useState } from "react";
import { AlertCircle, ExternalLink, Globe } from "lucide-react";
import { ApiError } from "@/lib/api";
import {
  FederatedAuthView,
  type OAuthProvider,
} from "@/components/FederatedAuthView";

interface SignupNewViewProps {
  language: string;
  languages: string[];
  onSelectLanguage: (lang: string) => void;
  onGoSignIn: () => void;
  onGoAdvanced: () => void;
  onOpenFeedback: () => void;
  onLogin: (payload: {
    account_id: string;
    username: string;
    password: string;
    role: "root" | "iam";
  }) => Promise<void>;
  onRegister: (payload: {
    username: string;
    email: string;
    password: string;
    role: "root" | "iam";
  }) => Promise<void>;
}

export function SignupNewView({
  language,
  languages,
  onSelectLanguage,
  onGoSignIn,
  onGoAdvanced,
  onOpenFeedback,
  onLogin,
  onRegister,
}: SignupNewViewProps) {
  const [langOpen, setLangOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [activeOAuth, setActiveOAuth] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleContinueEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }
    if (!username) {
      setUsername(email.split("@")[0] || "aws-user");
    }
    setStep(2);
  };

  if (activeOAuth) {
    return (
      <FederatedAuthView
        provider={activeOAuth}
        onCancel={() => setActiveOAuth(null)}
        onLogin={onLogin}
        onRegister={onRegister}
      />
    );
  }

  const handleCreateBuilderId = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onRegister({
        username: username.trim(),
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

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f8f9fa] text-[#16191f]">
      {/* Top Bar matching signin.aws.amazon.com/signup?request_type=builderid */}
      <header className="flex items-center justify-between px-6 py-4">
        <svg
          width="48"
          height="30"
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

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#d5dbdb] bg-white px-3 py-1.5 text-[13px] font-medium text-[#16191f] hover:bg-[#f2f3f3]"
            >
              <Globe className="h-3.5 w-3.5 text-[#5f6b7a]" />
              <span>{language}</span>
              <span className="text-[10px]">▾</span>
            </button>
            {langOpen && (
              <div className="absolute right-0 top-full z-30 mt-1 w-40 rounded-[6px] border border-[#d5dbdb] bg-white py-1 text-[13px] shadow-lg">
                {languages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      onSelectLanguage(lang);
                      setLangOpen(false);
                    }}
                    className={`block w-full px-3 py-1.5 text-left hover:bg-[#f2f8fd] ${
                      language === lang ? "font-bold text-[#0972d3]" : ""
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onGoSignIn}
            className="rounded-[4px] border border-[#d5dbdb] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#16191f] hover:bg-[#f2f3f3]"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-[490px] flex-1 flex-col items-center px-4 py-2">
        {/* Primary Sign up for AWS card */}
        <div className="w-full rounded-[6px] border border-[#e3e6e8] bg-white p-7 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <h1 className="text-[36px] font-bold leading-[44px] tracking-tight text-[#16191f]">
            Sign up for AWS
          </h1>

          {/* Credits info box */}
          <div className="mt-5 rounded-[6px] border border-[#eaeded] bg-white p-4">
            <div className="text-[13px] font-bold text-[#16191f]">
              Get up to USD $200 in credits for most new customers
            </div>
            <p className="mt-1 text-[13px] leading-[19px] text-[#414d5c]">
              Start with USD $100 in AWS credits, plus earn up to USD $100 by
              completing various activities. Try out select AWS services for
              free up to 6 months.
            </p>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-[6px] border border-[#d91515] bg-[#d91515]/10 p-2.5 text-[12px] text-[#d91515]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleContinueEmail} className="mt-5 space-y-3">
              <div>
                <label className="mb-1.5 block text-[13px] font-bold text-[#16191f]">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="h-[36px] w-full rounded-[4px] border border-[#aab7b8] bg-white px-3 text-[13px] text-[#16191f] placeholder:italic placeholder:text-[#687078] focus:border-[#0972d3] focus:outline-none focus:ring-1 focus:ring-[#0972d3]"
                />
              </div>

              <button
                type="submit"
                className="h-[36px] w-full rounded-[4px] border border-[#d5dbdb] bg-[#f8f9fa] text-[13px] font-bold text-[#16191f] transition-colors hover:bg-[#eaeded]"
              >
                Continue with email
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateBuilderId} className="mt-5 space-y-3.5">
              <div className="flex items-center justify-between rounded-[4px] border border-[#d5dbdb] bg-[#f8f9fa] px-3 py-2 text-[12px]">
                <div>
                  <div className="text-[11px] text-[#5f6b7a]">
                    AWS Builder ID email
                  </div>
                  <div className="font-mono font-bold">{email}</div>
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

              <div>
                <label className="mb-1 block text-[13px] font-bold">
                  Your name / username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="h-[36px] w-full rounded-[4px] border border-[#aab7b8] bg-white px-3 text-[13px]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-bold">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 4 characters"
                  className="h-[36px] w-full rounded-[4px] border border-[#aab7b8] bg-white px-3 text-[13px]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="h-[36px] w-full rounded-full bg-[#ff9900] text-[13px] font-bold text-[#0f1b2a] transition-colors hover:bg-[#ec8e00] disabled:opacity-50"
              >
                {submitting ? "Creating AWS Builder ID..." : "Create AWS Account"}
              </button>
            </form>
          )}

          {/* OR Divider */}
          <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase text-[#687078]">
            <div className="h-[1px] flex-1 bg-[#eaeded]" />
            <span>OR</span>
            <div className="h-[1px] flex-1 bg-[#eaeded]" />
          </div>

          {/* 4 Social / Federated Sign-up Buttons with crisp SVG icons */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => setActiveOAuth("Google")}
              className="flex h-[34px] items-center justify-center gap-1.5 rounded-[4px] border border-[#d5dbdb] bg-white px-2 text-[12px] font-bold text-[#16191f] hover:bg-[#f2f3f3]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z" />
                <path fill="#FBBC05" d="M5.2 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V6.7H1.2C.4 8.3 0 10.1 0 12s.4 3.7 1.2 5.3l4-3.1z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.7l4 3.1c1-2.9 3.7-5 6.8-5z" />
              </svg>
              <span className="hidden sm:inline">Google</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveOAuth("GitHub")}
              className="flex h-[34px] items-center justify-center gap-1.5 rounded-[4px] border border-[#d5dbdb] bg-white px-2 text-[12px] font-bold text-[#16191f] hover:bg-[#f2f3f3]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#16191f" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.02c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
              </svg>
              <span className="hidden sm:inline">GitHub</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveOAuth("Apple")}
              className="flex h-[34px] items-center justify-center gap-1.5 rounded-[4px] border border-[#d5dbdb] bg-white px-2 text-[12px] font-bold text-[#16191f] hover:bg-[#f2f3f3]"
            >
              <svg width="13" height="15" viewBox="0 0 17 20" fill="#16191f" aria-hidden="true">
                <path d="M13.6 10.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3.1-1.7-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.8-2.8-.7-1.4 0-2.8.8-3.5 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.6-2.1.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.4-.9-2.4-3.4zM11.5 4.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1 1.7-.9 2.6 1 .1 1.9-.5 2.5-1.2z" />
              </svg>
              <span className="hidden sm:inline">Apple</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveOAuth("Amazon")}
              className="flex h-[34px] items-center justify-center gap-1.5 rounded-[4px] border border-[#d5dbdb] bg-white px-2 text-[12px] font-bold text-[#16191f] hover:bg-[#f2f3f3]"
            >
              <span className="font-sans text-[14px] font-extrabold leading-none">
                a
              </span>
              <span className="hidden sm:inline">Amazon</span>
            </button>
          </div>

          <p className="mt-4 text-[12px] leading-[18px] text-[#414d5c]">
            By continuing and signing up to AWS, you agree to the{" "}
            <a
              href="https://aws.amazon.com/agreement/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[#16191f] underline"
            >
              AWS Customer Agreement
              <ExternalLink className="h-3 w-3" />
            </a>
            , and you acknowledge you have read the{" "}
            <a
              href="https://aws.amazon.com/privacy/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[#16191f] underline"
            >
              AWS Privacy Notice
              <ExternalLink className="h-3 w-3" />
            </a>
            . New users will create an{" "}
            <a
              href="https://docs.aws.amazon.com/signin/latest/userguide/sign-in-aws_builder_id.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[#16191f] underline"
            >
              AWS Builder ID
              <ExternalLink className="h-3 w-3" />
            </a>{" "}
            to access AWS accounts.
          </p>
        </div>

        {/* Sign up with advanced features card */}
        <div className="mt-4 w-full rounded-[6px] border border-[#e3e6e8] bg-white p-6 shadow-[0_1px_4px_rgba(0,0,0,0.04)]">
          <h2 className="text-[18px] font-bold text-[#16191f]">
            Sign up with advanced features
          </h2>
          <p className="mt-2 text-[13px] leading-[19px] text-[#414d5c]">
            Continue with advanced features if you have regulated workloads,
            want complete control over where your content is stored, or require
            advanced features right away, such as specialized networking and
            security services.{" "}
            <a
              href="https://docs.aws.amazon.com/accounts/latest/reference/manage-acct-creating.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[#16191f] underline"
            >
              Compare sign-up options
              <ExternalLink className="h-3 w-3" />
            </a>
          </p>
          <button
            type="button"
            onClick={onGoAdvanced}
            className="mt-4 rounded-[4px] border border-[#aab7b8] bg-white px-4 py-1.5 text-[13px] font-bold text-[#16191f] hover:bg-[#f2f3f3]"
          >
            Continue with advanced features
          </button>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-6 pb-4 text-center text-[11px] leading-[18px] text-[#414d5c]">
        <div>
          <button
            type="button"
            onClick={onOpenFeedback}
            className="underline hover:text-[#16191f]"
          >
            Submit Feedback
          </button>
        </div>
        <div className="mt-1">
          © 2026, Amazon Web Services, Inc. or its affiliates. |{" "}
          <a
            href="https://aws.amazon.com/privacy/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 underline"
          >
            Privacy <ExternalLink className="h-2.5 w-2.5" />
          </a>{" "}
          |{" "}
          <a
            href="https://aws.amazon.com/terms/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 underline"
          >
            Site Terms <ExternalLink className="h-2.5 w-2.5" />
          </a>{" "}
          |
        </div>
        <div>
          This site uses essential cookies. See our{" "}
          <a
            href="https://aws.amazon.com/legal/cookies/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 underline"
          >
            Cookie Notice <ExternalLink className="h-2.5 w-2.5" />
          </a>{" "}
          for more information.
        </div>
      </footer>
    </div>
  );
}
