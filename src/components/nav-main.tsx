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
import { usePathname, useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { } from "@radix-ui/react-dialog"
import { Dialog,DialogTrigger,DialogContent } from "./ui/dialog"
import { QuickCreateReminder } from "./create-reminder-modal"

export function NavMain({
  items,
}: {
  items: {
    title: string
    url: string
    icon?: Icon
  }[]
}) {
  const [active, setActive] = useState(false)
  const menuItemRef = useRef(null)
  const router = useRouter()
  const pathname = usePathname()
  const handleButtons = (url:string) => {
    setActive(true) 
    console.log(menuItemRef)
    router.push(url)
   }
  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2">
            <Dialog>
              <DialogTrigger asChild>
              <SidebarMenuButton
              tooltip="Quick Create"
              className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground min-w-8 duration-200 ease-linear"
            >
              <IconCirclePlusFilled />
              <span>Quick Create</span>
            </SidebarMenuButton>
            </DialogTrigger>
            <DialogContent className="w-full px-4">
              <QuickCreateReminder/>
            </DialogContent>
            </Dialog>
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
            const isActive = pathname === item.url
            return (
            
            <SidebarMenuItem ref={menuItemRef} key={item.title}>
              <SidebarMenuButton  onClick={() => { handleButtons(item.url); console.log(menuItemRef) }} isActive={isActive} tooltip={item.title}>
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