"use client";

import React from "react";
import { useToast } from "@/hooks/useToast";
import { Button } from "@/components/ui/button";

/**
 * Demo component showing how to use the Apple-style toast notifications
 * This can be used as a reference or added to your app for testing
 */
export default function ToastDemo() {
  const toast = useToast();

  return (
    <div className="p-8 space-y-6 max-w-2xl mx-auto">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Toast Notifications Demo</h1>
        <p className="text-muted-foreground">
          Click the buttons below to see different toast notifications
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Button
          variant="default"
          onClick={() =>
            toast.success({
              title: "Success!",
              description: "Your operation completed successfully",
            })
          }
        >
          Success Toast
        </Button>

        <Button
          variant="destructive"
          onClick={() =>
            toast.error({
              title: "Error occurred",
              description: "Something went wrong. Please try again.",
            })
          }
        >
          Error Toast
        </Button>

        <Button
          variant="secondary"
          onClick={() =>
            toast.info({
              title: "Information",
              description: "Here is some useful information for you",
            })
          }
        >
          Info Toast
        </Button>

        <Button
          variant="outline"
          onClick={() =>
            toast.warning({
              title: "Warning",
              description: "Please review this before proceeding",
            })
          }
        >
          Warning Toast
        </Button>

        <Button
          onClick={() =>
            toast.success({
              title: "Quick notification",
              duration: 2000,
            })
          }
        >
          Short Duration (2s)
        </Button>

        <Button
          onClick={() =>
            toast.success({
              title: "Long notification",
              description: "This will stay visible for 10 seconds",
              duration: 10000,
            })
          }
        >
          Long Duration (10s)
        </Button>

        <Button
          onClick={() =>
            toast.success({
              title: "Title only",
            })
          }
        >
          Title Only
        </Button>

        <Button
          onClick={() => {
            toast.success({ title: "First toast" });
            setTimeout(() => toast.info({ title: "Second toast" }), 200);
            setTimeout(() => toast.warning({ title: "Third toast" }), 400);
            setTimeout(() => toast.error({ title: "Fourth toast" }), 600);
          }}
        >
          Multiple Toasts
        </Button>
      </div>

      <div className="space-y-4 pt-6 border-t">
        <h2 className="text-xl font-semibold">Usage Example</h2>
        <pre className="bg-card p-4 rounded-lg overflow-x-auto text-sm">
          <code>{`import { useToast } from '@/hooks/useToast';

function MyComponent() {
  const toast = useToast();

  const handleAction = () => {
    toast.success({
      title: 'Success!',
      description: 'Action completed',
      duration: 3000, // optional
    });
  };

  return <button onClick={handleAction}>Click me</button>;
}`}</code>
        </pre>
      </div>
    </div>
  );
}
