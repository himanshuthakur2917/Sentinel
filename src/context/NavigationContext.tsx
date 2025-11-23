'use client';

import { createContext, useContext, ReactNode } from 'react';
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
} from '@tabler/icons-react';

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
}

// Create Context
const NavigationContext = createContext<NavigationData | undefined>(undefined);

// Provider Component
export function NavigationProvider({ children }: { children: ReactNode }) {
    return (
        <NavigationContext.Provider value={defaultNavData}>
            {children}
        </NavigationContext.Provider>
    );
}

// Custom Hook
export function useNavigation() {
    const context = useContext(NavigationContext);
    if (context === undefined) {
        throw new Error('useNavigation must be used within a NavigationProvider');
    }
    return context;
}