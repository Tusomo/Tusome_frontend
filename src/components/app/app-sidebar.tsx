"use client";

import { spring, useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { Crown } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { GraduationCapMark } from "@/components/brand";
import { SubscriptionStatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { primaryRole, resolveConsole } from "@/lib/auth/roles";
import { adminNavSections, isNavItemActive, navItemsFor } from "@/lib/navigation";
import { useMySubscription } from "@/lib/query/subscriptions";
import { cn } from "@/lib/utils";

type AppSidebarProps = {
  roleSlugs: string[];
};

const NAV_PILL_LAYOUT_ID = "console-nav-active";
const MotionLink = motion.create(Link);

/**
 * Clean W3Schools-inspired navigation sidebar.
 * Neutral surface with crisp standalone dark icons and restrained emerald active outline.
 */
export function AppSidebar({ roleSlugs }: AppSidebarProps) {
  const pathname = usePathname();
  const reduceMotion = useShouldReduceMotion();
  const isStudent = roleSlugs.includes("student");
  const sections =
    resolveConsole(roleSlugs) === "admin"
      ? adminNavSections()
      : [{ label: "Navigate", items: navItemsFor(roleSlugs) }];

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border bg-sidebar">
      <div className="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground">
        <SidebarHeader className="border-b border-sidebar-border/70 px-3 py-3">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                asChild
                tooltip="Tusome home"
                className="h-auto rounded-lg px-2 py-2 hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-[#15B54D]/45 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-1.5"
              >
                <Link
                  href="/"
                  aria-label="Tusome — go to landing page"
                  className="flex items-center gap-3"
                >
                  <GraduationCapMark className="h-9 w-11 shrink-0 group-data-[collapsible=icon]:h-6 group-data-[collapsible=icon]:w-7" />
                  <span className="flex min-w-0 flex-col gap-0.5 leading-none group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-display text-[28px] leading-none tracking-tight text-foreground">
                      Tusome
                    </span>
                    <span className="truncate text-[11px] font-medium text-muted-foreground">
                      {primaryRole(roleSlugs)} console
                    </span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent className="px-1.5 py-2">
          <nav aria-label="Console">
            {sections.map((section) => (
              <SidebarGroup key={section.label}>
                <SidebarGroupLabel className="px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  {section.label}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu className="gap-0.5">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = isNavItemActive(pathname, item);

                      return (
                        <SidebarMenuItem key={item.href}>
                          <SidebarMenuButton
                            asChild
                            isActive={active}
                            tooltip={item.label}
                            className={cn(
                              "relative isolate h-9 rounded-lg px-2.5 font-medium text-sidebar-foreground transition-colors",
                              "hover:bg-sidebar-accent hover:text-foreground",
                              "data-active:bg-transparent data-active:text-[#13502D] dark:data-active:text-[#1FD15E]",
                              "data-active:hover:bg-transparent",
                            )}
                          >
                            <MotionLink
                              href={item.href}
                              aria-current={active ? "page" : undefined}
                              whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                              transition={spring.press}
                            >
                              {active ? (
                                <motion.span
                                  aria-hidden
                                  layoutId={NAV_PILL_LAYOUT_ID}
                                  className="absolute inset-0 -z-10 rounded-lg border border-[#15B54D]/45 bg-[#15B54D]/10"
                                  transition={spring.selection}
                                />
                              ) : null}
                              <Icon
                                className={cn(
                                  "size-[18px] shrink-0",
                                  active
                                    ? "text-[#15B54D]"
                                    : "text-foreground/80",
                                )}
                                strokeWidth={1.75}
                                aria-hidden
                              />
                              <span className="text-[13.5px]">{item.label}</span>
                            </MotionLink>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </nav>
        </SidebarContent>

        {isStudent ? <StudentPlanCard /> : null}

        <SidebarRail />
      </div>
    </Sidebar>
  );
}

function StudentPlanCard() {
  const { data, isPending, isError } = useMySubscription();
  const subscription = data?.subscription ?? null;

  return (
    <SidebarFooter className="border-t border-sidebar-border/70 p-3 group-data-[collapsible=icon]:hidden">
      <div className="rounded-xl border border-border bg-sr-tint p-3">
        <div className="flex items-start gap-2.5">
          <Crown className="mt-0.5 size-4 shrink-0 text-foreground" strokeWidth={1.75} aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              Subscription
            </p>
            {isPending ? (
              <span className="mt-1 block h-4 w-24 animate-pulse rounded bg-muted" />
            ) : (
              <p className="truncate text-sm font-semibold text-foreground">
                {isError ? "Unavailable" : (subscription?.display_name ?? "No active subjects")}
              </p>
            )}
            {subscription ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <SubscriptionStatusBadge status={subscription.status} />
                {subscription.days_remaining !== null ? (
                  <span className="text-xs text-muted-foreground">
                    {subscription.days_remaining}d left
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        <Button
          asChild
          size="sm"
          className="mt-3 h-8 w-full rounded-lg border border-[#13502D]/20 bg-[#FFD926] text-xs font-semibold text-[#092414] hover:bg-[#F5CC14]"
        >
          <Link href="/student/subscription">
            {subscription ? "Manage subscription" : "Choose subjects"}
          </Link>
        </Button>
      </div>
    </SidebarFooter>
  );
}
