"use client"

import React from "react";
import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
      <div className="inline-flex items-center justify-center rounded-full p-4 bg-background/80 border border-border shadow">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    </div>
  );
}
