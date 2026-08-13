"use client";

import Link from "next/link";
import { type Icon } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { routePrefetchers } from "@/lib/queries";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from "@/components/ui/sidebar";

export function NavMain({
  items,
}: {
  items: {
    title: string;
    url: string;
    icon?: Icon;
  }[];
}) {
  const queryClient = useQueryClient();

  const prefetchRoute = (url: string) => {
    const run = routePrefetchers[url];
    if (run) run(queryClient);
  };

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild tooltip={item.title}>
                <Link
                  href={item.url}
                  onMouseEnter={() => prefetchRoute(item.url)}
                  onFocus={() => prefetchRoute(item.url)}
                  onTouchStart={() => prefetchRoute(item.url)}
                >
                  {item.icon && <item.icon />}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
