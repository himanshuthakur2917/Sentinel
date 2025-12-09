"use client"

import { IconCirclePlusFilled, IconMail, type Icon } from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useRouter } from "next/navigation"
import { Dialog,DialogTrigger,DialogContent } from "./ui/dialog"
import { useNavigation } from "@/context/NavigationContext"
import { QuickCreateWizard } from "./quick-create-wizard"
import { useState } from "react"
import { useAuth } from "@/context/AuthContext"
import { useLoading } from "@/context/LoadingContext"
import { useReminderStore } from "@/store/reminderStore"


export function NavMain({
  items,
}: {
  items: {
    title: string
    url: string
    icon?: Icon
  }[]
}) {
  const router = useRouter()
  const { activeTitle , setActiveUrl, setActiveTitle, setActiveIcon } = useNavigation()
  const [wizardOpen, setWizardOpen] = useState(false);
  const { user } = useAuth();
  const { show,hide } = useLoading();
  const fetchReminders = useReminderStore((state) => state.fetchReminders)
  
  const handleButtons = (url: string, title: string, icon: Icon) => {
    setActiveUrl(url)
    setActiveTitle(title)
    setActiveIcon(icon)
    router.push(url)
  }
  
  
  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2">
              <SidebarMenuButton
              tooltip="Quick Create"
              onClick={() => {
                setWizardOpen(true)
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground min-w-8 duration-200 ease-linear"
            >
              <IconCirclePlusFilled />
              <span className="font-semibold">Quick Create</span>
            </SidebarMenuButton>
              <QuickCreateWizard
                open={wizardOpen}
                onOpenChange={setWizardOpen}
                onSuccess={async () => {
                  if (user) {
                    show();
                    await fetchReminders(user.id)
                    hide()
                  }
                }}
              />
            <Button
              size="icon"
              className="size-8 group-data-[collapsible=icon]:opacity-0"
              variant="outline"
            >
              <IconMail />
              <span className="sr-only">Inbox</span>
            </Button>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarMenu>
          {items.map((item) => { 
            const isActive = activeTitle === item.title
            return (
            
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton  onClick={() => item.icon && handleButtons(item.url, item.title, item.icon)} isActive={isActive} tooltip={item.title}>
                {item.icon && <item.icon />}
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )})}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}