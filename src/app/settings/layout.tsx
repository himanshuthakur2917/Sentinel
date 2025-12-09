"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Settings,
  User,
  Shield,
  Palette,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useLoading } from "@/context/LoadingContext";
import { useRouter } from "next/navigation";

export const navigationItems = [
  {
    title: "Profile",
    href: "/settings/profile",
    icon: User,
    description: "Update your profile information",
  },
  {
    title: "Notifications",
    href: "/settings/notifications",
    icon: Bell,
    description: "Manage notification preferences",
  },
  {
    title: "Privacy",
    href: "/settings/privacy",
    icon: Shield,
    description: "Control your privacy settings",
  },
  {
    title: "Appearance",
    href: "/settings/appearance",
    icon: Palette,
    description: "Customize the app appearance",
  },
];

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const {show,hide}= useLoading()

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-gradient-to-br from-primary/20 to-accent/20 rounded-lg">
                <Settings className="h-6 w-6 text-primary" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            </div>
            <p className="text-muted-foreground">
              Manage your account settings and preferences
            </p>
          </div>
          <div>
            <Button onClick={() => {
              show()
              router.push("/dashboard")
              hide()
            }}><ArrowLeft/>Return to Dashboard</Button>
          </div>
        </div>

        {/* Dashboard Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <aside className="lg:col-span-1">
            <nav className="space-y-1 sticky top-20">
              {navigationItems.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all group",
                      "hover:bg-accent/50 hover:shadow-sm",
                      isActive
                        ? "bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 shadow-md"
                        : "border border-transparent"
                    )}
                  >
                    <div
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        isActive
                          ? "bg-primary/20 text-primary"
                          : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div
                        className={cn(
                          "text-sm font-medium truncate",
                          isActive ? "text-primary" : "text-foreground"
                        )}
                      >
                        {item.title}
                      </div>
                      <div className="text-xs text-muted-foreground truncate hidden lg:block">
                        {item.description}
                      </div>
                    </div>
                    <ChevronRight
                      className={cn(
                        "h-4 w-4 transition-transform",
                        isActive
                          ? "text-primary translate-x-0.5"
                          : "text-muted-foreground opacity-0 group-hover:opacity-100"
                      )}
                    />
                  </Link>
                );
              })}
            </nav>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-3">
            <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl shadow-lg">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
