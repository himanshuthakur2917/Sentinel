"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Home, Search } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-chart-2/5 pointer-events-none" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-destructive/10 to-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-chart-4/10 to-chart-1/10 rounded-full blur-3xl pointer-events-none" />

      <div className="text-center space-y-8 relative z-10 max-w-2xl">
        {/* 404 Text */}
        <div className="space-y-4">
          <h1 className="text-9xl font-bold bg-gradient-to-r from-primary via-accent-foreground to-destructive bg-clip-text text-transparent">
            404
          </h1>
          <div className="space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">
              Page Not Found
            </h2>
            <p className="text-muted-foreground text-lg">
              Oops! The page you're looking for seems to have wandered off.
            </p>
          </div>
        </div>

        {/* Decorative Icon */}
        <div className="flex justify-center">
          <div className="p-6 bg-gradient-to-br from-primary/20 to-accent/20 rounded-full">
            <Search className="h-16 w-16 text-primary" />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
          <Button
            onClick={() => router.back()}
            variant="outline"
            size="lg"
            className="gap-2 border-border/50 hover:bg-muted/50 min-w-[160px]"
          >
            <ArrowLeft className="h-5 w-5" />
            Go Back
          </Button>
          <Link href="/">
            <Button
              size="lg"
              className="gap-2 bg-gradient-to-r from-primary to-accent-foreground hover:from-primary/90 hover:to-accent-foreground/90 text-primary-foreground shadow-lg shadow-primary/25 min-w-[160px]"
            >
              <Home className="h-5 w-5" />
              Go Home
            </Button>
          </Link>
        </div>

        {/* Help Text */}
        <div className="pt-8 border-t border-border/50">
          <p className="text-sm text-muted-foreground">
            If you believe this is an error, please contact support or try
            refreshing the page.
          </p>
        </div>
      </div>
    </div>
  );
}
