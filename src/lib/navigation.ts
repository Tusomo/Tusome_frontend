/** Sidebar navigation model shared by every console shell. */
import {
  Activity,
  BookMarked,
  BookOpen,
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FileUp,
  FolderOpen,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LibraryBig,
  MessageSquare,
  PenLine,
  PenTool,
  ReceiptText,
  Settings,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
  Video,
  Wallet,
  Wrench,
} from "lucide-react";

import { resolveConsole } from "@/lib/auth/roles";

export type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  /** Only highlight on an exact path match (used for dashboard roots). */
  exact?: boolean;
  /** Sub-paths handled by another item, so they must not activate this one. */
  exclude?: string[];
};

/** A labelled group of nav items rendered as one titled subsection. */
export type NavSection = {
  label: string;
  items: NavItem[];
};

const SETTINGS_ITEM: NavItem = { href: "/settings", label: "Settings", icon: Settings };

/**
 * Admin navigation grouped into operational areas so related pages sit
 * together instead of in one long flat list. Order within a group follows the
 * daily working rhythm: orient, manage content, then handle money.
 */
export function adminNavSections(): NavSection[] {
  return [
    {
      label: "System",
      items: [
        { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
        { href: "/admin/users", label: "Users", icon: Users },
        { href: "/admin/activity", label: "Activity", icon: Activity },
        SETTINGS_ITEM,
      ],
    },
    {
      label: "Academic",
      items: [
        { href: "/admin/resources", label: "Moderation", icon: ShieldCheck },
        { href: "/admin/classes", label: "Classes", icon: CalendarDays },
        { href: "/admin/comments", label: "Comments", icon: MessageSquare },
        { href: "/admin/assessments", label: "Assessments", icon: ClipboardList },
        { href: "/admin/marking", label: "Marking", icon: PenLine },
        { href: "/admin/subjects", label: "Subjects", icon: BookOpen },
        { href: "/admin/levels", label: "Levels", icon: Layers },
        { href: "/admin/tutors", label: "Tutors", icon: GraduationCap },
        { href: "/admin/timetables", label: "Timetables", icon: CalendarRange },
      ],
    },
    {
      label: "Finance",
      items: [
        { href: "/admin/billing", label: "Billing", icon: CreditCard },
        { href: "/admin/subscriptions", label: "Subscriptions", icon: ReceiptText },
        { href: "/admin/invoices", label: "Invoices", icon: FileText },
        { href: "/admin/payments", label: "Payments", icon: Wallet },
        { href: "/admin/reports", label: "Reports", icon: FileSpreadsheet },
      ],
    },
  ];
}

/** Navigation for the console a user belongs to; role order mirrors the API. */
export function navItemsFor(roleSlugs: string[]): NavItem[] {
  const console = resolveConsole(roleSlugs);

  if (console === "admin") {
    return adminNavSections().flatMap((section) => section.items);
  }

  if (console === "tutor") {
    return [
      { href: "/tutor", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/tutor/classes", label: "My classes", icon: Video },
      { href: "/tutor/timetable", label: "My timetable", icon: CalendarDays },
      { href: "/tutor/topics", label: "Topics", icon: Layers },
      { href: "/tutor/assessments", label: "Assessments", icon: ClipboardList },
      { href: "/tutor/marking", label: "Marking", icon: PenLine },
      { href: "/tutor/questions", label: "Question bank", icon: BookMarked },
      { href: "/tutor/past-papers", label: "Past papers", icon: BookOpen },
      {
        href: "/tutor/resources",
        label: "My resources",
        icon: LibraryBig,
        exclude: ["/tutor/resources/new"],
      },
      { href: "/tutor/library", label: "My library", icon: FolderOpen },
      { href: "/tutor/whiteboards", label: "Whiteboards", icon: PenTool },
      { href: "/tutor/resources/new", label: "Upload", icon: FileUp },
      { href: "/tutor/tools", label: "Tools", icon: Wrench },
      SETTINGS_ITEM,
    ];
  }

  return [
    { href: "/student", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/student/classes", label: "Live classes", icon: Video },
    { href: "/student/timetable", label: "My timetable", icon: CalendarDays },
    { href: "/student/comments", label: "My comments", icon: MessageSquare },
    { href: "/student/assessments", label: "Assessments", icon: ClipboardCheck },
    { href: "/student/results", label: "Results", icon: Trophy },
    { href: "/student/past-papers", label: "Past papers", icon: BookOpen },
    { href: "/student/subscription", label: "Subscription", icon: CreditCard },
    { href: "/student/invoices", label: "Invoices", icon: FileText },
    { href: "/student/resources", label: "Browse", icon: LibraryBig },
    { href: "/student/profile", label: "My studies", icon: UserCog },
    { href: "/student/tools", label: "Tools", icon: Wrench },
    SETTINGS_ITEM,
  ];
}

function isExcluded(pathname: string, item: NavItem): boolean {
  return (item.exclude ?? []).some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

/** True when a nav item should render as the current page. */
export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (isExcluded(pathname, item)) return false;
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
