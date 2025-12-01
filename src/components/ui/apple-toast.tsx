"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, XCircle, Info, AlertTriangle, X } from "lucide-react";
import { useToastStore, Toast, ToastType } from "@/store/toastStore";
import { Button } from "./button";

const toastIcons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle className="w-5 h-5 text-green-500" />,
  error: <XCircle className="w-5 h-5 text-red-500" />,
  info: <Info className="w-5 h-5 text-blue-500" />,
  warning: <AlertTriangle className="w-5 h-5 text-yellow-500" />,
};

const toastColors: Record<ToastType, string> = {
  success: "bg-green-500/10 border-green-500/20",
  error: "bg-red-500/10 border-red-500/20",
  info: "bg-blue-500/10 border-blue-500/20",
  warning: "bg-yellow-500/10 border-yellow-500/20",
};

const ToastItem = ({ toast }: { toast: Toast }) => {
  const removeToast = useToastStore((state) => state.removeToast);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -50, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{
        type: "spring",
        stiffness: 400,
        damping: 30,
      }}
      className={`
        relative overflow-hidden rounded-2xl border backdrop-blur-xl
        ${toastColors[toast.type]}
        shadow-lg shadow-black/5
        min-w-[320px] max-w-md
      `}
    >
      <div className="p-4 flex items-start gap-3">
        <div className="shrink-0 mt-0.5">{toastIcons[toast.type]}</div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">{toast.title}</p>
          {toast.description && (
            <p className="text-xs text-muted-foreground mt-1">
              {toast.description}
            </p>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => removeToast(toast.id)}
          className="shrink-0 h-6 w-6"
          aria-label="Close notification"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Progress bar */}
      {toast.duration && (
        <motion.div
          className="h-1 bg-gradient-to-r from-primary/50 to-primary"
          initial={{ width: "100%" }}
          animate={{ width: "0%" }}
          transition={{
            duration: toast.duration / 1000,
            ease: "linear",
          }}
        />
      )}
    </motion.div>
  );
};

export const AppleToast = () => {
  const toasts = useToastStore((state) => state.toasts);

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none">
      <div className="flex flex-col gap-2 pointer-events-auto">
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <ToastItem key={toast.id} toast={toast} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
