"use client";

import React, { createContext, useCallback, useContext, useState } from "react";

export type FlashType = "success" | "error" | "info" | "warning";

export interface FlashMessage {
  id: string;
  type: FlashType;
  header: string;
  content?: string;
  createdAt: string;
}

interface NotificationContextValue {
  messages: FlashMessage[];
  history: FlashMessage[];
  notify: (type: FlashType, header: string, content?: string) => void;
  dismiss: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(
  undefined
);

export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [messages, setMessages] = useState<FlashMessage[]>([]);
  const [history, setHistory] = useState<FlashMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const notify = useCallback(
    (type: FlashType, header: string, content?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const msg: FlashMessage = {
        id,
        type,
        header,
        content,
        createdAt: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [msg, ...prev].slice(0, 4));
      setHistory((prev) => [msg, ...prev].slice(0, 20));
      setTimeout(() => {
        setMessages((prev) => prev.filter((m) => m.id !== id));
      }, 6500);
    },
    []
  );

  const clearAll = useCallback(() => setMessages([]), []);

  return (
    <NotificationContext.Provider
      value={{ messages, history, notify, dismiss, clearAll }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error(
      "useNotifications must be used within NotificationProvider"
    );
  }
  return ctx;
}
