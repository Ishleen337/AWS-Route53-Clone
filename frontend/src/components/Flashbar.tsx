"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useNotifications, type FlashType } from "@/context/NotificationContext";

const STYLE_MAP: Record<
  FlashType,
  { bg: string; border: string; icon: React.ReactNode }
> = {
  success: {
    bg: "bg-[#037f0c]",
    border: "border-[#037f0c]",
    icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-white" />,
  },
  error: {
    bg: "bg-[#d91515]",
    border: "border-[#d91515]",
    icon: <AlertCircle className="h-5 w-5 shrink-0 text-white" />,
  },
  warning: {
    bg: "bg-[#8d6605]",
    border: "border-[#8d6605]",
    icon: <AlertTriangle className="h-5 w-5 shrink-0 text-white" />,
  },
  info: {
    bg: "bg-[#0972d3]",
    border: "border-[#0972d3]",
    icon: <Info className="h-5 w-5 shrink-0 text-white" />,
  },
};

export function Flashbar() {
  const { messages, dismiss } = useNotifications();
  if (messages.length === 0) return null;

  return (
    <div className="mb-4 space-y-2" role="region" aria-label="Notifications">
      {messages.map((msg) => {
        const s = STYLE_MAP[msg.type];
        return (
          <div
            key={msg.id}
            className={`flex items-start justify-between gap-3 rounded-[8px] border px-3.5 py-2.5 text-white shadow-sm sm:px-4 sm:py-3 ${s.bg} ${s.border}`}
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              {s.icon}
              <div className="min-w-0 flex-1 text-[13px] leading-5 sm:text-[14px]">
                <span className="break-words font-bold">{msg.header}</span>
                {msg.content && (
                  <p className="mt-0.5 break-words text-[12px] text-white/95 sm:text-[13px]">
                    {msg.content}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => dismiss(msg.id)}
              className="shrink-0 rounded p-0.5 text-white/85 hover:bg-white/15 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
