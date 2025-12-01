"use client"
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useNavigation } from "@/context/NavigationContext";

const DashboardLayout = ({children}:React.PropsWithChildren) => {
    const {activeTitle} = useNavigation();
  return (
    <SidebarProvider
            style={
                {
                    "--sidebar-width": "calc(var(--spacing) * 72)",
                    "--header-height": "calc(var(--spacing) * 12)",
                } as React.CSSProperties
            }
        >
            <AppSidebar variant="inset" />
            <SidebarInset>
                <SiteHeader title={activeTitle}/>
                <div className="pt-5">
                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}

export default DashboardLayout