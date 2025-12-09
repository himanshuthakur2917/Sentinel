"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";

interface NotificationPermissionProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  disabled?: boolean;
}

export function NotificationPermission({
  enabled,
  onToggle,
  disabled,
}: NotificationPermissionProps) {
  return enabled ? (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2">
        <CheckCircle className="h-4 w-4 text-chart-1" />
        <p className="text-xs text-chart-1 font-medium">Enabled</p>
      </div>
      <Button
        type="button"
        onClick={() => onToggle(false)}
        disabled={disabled}
        size="sm"
        variant="outline"
        className="border-chart-2/50 cursor-pointer text-destructive hover:bg-accent hover:text-destructive hover:border-chart-2"
      >
        Disable
      </Button>
    </div>
  ) : (
    <Button
      type="button"
      onClick={() => onToggle(true)}
      disabled={disabled}
      size="sm"
      variant="default"
      className="bg-chart-2 hover:bg-chart-2/90 text-primary-foreground shadow-md shadow-chart-2/25 transition-all hover:shadow-lg hover:shadow-chart-2/40"
    >
      Enable
    </Button>
  );
}
