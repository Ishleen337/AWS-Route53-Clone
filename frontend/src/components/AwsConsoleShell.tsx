"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  ChevronDown,
  ChevronRight,
  Globe,
  HelpCircle,
  Keyboard,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Network,
  Route,
  Search,
  Server,
  Shield,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import { useTheme } from "@/context/ThemeContext";
import { Flashbar } from "@/components/Flashbar";
import { KeyboardShortcutsModal } from "@/components/KeyboardShortcutsModal";
import { hasOpenDialog, isTextEditableTarget } from "@/lib/keyboard";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface AwsConsoleShellProps {
  breadcrumbs: BreadcrumbItem[];
  children: React.ReactNode;
}

const NAV_GROUPS = [
  {
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    ],
  },
  {
    title: "DNS management",
    items: [{ label: "Hosted zones", href: "/hosted-zones", icon: Globe }],
  },
  {
    title: "Traffic management",
    items: [
      {
        label: "Traffic policies",
        href: "/traffic-policies",
        icon: Route,
        badge: "Mock",
      },
    ],
  },
  {
    title: "Health checks",
    items: [
      {
        label: "Health checks",
        href: "/health-checks",
        icon: Activity,
        badge: "Mock",
      },
    ],
  },
  {
    title: "Resolver",
    items: [
      { label: "Resolver", href: "/resolver", icon: Server, badge: "Mock" },
    ],
  },
  {
    title: "Profiles",
    items: [
      { label: "Profiles", href: "/profiles", icon: Shield, badge: "Mock" },
    ],
  },
];

const QUICK_JUMP_TARGETS = [
  { label: "Hosted zones", href: "/hosted-zones", desc: "Manage public and private DNS zones" },
  { label: "Create hosted zone", href: "/hosted-zones/new", desc: "Configure a new DNS domain" },
  { label: "Route 53 Dashboard", href: "/dashboard", desc: "Overview of zones, records, and activity" },
  { label: "Traffic policies", href: "/traffic-policies", desc: "Visual DNS traffic flow policies (Coming Soon)" },
  { label: "Health checks", href: "/health-checks", desc: "Endpoint monitoring & failover (Coming Soon)" },
  { label: "Resolver", href: "/resolver", desc: "VPC inbound/outbound DNS endpoints (Coming Soon)" },
  { label: "Profiles", href: "/profiles", desc: "Route 53 Profiles across VPCs (Coming Soon)" },
];

export function AwsConsoleShell({
  breadcrumbs,
  children,
}: AwsConsoleShellProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { history } = useNotifications();
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const globalSearchRef = useRef<HTMLInputElement>(null);
  const lastKeyRef = useRef<{ key: string; ts: number } | null>(null);

  // Global keyboard shortcuts (Bonus feature)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (
        (e.altKey && (e.key.toLowerCase() === "s" || e.code === "KeyS")) ||
        ((e.ctrlKey || e.metaKey) &&
          (e.key.toLowerCase() === "k" || e.code === "KeyK"))
      ) {
        e.preventDefault();
        globalSearchRef.current?.focus();
        globalSearchRef.current?.select();
        return;
      }

      if (e.key === "Escape") {
        setServicesOpen(false);
        setAccountOpen(false);
        setNotifOpen(false);
        setSearchFocused(false);
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        return;
      }

      if (isTextEditableTarget(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "?" || (e.code === "Slash" && e.shiftKey)) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      if (hasOpenDialog()) return;

      const lower = e.key.toLowerCase();

      if (lower === "c" && !pathname.startsWith("/hosted-zones")) {
        e.preventDefault();
        router.push("/hosted-zones/new");
        return;
      }

      if (lower === "t") {
        e.preventDefault();
        toggleTheme();
        return;
      }

      if (e.key === "/" || (e.code === "Slash" && !e.shiftKey)) {
        const localSearch = document.querySelector<HTMLInputElement>(
          "[data-table-search='true']"
        );
        if (localSearch) {
          e.preventDefault();
          localSearch.focus();
          localSearch.select();
        } else if (globalSearchRef.current) {
          e.preventDefault();
          globalSearchRef.current.focus();
          globalSearchRef.current.select();
        }
        return;
      }

      // Two-key sequence: g -> h / g -> d
      const now = Date.now();
      if (lastKeyRef.current && now - lastKeyRef.current.ts < 1500) {
        if (lastKeyRef.current.key === "g" && lower === "h") {
          e.preventDefault();
          router.push("/hosted-zones");
          lastKeyRef.current = null;
          return;
        }
        if (lastKeyRef.current.key === "g" && lower === "d") {
          e.preventDefault();
          router.push("/dashboard");
          lastKeyRef.current = null;
          return;
        }
      }
      lastKeyRef.current = { key: lower, ts: now };
    };

    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [router, toggleTheme, pathname]);

  const filteredTargets = QUICK_JUMP_TARGETS.filter(
    (t) =>
      !globalQuery.trim() ||
      t.label.toLowerCase().includes(globalQuery.toLowerCase()) ||
      t.desc.toLowerCase().includes(globalQuery.toLowerCase())
  );

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ backgroundColor: "var(--aws-bg-page)" }}
    >
      {/* Top AWS Global Navigation Bar */}
      <header className="sticky top-0 z-40 flex h-[44px] items-center justify-between bg-[#0f1b2a] px-3 text-white shadow">
        <div className="flex items-center gap-2">
          {/* AWS Logo */}
          <Link
            href="/hosted-zones"
            className="flex items-center gap-1.5 rounded px-2 py-1 hover:bg-white/10"
            title="AWS Management Console"
          >
            <span className="text-[17px] font-black tracking-tight text-white">
              aws
            </span>
          </Link>

          {/* Services Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setServicesOpen((v) => !v);
                setAccountOpen(false);
                setNotifOpen(false);
              }}
              className="flex items-center gap-1.5 rounded px-2.5 py-1 text-[13px] font-medium text-white/90 hover:bg-white/10"
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden sm:inline">Services</span>
            </button>
            {servicesOpen && (
              <div
                className="aws-card fixed inset-x-3 top-[50px] z-50 p-3 shadow-xl sm:inset-x-auto sm:absolute sm:left-0 sm:top-full sm:mt-1.5 sm:w-72"
                style={{ color: "var(--aws-text-primary)" }}
              >
                <div className="mb-2 flex items-center justify-between border-b pb-1.5 text-[12px] font-bold uppercase tracking-wide" style={{ borderColor: "var(--aws-border)" }}>
                  <span>Networking & Content Delivery</span>
                  <button
                    type="button"
                    onClick={() => setServicesOpen(false)}
                    className="p-0.5 hover:opacity-70"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Link
                  href="/hosted-zones"
                  onClick={() => setServicesOpen(false)}
                  className="flex items-center gap-2.5 rounded p-2 hover:bg-[#0972d3]/10"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded bg-[#8c4fff] text-white">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-[13px] font-bold">Route 53</div>
                    <div className="text-[11px]" style={{ color: "var(--aws-text-muted)" }}>
                      Scalable DNS and Domain Name Registration
                    </div>
                  </div>
                </Link>
                <div className="mt-2 border-t pt-2 text-[11px]" style={{ borderColor: "var(--aws-border)", color: "var(--aws-text-muted)" }}>
                  Mocked console siblings: VPC, CloudFront, EC2, IAM (all account/IAM dependencies mocked).
                </div>
              </div>
            )}
          </div>

          {/* Global Search */}
          <div className="relative ml-1 hidden sm:block">
            <div className="flex items-center rounded-[4px] border border-white/25 bg-[#162334] px-2.5 py-1 focus-within:border-[#539fe5]">
              <Search className="mr-2 h-3.5 w-3.5 text-white/60" />
              <input
                ref={globalSearchRef}
                type="text"
                value={globalQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setGlobalQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filteredTargets.length > 0) {
                    router.push(filteredTargets[0].href);
                    setSearchFocused(false);
                    setGlobalQuery("");
                  }
                }}
                placeholder="Search Route 53 features and views [Alt+S]"
                className="w-64 bg-transparent text-[12px] text-white placeholder-white/55 focus:outline-none lg:w-80"
              />
            </div>

            {searchFocused && (
              <div
                className="aws-card absolute left-0 top-full mt-1.5 w-full overflow-hidden shadow-xl"
                style={{ color: "var(--aws-text-primary)" }}
              >
                <div
                  className="border-b px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide"
                  style={{
                    borderColor: "var(--aws-border)",
                    color: "var(--aws-text-muted)",
                  }}
                >
                  Quick Navigation
                </div>
                <div className="max-h-64 overflow-y-auto py-1">
                  {filteredTargets.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onMouseDown={() => {
                        router.push(item.href);
                        setGlobalQuery("");
                      }}
                      className="flex w-full flex-col px-3 py-2 text-left hover:bg-[#0972d3]/10"
                    >
                      <span className="text-[13px] font-semibold">
                        {item.label}
                      </span>
                      <span
                        className="text-[11px]"
                        style={{ color: "var(--aws-text-muted)" }}
                      >
                        {item.desc}
                      </span>
                    </button>
                  ))}
                  {filteredTargets.length === 0 && (
                    <div
                      className="px-3 py-2 text-[12px]"
                      style={{ color: "var(--aws-text-muted)" }}
                    >
                      No matching Route 53 feature.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* CloudShell icon */}
          <button
            type="button"
            onClick={() => router.push("/hosted-zones")}
            title="Route 53 Console"
            className="hidden rounded p-1.5 text-white/80 hover:bg-white/10 hover:text-white sm:inline-flex"
          >
            <Terminal className="h-4 w-4" />
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setAccountOpen(false);
                setServicesOpen(false);
              }}
              title="Notifications"
              className="relative rounded p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
            >
              <Bell className="h-4 w-4" />
              {history.length > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#ff9900]" />
              )}
            </button>
            {notifOpen && (
              <div
                className="aws-card fixed inset-x-3 top-[50px] z-50 p-3 shadow-xl sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-1.5 sm:w-80"
                style={{ color: "var(--aws-text-primary)" }}
              >
                <div
                  className="mb-2 flex items-center justify-between gap-2 border-b pb-1.5 text-[13px] font-bold"
                  style={{ borderColor: "var(--aws-border)" }}
                >
                  <span className="truncate">Recent Console Notifications</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="shrink-0 rounded p-0.5 hover:opacity-70"
                    aria-label="Close notifications"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {history.length === 0 ? (
                  <p
                    className="py-3 text-center text-[12px]"
                    style={{ color: "var(--aws-text-muted)" }}
                  >
                    No recent notifications in this session.
                  </p>
                ) : (
                  <div className="max-h-[min(18rem,calc(100vh-7rem))] space-y-2 overflow-y-auto pr-0.5">
                    {history.map((h) => (
                      <div
                        key={h.id}
                        className="rounded border p-2.5 text-[12px]"
                        style={{ borderColor: "var(--aws-border)" }}
                      >
                        <div className="flex items-start justify-between gap-2 font-bold">
                          <span className="min-w-0 break-words leading-snug">
                            {h.header}
                          </span>
                          <span
                            className="shrink-0 whitespace-nowrap pt-0.5 text-[10px] font-normal"
                            style={{ color: "var(--aws-text-muted)" }}
                          >
                            {h.createdAt}
                          </span>
                        </div>
                        {h.content && (
                          <p
                            className="mt-1 break-words text-[11px] leading-relaxed"
                            style={{ color: "var(--aws-text-muted)" }}
                          >
                            {h.content}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Keyboard Shortcuts / Help */}
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            title="Keyboard shortcuts (?)"
            className="rounded p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {/* Dark Mode Toggle (Bonus) */}
          <button
            type="button"
            onClick={toggleTheme}
            title={`Switch to ${theme === "dark" ? "Light" : "Dark"} mode (t)`}
            className="flex items-center gap-1 rounded border border-white/20 px-2 py-1 text-[12px] text-white/90 hover:bg-white/10"
          >
            {theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-[#ff9900]" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            <span className="hidden lg:inline">
              {theme === "dark" ? "Light" : "Dark"}
            </span>
          </button>

          {/* Region indicator (Route 53 is Global in AWS) */}
          <div
            className="hidden items-center gap-1 rounded px-2 py-1 text-[12px] font-medium text-white/90 sm:flex"
            title="Amazon Route 53 does not require region selection"
          >
            <Network className="h-3.5 w-3.5 text-[#539fe5]" />
            <span>Global</span>
          </div>

          {/* Account Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((v) => !v);
                setNotifOpen(false);
                setServicesOpen(false);
              }}
              className="flex items-center gap-1 rounded px-2 py-1 text-[12px] font-semibold text-white hover:bg-white/10"
            >
              <span className="max-w-[120px] truncate">
                {user?.username || "admin"} @{" "}
                {user?.account_id?.slice(0, 4) || "1234"}...
              </span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {accountOpen && (
              <div
                className="aws-card fixed inset-x-3 top-[50px] z-50 p-3 shadow-xl sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-1.5 sm:w-64"
                style={{ color: "var(--aws-text-primary)" }}
              >
                <div
                  className="border-b pb-2.5 text-[12px]"
                  style={{ borderColor: "var(--aws-border)" }}
                >
                  <div
                    className="text-[11px] uppercase tracking-wide"
                    style={{ color: "var(--aws-text-muted)" }}
                  >
                    {user?.role === "root" ? "Root user" : "IAM user"}
                  </div>
                  <div className="mt-0.5 break-all text-[14px] font-bold">
                    {user?.username}
                  </div>
                  <div
                    className="mt-1 font-mono text-[11px]"
                    style={{ color: "var(--aws-text-muted)" }}
                  >
                    Account ID: {user?.account_id || "1234-5678-9012"}
                  </div>
                </div>
                <div className="mt-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      setShortcutsOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] hover:bg-black/5"
                  >
                    <Keyboard className="h-4 w-4" />
                    Keyboard shortcuts
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] font-semibold text-[#d91515] hover:bg-[#d91515]/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Body: Left Sidebar + Main Content */}
      <div className="relative flex flex-1">
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-x-0 bottom-0 top-[44px] z-20 bg-black/40 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`shrink-0 border-r transition-all duration-150 ${
            sidebarOpen
              ? "fixed bottom-0 left-0 top-[44px] z-30 w-60 overflow-y-auto shadow-2xl md:static md:z-auto md:shadow-none"
              : "w-0 overflow-hidden border-r-0"
          }`}
          style={{
            backgroundColor: "var(--aws-bg-subnav)",
            borderColor: "var(--aws-border)",
          }}
        >
          <div className="flex h-full flex-col justify-between">
            <div>
              {/* Service Title Header */}
              <div
                className="flex items-center justify-between border-b px-4 py-3"
                style={{ borderColor: "var(--aws-border)" }}
              >
                <Link
                  href="/hosted-zones"
                  className="text-[16px] font-bold tracking-tight"
                  style={{ color: "var(--aws-text-primary)" }}
                >
                  Route 53
                </Link>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded p-1 hover:bg-black/5"
                  title="Collapse navigation"
                >
                  <X className="h-4 w-4" style={{ color: "var(--aws-text-muted)" }} />
                </button>
              </div>

              {/* Navigation Sections */}
              <nav className="space-y-4 px-2 py-3" aria-label="Route 53 Navigation">
                {NAV_GROUPS.map((group, idx) => (
                  <div key={group.title || `group-${idx}`}>
                    {group.title && (
                      <div
                        className="mb-1 px-2.5 text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: "var(--aws-text-muted)" }}
                      >
                        {group.title}
                      </div>
                    )}
                    <ul className="space-y-0.5">
                      {group.items.map((item) => {
                        const active =
                          pathname === item.href ||
                          (item.href !== "/dashboard" &&
                            pathname.startsWith(item.href));
                        const Icon = item.icon;
                        return (
                          <li key={item.href}>
                            <Link
                              href={item.href}
                              onClick={() => {
                                if (
                                  typeof window !== "undefined" &&
                                  window.innerWidth < 768
                                ) {
                                  setSidebarOpen(false);
                                }
                              }}
                              className={`flex items-center justify-between rounded-[4px] px-2.5 py-1.5 text-[13px] transition-colors ${
                                active
                                  ? "font-bold"
                                  : "hover:bg-black/5"
                              }`}
                              style={{
                                color: active
                                  ? "var(--aws-blue)"
                                  : "var(--aws-text-primary)",
                                backgroundColor: active
                                  ? "var(--aws-row-selected)"
                                  : undefined,
                              }}
                            >
                              <span className="flex items-center gap-2">
                                <Icon className="h-4 w-4 shrink-0" />
                                {item.label}
                              </span>
                              {"badge" in item && item.badge && (
                                <span
                                  className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: "var(--aws-bg-badge)",
                                    color: "var(--aws-text-muted)",
                                  }}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </nav>
            </div>

            {/* Sidebar Footer */}
            <div
              className="border-t p-3 text-[12px]"
              style={{ borderColor: "var(--aws-border)" }}
            >
              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left hover:bg-black/5"
                style={{ color: "var(--aws-text-secondary)" }}
              >
                <Keyboard className="h-4 w-4" />
                <span>Keyboard shortcuts</span>
                <kbd
                  className="ml-auto rounded border px-1.5 text-[11px]"
                  style={{ borderColor: "var(--aws-border-strong)" }}
                >
                  ?
                </kbd>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Sub-header with sidebar toggle + AWS Breadcrumbs */}
          <div
            className="flex items-center gap-2 border-b px-4 py-2.5"
            style={{
              backgroundColor: "var(--aws-bg-surface)",
              borderColor: "var(--aws-border)",
            }}
          >
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="mr-1 rounded border p-1 hover:bg-black/5"
                style={{ borderColor: "var(--aws-border)" }}
                title="Open Route 53 navigation"
              >
                <Menu className="h-4 w-4" />
              </button>
            )}
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px]">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && (
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: "var(--aws-text-muted)" }}
                      />
                    )}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="hover:underline"
                        style={{ color: "var(--aws-blue)" }}
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={isLast ? "font-bold" : ""}
                        style={{ color: "var(--aws-text-primary)" }}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          {/* Page Content */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 p-3.5 sm:p-6">
            <Flashbar />
            {children}
          </main>
        </div>
      </div>

      <KeyboardShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
