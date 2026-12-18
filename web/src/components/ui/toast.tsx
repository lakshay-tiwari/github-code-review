"use client";

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";

type ToastVariant = "default" | "success" | "error";

interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: number;
}

const ToastContext = createContext<(t: ToastInput) => void>(() => {});

/** Returns `toast({ title, description, variant })` */
export function useToast() {
  return useContext(ToastContext);
}

const icons = { default: Info, success: CircleCheck, error: CircleAlert };
const iconColor = { default: "text-fg-muted", success: "text-success", error: "text-danger" };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const mounted = useMounted();
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);

  const toast = useCallback(
    (t: ToastInput) => {
      const id = nextId.current++;
      setItems((list) => [...list.slice(-2), { ...t, id }]);
      setTimeout(() => dismiss(id), t.duration ?? 4500);
    },
    [dismiss]
  );

  const value = useMemo(() => toast, [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted &&
        createPortal(
          <div
            aria-live="polite"
            role="status"
            className="pointer-events-none fixed bottom-4 right-4 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2"
            style={{ zIndex: "var(--z-toast)" as unknown as number }}
          >
            {items.map((t) => {
              const Icon = icons[t.variant ?? "default"];
              return (
                <div
                  key={t.id}
                  className="pointer-events-auto flex animate-fade-in-up items-start gap-3 rounded-xl border border-line-strong bg-overlay p-3.5 shadow-e3"
                >
                  <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", iconColor[t.variant ?? "default"])} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-fg">{t.title}</p>
                    {t.description && <p className="mt-0.5 text-[13px] text-fg-muted">{t.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    aria-label="Dismiss notification"
                    className="focus-ring -m-1 rounded-md p-1 text-fg-subtle hover:bg-hover hover:text-fg"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}
