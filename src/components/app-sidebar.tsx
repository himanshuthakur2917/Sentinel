"use client";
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
import Image from "next/image";
import sentinelLogo from "@/assests/logo/sentinel-logo.png"





export  function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { user , signOut , loading} =  useAuth();
      const { navMain,  navSecondary} = useNavigation();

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
      return null
    }

    
    return (
        <Sidebar collapsible="offcanvas" {...props}>
            <SidebarHeader>
                <div className="flex gap-0.5">
                                <Image className="px-0" src={sentinelLogo} width={30} height={30}  alt="sentinel"/>
                                <span className="text-xl font-heading">
                                    entinel
                                </span>
                            </div>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            asChild
                            className="data-[slot=sidebar-menu-button]:!p-1.5"
                        >    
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