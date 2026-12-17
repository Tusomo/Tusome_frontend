"use client";

import { spring, useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { Crown, GraduationCap } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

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
import { consoleHome, primaryRole, resolveConsole } from "@/lib/auth/roles";
import { adminNavSections, isNavItemActive, navItemsFor } from "@/lib/navigation";
import { useMySubscription } from "@/lib/query/subscriptions";
import { cn } from "@/lib/utils";

type AppSidebarProps = {
  roleSlugs: string[];
};

const NAV_PILL_LAYOUT_ID = "console-nav-active";
const MotionLink = motion.create(Link);

/** Console navigation. Collapses to icons on desktop and becomes a sheet on mobile. */
export function AppSidebar({ roleSlugs }: AppSidebarProps) {
  const pathname = usePathname();
  const reduceMotion = useShouldReduceMotion();
  const isStudent = roleSlugs.includes("student");
  // Admins get grouped subsections (System / Academic / Finance); the other
  // consoles keep one flat list under a single "Navigate" heading.
  const sections =
    resolveConsole(roleSlugs) === "admin"
      ? adminNavSections()
      : [{ label: "Navigate", items: navItemsFor(roleSlugs) }];

  return (
    <Sidebar collapsible="icon">
      {/*
        A soft vertical sheen over `--sidebar` so the blue reads as a surface
        rather than a flat block. Decorative only: it never takes pointer events.
      */}
      <div className="relative flex h-full w-full flex-col bg-gradient-to-b from-white/[0.08] via-transparent to-black/[0.18]">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild tooltip="Smart Revision">
                <Link href={consoleHome(roleSlugs)}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-gold text-sr-on-accent ring-1 ring-white/30">
                    <GraduationCap className="size-4" aria-hidden />
                  </span>
                  <span className="flex min-w-0 flex-col gap-1 leading-none group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-heading text-sm font-semibold">
                      Smart Revision
                    </span>
                    <span className="truncate text-xs font-normal text-sidebar-foreground/80">
                      {primaryRole(roleSlugs)} console
                    </span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <nav aria-label="Console">
            {sections.map((section) => (
              <SidebarGroup key={section.label}>
                <SidebarGroupLabel className="text-sidebar-foreground/80">
                  {section.label}
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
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
                              "relative isolate data-active:bg-transparent",
                              "data-active:text-sr-on-accent",
                              "data-active:hover:bg-transparent data-active:hover:text-sr-on-accent",
                              "data-active:active:text-sr-on-accent",
                              "focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
                            )}
                          >
                            <MotionLink
                              href={item.href}
                              aria-current={active ? "page" : undefined}
                              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                              transition={spring.press}
                            >
                              {active ? (
                                <motion.span
                                  aria-hidden
                                  layoutId={NAV_PILL_LAYOUT_ID}
                                  className="absolute inset-0 -z-10 rounded-md bg-brand-gold shadow-sm shadow-black/20"
                                  transition={spring.selection}
                                />
                              ) : null}
                              <Icon aria-hidden />
                              <span>{item.label}</span>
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

/**
 * The student's current plan, pinned to the rail so the page that changes it is
 * always one click away. Rendered only for students — admins and tutors have no
 * subscription, and the query would 403 for them.
 */
function StudentPlanCard() {
  const { data, isPending, isError } = useMySubscription();
  const subscription = data?.subscription ?? null;

  return (
    <SidebarFooter className="group-data-[collapsible=icon]:hidden">
      <div className="rounded-xl border border-sidebar-border bg-white/10 p-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-gold text-sr-on-accent">
            <Crown className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-wide text-sidebar-foreground/80">
              Your subscription
            </p>
            {isPending ? (
              <span className="mt-1 block h-4 w-24 animate-pulse rounded bg-white/20" />
            ) : (
              <p className="truncate text-sm font-semibold">
                {isError ? "Unavailable" : (subscription?.display_name ?? "No active subjects")}
              </p>
            )}
            {subscription ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <SubscriptionStatusBadge
                  status={subscription.status}
                  className="border-transparent bg-white/20 text-sidebar-foreground"
                />
                {subscription.days_remaining !== null ? (
                  <span className="text-xs text-sidebar-foreground/85">
                    {subscription.days_remaining} days left
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        <Button
          asChild
          size="sm"
          className="mt-3 w-full bg-brand-gold text-sr-on-accent hover:bg-brand-gold/90 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar"
        >
          <Link href="/student/subscription">
            {subscription ? "Manage subscription" : "Choose subjects"}
          </Link>
        </Button>
      </div>
    </SidebarFooter>
  );
}


