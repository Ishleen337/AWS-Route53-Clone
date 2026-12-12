"use client";

import { Keyboard } from "lucide-react";
import { Modal } from "@/components/Modal";

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; joiner?: "+" | "then"; desc: string }> = [
  { keys: ["?"], desc: "Open keyboard shortcuts reference" },
  { keys: ["/"], desc: "Focus search bar in current table" },
  { keys: ["Ctrl", "K"], joiner: "+", desc: "Focus AWS global search bar (or Alt + S)" },
  { keys: ["c"], desc: "Create Hosted Zone (list/dashboard) or Create Record (zone)" },
  { keys: ["i"], desc: "Open Import BIND Zone File modal (inside zone)" },
  { keys: ["e"], desc: "Open Export Hosted Zone modal (inside zone)" },
  { keys: ["g", "h"], joiner: "then", desc: "Navigate to Hosted Zones" },
  { keys: ["g", "d"], joiner: "then", desc: "Navigate to Route 53 Dashboard" },
  { keys: ["t"], desc: "Toggle Dark / Light mode" },
  { keys: ["Delete"], desc: "Delete selected hosted zones or DNS records" },
  { keys: ["Esc"], desc: "Close open modal, dropdown, or clear selection" },
];

export function KeyboardShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Keyboard Shortcuts"
      subtitle="Navigate and manage Route 53 hosted zones and DNS records faster"
      size="md"
      footer={
        <button type="button" onClick={onClose} className="aws-btn-primary">
          Close
        </button>
      }
    >
      <div className="space-y-2">
        <div
          className="mb-3 flex items-center gap-2 rounded border px-3 py-2 text-[13px]"
          style={{
            borderColor: "var(--aws-border)",
            backgroundColor: "var(--aws-code-bg)",
            color: "var(--aws-text-secondary)",
          }}
        >
          <Keyboard className="h-4 w-4 shrink-0 text-[#0972d3]" />
          <span>
            Shortcuts are disabled while typing inside form inputs or textareas.
          </span>
        </div>
        <div
          className="divide-y rounded border"
          style={{ borderColor: "var(--aws-border)" }}
        >
          {SHORTCUTS.map((item) => (
            <div
              key={item.desc}
              className="flex items-center justify-between px-3.5 py-2.5 text-[13px]"
              style={{ borderColor: "var(--aws-border)" }}
            >
              <span style={{ color: "var(--aws-text-primary)" }}>
                {item.desc}
              </span>
              <div className="flex items-center gap-1">
                {item.keys.map((k, idx) => (
                  <span key={`${item.desc}-${k}`} className="flex items-center gap-1">
                    {idx > 0 && (
                      <span
                        className="text-[11px]"
                        style={{ color: "var(--aws-text-muted)" }}
                      >
                        {item.joiner || "then"}
                      </span>
                    )}
                    <kbd
                      className="rounded border px-2 py-0.5 font-mono text-[12px] font-semibold shadow-sm"
                      style={{
                        backgroundColor: "var(--aws-bg-surface)",
                        borderColor: "var(--aws-border-strong)",
                        color: "var(--aws-text-primary)",
                      }}
                    >
                      {k}
                    </kbd>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
