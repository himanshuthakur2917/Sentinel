"use client";

import {
  createContext,
  useContext,
  ReactNode,
  useState,
  useEffect,
} from "react";
import { usePathname } from "next/navigation";
import {
  IconBell,
  IconDashboard,
  IconChartBar,
  IconFolder,
  IconUsers,
  IconCamera,
  IconFileDescription,
  IconFileAi,
  IconSettings,
  IconHelp,
  IconSearch,
  IconDatabase,
  IconReport,
  IconFileWord,
  Icon,
  IconHome,
} from "@tabler/icons-react";

// Types
interface NavItem {
  title: string;
  url: string;
  icon: Icon;
}

interface NavCloudItem {
  title: string;
  icon: Icon;
  isActive?: boolean;
  url: string;
  items: {
    title: string;
    url: string;
  }[];
}

interface DocumentItem {
  name: string;
  url: string;
  icon: Icon;
}

interface NavigationData {
  navMain: NavItem[];
  navClouds?: NavCloudItem[];
  navSecondary: NavItem[];
  documents?: DocumentItem[];
  activeUrl: string;
  setActiveUrl: (url: string) => void;
  activeTitle: string;
  setActiveTitle: (title: string) => void;
  activeIcon: Icon | null;
  setActiveIcon: (icon: Icon | null) => void;
}

// Default navigation data
const defaultNavData: NavigationData = {
  navMain: [
    {
      title: "Home",
      url: "/dashboard",
      icon: IconHome,
    },
    {
      title: "Reminders",
      url: "/dashboard/reminders",
      icon: IconBell,
    },
    {
      title: "Analytics",
      url: "/dashboard/analytics",
      icon: IconChartBar,
    },
    {
      title: "Projects",
      url: "#",
      icon: IconFolder,
    },
    {
      title: "Team",
      url: "#",
      icon: IconUsers,
    },
  ],
  navSecondary: [
    {
      title: "Settings",
      url: "/settings/notifications",
      icon: IconSettings,
    },
    {
      title: "Get Help",
      url: "#",
      icon: IconHelp,
    },
    {
      title: "Search",
      url: "#",
      icon: IconSearch,
    },
  ],
  activeUrl: "/dashboard",
  setActiveUrl: () => {},
  activeTitle: "Home",
  setActiveTitle: () => {},
  activeIcon: IconHome,
  setActiveIcon: () => {},
};

// Create Context
const NavigationContext = createContext<NavigationData | undefined>(undefined);

// Provider Component
export function NavigationProvider({ children }: { children: ReactNode }) {
  const [activeUrl, setActiveUrl] = useState("/dashboard");
  const [activeTitle, setActiveTitle] = useState("Home");
  const [activeIcon, setActiveIcon] = useState<Icon | null>(IconHome);
  const pathname = usePathname();


  useEffect(() => {
    if (!pathname) return;

    // search both main and secondary nav items for a matching url
    const combined = [
      ...(defaultNavData.navMain || []),
      ...(defaultNavData.navSecondary || []),
    ];

    const match = combined.find((item) => {
      if (!item.url || item.url === "#") return false;
      // exact match or startsWith to handle nested routes
      return item.url === pathname
    });

    if (match) {
      Promise.resolve().then(() => {
        setActiveUrl(match.url);
      });
      Promise.resolve().then(() => {
        setActiveTitle(match.title);
      });
      Promise.resolve().then(() => {
        setActiveIcon(match.icon);
      });
      console.log(activeTitle)
  console.log(pathname)
  console.log(match)

    }
  }, [pathname]);

  const value: NavigationData = {
    ...defaultNavData,
    activeUrl,
    setActiveUrl,
    activeTitle,
    setActiveTitle,
    activeIcon,
    setActiveIcon,
  };

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}

// Custom Hook
export function useNavigation() {
  const context = useContext(NavigationContext);
  if (context === undefined) {
    throw new Error("useNavigation must be used within a NavigationProvider");
  }
  return context;
}
