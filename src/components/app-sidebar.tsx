"use client";

import {
    IconBell,
    IconCamera,
    IconChartBar,
    IconDashboard,
    IconDatabase,
    IconFileAi,
    IconFileDescription,
    IconFileWord,
    IconFolder,
    IconHelp,
    IconInnerShadowTop,
    IconListDetails,
    IconReport,
    IconSearch,
    IconSettings,
    IconUsers,
} from "@tabler/icons-react";

import { NavDocuments } from "@/components/nav-documents";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useAuth } from "@/context/AuthContext";
import { useEffect, useState } from "react";
import { UserMetadata } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useNavigation } from "@/context/NavigationContext";





export  function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { user , signOut , loading} =  useAuth();
      const { navMain,  navSecondary, documents } = useNavigation();

    const router = useRouter()
    const [userData, setUserData] = useState<UserMetadata | undefined | null>(null)

    

    const setUserMetaData = () => { 
        const userMetaData = user?.user_metadata;
        setUserData(userMetaData)
        console.log("spabase", userMetaData);
     }

    const handleLogOut = () => {
        signOut()
        setUserData(null)
        router.push("/login")
    }

    useEffect(() => {
        const update = async () => { 
            await Promise.resolve()
            setUserMetaData()
         }
         update()
    }, [user]);


    if (loading) {
      return <div>Loading....</div>
    }

    
    return (
        <Sidebar collapsible="offcanvas" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            className="data-[slot=sidebar-menu-button]:!p-1.5"
                        >
                            <a href="#">
                                <IconInnerShadowTop className="!size-5" />
                                <span className="text-base font-semibold">
                                    Sentinel
                                </span>
                            </a>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <NavMain items={navMain} />
                <NavSecondary items={navSecondary} className="mt-auto" />
            </SidebarContent>
            <SidebarFooter>
                <NavUser user={userData} onLogOut={handleLogOut}/>
            </SidebarFooter>
        </Sidebar>
    );
}