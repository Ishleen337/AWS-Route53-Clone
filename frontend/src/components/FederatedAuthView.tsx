"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Info,
  Mail,
  Menu,
  Smartphone,
  User,
  Users,
} from "lucide-react";
import { ApiError } from "@/lib/api";

export type OAuthProvider = "Google" | "GitHub" | "Apple" | "Amazon";

interface FederatedAuthViewProps {
  provider: OAuthProvider;
  onCancel: () => void;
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

const FEDERATED_PASS = "oauth-route53-demo";

export function FederatedAuthView({
  provider,
  onCancel,
  onLogin,
  onRegister,
}: FederatedAuthViewProps) {
  const [customEmail, setCustomEmail] = useState("");
  const [useAnother, setUseAnother] = useState(false);
  const [githubUser, setGithubUser] = useState("aws-developer");
  const [editingGithubUser, setEditingGithubUser] = useState(false);
  const [appleEmail, setAppleEmail] = useState("");
  const [amazonEmail, setAmazonEmail] = useState("");
  const [amazonHelpOpen, setAmazonHelpOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const completeFederatedLogin = async (username: string, email: string) => {
    setError("");
    setLoading(true);
    try {
      await onRegister({
        username,
        email,
        password: FEDERATED_PASS,
        role: "root",
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        try {
          await onLogin({
            account_id: "1234-5678-9012",
            username: email,
            password: FEDERATED_PASS,
            role: "root",
          });
          return;
        } catch (loginErr) {
          setError(
            loginErr instanceof ApiError
              ? loginErr.message
              : "Could not complete sign in."
          );
        }
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not authenticate federated account."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  if (provider === "Google") {
    const accounts = [
      {
        name: "AWS Route 53 Demo",
        email: "demo.google@gmail.com",
        username: "google-demo",
        color: "bg-[#1e8e3e]",
        initial: "A",
      },
      {
        name: "Platform Engineer",
        email: "platform.eng@gmail.com",
        username: "google-platform",
        color: "bg-[#5f6368]",
        initial: "P",
      },
      {
        name: "Developer Account",
        email: "dev.cloud@gmail.com",
        username: "google-dev",
        color: "bg-[#00897b]",
        initial: "D",
      },
    ];

    return (
      <div className="min-h-screen bg-white text-[#1f1f1f]">
        {/* Top Google bar */}
        <div className="flex items-center justify-between border-b border-[#e0e3e7] px-6 py-3.5 text-[14px] text-[#444746]">
          <div className="flex items-center gap-2.5">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.2 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V6.7H1.2C.4 8.3 0 10.1 0 12s.4 3.7 1.2 5.3l4-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.7l4 3.1c1-2.9 3.7-5 6.8-5z"
              />
            </svg>
            <span>Sign in with Google</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[13px] font-medium text-[#0b57d0] hover:underline"
          >
            Back
          </button>
        </div>

        <div className="mx-auto max-w-[820px] px-6 py-10">
          {error && (
            <div className="mb-5 flex items-center gap-2 rounded border border-[#d91515] bg-[#d91515]/10 p-3 text-[13px] text-[#d91515]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              {/* AWS Logo */}
              <svg
                width="54"
                height="34"
                viewBox="0 0 136 80"
                aria-label="aws"
                className="mb-5 overflow-visible"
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

              <h1 className="text-[32px] font-normal leading-10 text-[#1f1f1f]">
                Choose an account
              </h1>
              <p className="mt-3 text-[15px] text-[#444746]">
                to continue to{" "}
                <span className="font-semibold text-[#0b57d0]">
                  Amazon Web Services
                </span>
              </p>
            </div>

            <div className="md:col-span-7">
              {!useAnother ? (
                <div className="divide-y divide-[#dadce0]">
                  {accounts.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        completeFederatedLogin(acc.username, acc.email)
                      }
                      className="flex w-full items-center gap-3.5 px-2 py-3.5 text-left transition-colors hover:bg-[#f8fafd]"
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] font-medium text-white ${acc.color}`}
                      >
                        {acc.initial}
                      </span>
                      <div>
                        <div className="text-[14px] font-medium text-[#1f1f1f]">
                          {acc.name}
                        </div>
                        <div className="text-[12px] text-[#444746]">
                          {acc.email}
                        </div>
                      </div>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setUseAnother(true)}
                    className="flex w-full items-center gap-3.5 px-2 py-3.5 text-left text-[14px] font-medium text-[#1f1f1f] hover:bg-[#f8fafd]"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#dadce0] bg-[#f1f3f4] text-[#444746]">
                      <User className="h-4 w-4" />
                    </span>
                    Use another account
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = customEmail.trim();
                    if (!clean) return;
                    const uname =
                      clean.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "") ||
                      "google-user";
                    completeFederatedLogin(uname, clean);
                  }}
                  className="space-y-4 rounded-xl border border-[#dadce0] p-5"
                >
                  <div>
                    <label className="mb-1 block text-[13px] font-medium">
                      Email or phone
                    </label>
                    <input
                      type="email"
                      required
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className="h-11 w-full rounded border border-[#747775] px-3 text-[14px] focus:border-[#0b57d0] focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setUseAnother(false)}
                      className="rounded-full px-4 py-2 text-[13px] font-medium text-[#0b57d0] hover:bg-[#f0f4f9]"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="rounded-full bg-[#0b57d0] px-6 py-2 text-[13px] font-medium text-white hover:bg-[#0842a0]"
                    >
                      {loading ? "Signing in..." : "Next"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (provider === "GitHub") {
    return (
      <div className="flex min-h-screen flex-col items-center bg-[#ffffff] px-4 py-10 text-[#1f2328]">
        <div className="w-full max-w-[440px] space-y-5">
          {/* Header with Octocat + app name */}
          <div className="flex flex-col items-center text-center">
            <svg width="46" height="46" viewBox="0 0 24 24" fill="#1f2328">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.02c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
            </svg>
            <h1 className="mt-4 text-[22px] font-normal leading-7">
              <span className="text-[#0969da]">
                Amazon Web Services (Builder ID)
              </span>{" "}
              by <span className="text-[#0969da]">Amazon Web Services</span>
            </h1>
            <p className="mt-1 text-[14px] text-[#656d76]">
              wants access to your GitHub account
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded border border-[#d91515] bg-[#d91515]/10 p-3 text-[13px] text-[#d91515]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Permissions Card matching github.com/login/oauth/authorize */}
          <div className="rounded-[8px] border border-[#d0d7de] bg-white shadow-sm">
            <div className="p-5">
              <h2 className="text-[14px] font-semibold">
                Authorizing allows this app to
              </h2>
              <ul className="mt-3 space-y-2.5 text-[13px]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#1a7f37]" />
                  <span>
                    Verify your GitHub identity (
                    {editingGithubUser ? (
                      <input
                        type="text"
                        value={githubUser}
                        onChange={(e) => setGithubUser(e.target.value)}
                        onBlur={() => setEditingGithubUser(false)}
                        autoFocus
                        className="inline-block w-32 rounded border border-[#0969da] px-1.5 py-0.5 text-[12px]"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingGithubUser(true)}
                        className="font-semibold hover:underline"
                        title="Click to change GitHub username"
                      >
                        {githubUser}
                      </button>
                    )}
                    )
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-[#1a7f37]" />
                  <span>Know which resources you can access</span>
                </li>
              </ul>
            </div>

            <div className="border-t border-[#d0d7de] px-5 py-4">
              <div className="text-[13px] font-semibold">
                Resources on your account
              </div>
              <div className="mt-3 flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-[#656d76]" />
                <div>
                  <div className="text-[13px] font-semibold">
                    Email addresses{" "}
                    <span className="font-normal text-[#656d76]">(read)</span>
                  </div>
                  <div className="text-[12px] text-[#656d76]">
                    View your email addresses
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#d0d7de] px-5 py-4 text-[12px] text-[#656d76]">
              <div className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 shrink-0" />
                <span>
                  <span className="text-[#0969da] underline">
                    Amazon Web Services (Builder ID)
                  </span>{" "}
                  is not owned or operated by GitHub
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>Created 10 months ago</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>More than 1K GitHub users</span>
              </div>
            </div>
          </div>

          {/* Action Buttons OUTSIDE card matching GitHub */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                const clean = githubUser.trim() || "aws-developer";
                completeFederatedLogin(clean, `${clean}@users.noreply.github.com`);
              }}
              className="h-10 w-full rounded-[6px] bg-[#1f883d] text-[14px] font-semibold text-white hover:bg-[#1a7f37] disabled:opacity-50"
            >
              {loading ? "Authorizing..." : "Authorize"}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="h-10 w-full rounded-[6px] border border-[#d0d7de] bg-[#f6f8fa] text-[14px] font-semibold text-[#1f2328] hover:bg-[#eaeef2]"
            >
              Cancel
            </button>
          </div>

          <div className="text-center text-[12px] text-[#656d76]">
            <div>Authorizing will redirect to</div>
            <div className="font-semibold text-[#1f2328]">
              https://us-east-1.signin.aws
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (provider === "Apple") {
    const ringColors = [
      "#ff3b30",
      "#ff6b22",
      "#ff9500",
      "#ffcc00",
      "#8fd400",
      "#34c759",
      "#00c7be",
      "#32ade6",
      "#007aff",
      "#5856d6",
      "#af52de",
      "#ff2d55",
    ];

    return (
      <div className="flex min-h-screen flex-col justify-between bg-white text-[#1d1d1f]">
        <div>
          {/* Top Apple Global Bar */}
          <div className="flex items-center justify-between px-6 py-2.5">
            <svg width="14" height="17" viewBox="0 0 17 20" fill="#1d1d1f">
              <path d="M13.6 10.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3.1-1.7-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.8-2.8-.7-1.4 0-2.8.8-3.5 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.6-2.1.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.4-.9-2.4-3.4zM11.5 4.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1 1.7-.9 2.6 1 .1 1.9-.5 2.5-1.2z" />
            </svg>
            <button
              type="button"
              onClick={onCancel}
              className="rounded p-1 hover:bg-black/5"
              title="Cancel"
            >
              <Menu className="h-4 w-4 text-[#1d1d1f]" />
            </button>
          </div>
          {/* Sub-header */}
          <div className="flex items-center justify-between border-b border-[#e5e5ea] px-6 py-3">
            <span className="text-[19px] font-semibold">Apple Account</span>
            <button
              type="button"
              onClick={onCancel}
              className="text-[12px] text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              Sign in
            </button>
          </div>
        </div>

        <main className="mx-auto flex w-full max-w-[440px] flex-1 flex-col items-center justify-center px-4 py-8 text-center">
          {/* Rainbow dotted ring around Apple logo */}
          <div className="relative mb-6 flex h-24 w-24 items-center justify-center">
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {ringColors.map((color, idx) => {
                const angle = (idx / ringColors.length) * Math.PI * 2;
                const cx = 50 + Math.cos(angle) * 38;
                const cy = 50 + Math.sin(angle) * 38;
                const cx2 = 50 + Math.cos(angle + 0.24) * 28;
                const cy2 = 50 + Math.sin(angle + 0.24) * 28;
                return (
                  <g key={color}>
                    <circle cx={cx} cy={cy} r="3.4" fill={color} opacity="0.85" />
                    <circle cx={cx2} cy={cy2} r="2.2" fill={color} opacity="0.6" />
                  </g>
                );
              })}
            </svg>
            <svg width="26" height="30" viewBox="0 0 17 20" fill="#1d1d1f">
              <path d="M13.6 10.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3.1-1.7-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.8-2.8-.7-1.4 0-2.8.8-3.5 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.6-2.1.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.4-.9-2.4-3.4zM11.5 4.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.6.6-1 1.7-.9 2.6 1 .1 1.9-.5 2.5-1.2z" />
            </svg>
          </div>

          <h1 className="text-[20px] font-normal leading-7">
            Use your Apple Account to sign in to &lsquo;Amazon Web
            Services&rsquo;.
          </h1>

          {error && (
            <div className="mt-4 w-full rounded border border-[#d91515] bg-[#d91515]/10 p-2.5 text-[13px] text-[#d91515]">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = appleEmail.trim() || "apple.user@icloud.com";
              const uname =
                clean.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "") ||
                "apple-user";
              completeFederatedLogin(uname, clean);
            }}
            className="mt-6 w-full space-y-5"
          >
            <input
              type="email"
              required
              value={appleEmail}
              onChange={(e) => setAppleEmail(e.target.value)}
              placeholder="Email or Phone Number"
              className="h-12 w-full rounded-[12px] border-[1.5px] border-[#0071e3] px-4 text-[15px] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/25"
            />

            <div className="text-left text-[12px] leading-4 text-[#6e6e73]">
              <div className="mb-1.5 flex items-center gap-1 text-[#0071e3]">
                <Users className="h-4 w-4" />
              </div>
              Having set up &lsquo;Sign in with Apple&rsquo;, information about
              your interactions with Apple and this device may be used by Apple
              to help prevent fraud.{" "}
              <a
                href="https://www.apple.com/legal/privacy/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0071e3] hover:underline"
              >
                See how your data is managed...
              </a>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              <button
                type="submit"
                disabled={loading}
                className="h-11 rounded-[10px] bg-[#0071e3] text-[15px] font-medium text-white hover:bg-[#0077ed] disabled:opacity-50"
              >
                {loading ? "Signing in..." : "Continue"}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  completeFederatedLogin("iphone-user", "iphone.user@icloud.com")
                }
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-[#1d1d1f] text-[14px] font-medium text-white hover:bg-black"
              >
                <Smartphone className="h-4 w-4" />
                Sign in with iPhone
              </button>
            </div>
            <div className="text-right text-[11px] text-[#6e6e73]">
              Requires a device with iOS 17 or later.
            </div>
          </form>
        </main>

        <footer className="border-t border-[#e5e5ea] bg-[#f5f5f7] py-4 text-center text-[11px] text-[#6e6e73]">
          <div>Copyright © 2026 Apple Inc. All rights reserved.</div>
          <div className="mt-1 space-x-3">
            <span>Privacy Policy</span>
            <span>|</span>
            <span>Use of Cookies</span>
          </div>
        </footer>
      </div>
    );
  }

  // Amazon Sign In matching na.account.amazon.com
  return (
    <div className="flex min-h-screen flex-col items-center bg-white px-4 py-6 text-[#0f1111]">
      {/* Authentic Amazon Logo + Orange Smile */}
      <div className="mb-4 select-none">
        <svg width="108" height="36" viewBox="0 0 140 46" aria-label="amazon">
          <text
            x="70"
            y="28"
            textAnchor="middle"
            fontFamily='"Amazon Ember", "Segoe UI", Arial, sans-serif'
            fontWeight="700"
            fontSize="30"
            letterSpacing="-0.8"
            fill="#0f1111"
          >
            amazon
          </text>
          <path
            d="M 41 34 C 58 41.5, 81 41.5, 98 33.5"
            fill="none"
            stroke="#ff9900"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M 93 31.5 L 100 33 L 96 39"
            fill="none"
            stroke="#ff9900"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="w-full max-w-[350px] rounded-[8px] border border-[#d5d9d9] p-6">
        <h1 className="text-[26px] font-normal leading-8">Sign in</h1>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded border border-[#d91515] bg-[#d91515]/10 p-2.5 text-[12px] text-[#d91515]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = amazonEmail.trim() || "amazon.user@amazon.example";
            const uname =
              clean.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "") ||
              "amazon-user";
            completeFederatedLogin(uname, clean);
          }}
          className="mt-4 space-y-4"
        >
          <div>
            <label className="mb-1 block text-[13px] font-bold">
              Enter mobile number or email
            </label>
            <input
              type="email"
              required
              value={amazonEmail}
              onChange={(e) => setAmazonEmail(e.target.value)}
              className="h-9 w-full rounded-[4px] border border-[#007185] px-2.5 text-[13px] ring-2 ring-[#c8f3fa] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="h-9 w-full rounded-full bg-[#ffd814] text-[13px] font-medium text-[#0f1111] shadow-sm hover:bg-[#f7ca00] disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Continue"}
          </button>
        </form>

        <p className="mt-4 text-[12px] leading-4 text-[#0f1111]">
          By continuing, you agree to Amazon&apos;s{" "}
          <a
            href="https://www.amazon.com/gp/help/customer/display.html?nodeId=508088"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0066c0] underline"
          >
            Conditions of Use
          </a>{" "}
          and{" "}
          <a
            href="https://www.amazon.com/gp/help/customer/display.html?nodeId=468496"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0066c0] underline"
          >
            Privacy Notice
          </a>
          .
        </p>

        <div className="mt-5">
          <button
            type="button"
            onClick={() => setAmazonHelpOpen((v) => !v)}
            className="text-[13px] text-[#0066c0] hover:underline"
          >
            Need help? {amazonHelpOpen ? "▲" : "▾"}
          </button>
          {amazonHelpOpen && (
            <div className="mt-2 space-y-1 pl-3 text-[12px] text-[#0066c0]">
              <div>
                <button
                  type="button"
                  onClick={onCancel}
                  className="hover:underline"
                >
                  Back to AWS Sign up
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New to Amazon? */}
      <div className="mt-5 w-full max-w-[350px]">
        <div className="mb-3 flex items-center gap-2 text-[12px] text-[#767676]">
          <div className="h-[1px] flex-1 bg-[#e7e7e7]" />
          <span>New to Amazon?</span>
          <div className="h-[1px] flex-1 bg-[#e7e7e7]" />
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="h-9 w-full rounded-full border border-[#adb1b8] bg-white text-[13px] text-[#0f1111] shadow-sm hover:bg-[#f7fafa]"
        >
          Create your Amazon account
        </button>
      </div>

      {/* Footer matching na.account.amazon.com */}
      <div className="mt-8 w-full max-w-[600px] border-t border-[#e7e7e7] pt-5 text-center text-[11px] text-[#555555]">
        <div className="space-x-6 text-[#0066c0]">
          <span>Conditions of Use</span>
          <span>Privacy Notice</span>
          <span>Help</span>
        </div>
        <div className="mt-2.5">
          © 1996-2026, Amazon.com, Inc. or its affiliates
        </div>
      </div>
    </div>
  );
}
