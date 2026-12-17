import { GraduationCap, KeyRound, Palette } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { LoadingBlock } from "@/components/console/query-state";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { primaryRole } from "@/lib/auth/roles";
import { getConsoleUser } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";

import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";
import { TutorProfileForm } from "./tutor-profile-form";

export const metadata: Metadata = {
  title: "Settings · Smart Revision",
  description: "Manage your profile, password and appearance.",
};

export default function SettingsPage() {
  return (
    <Suspense fallback={<LoadingBlock rows={5} label="Loading your settings" />}>
      <SettingsContent />
    </Suspense>
  );
}

/** Reads the session cookie, so it must render inside the Suspense boundary. */
async function SettingsContent() {
  const user = await getConsoleUser();
  // `(app)/layout.tsx` owns the signed-out redirect and the outage panel.
  if (!user) return null;

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground">Settings</p>
        <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
          Your account
        </h1>
        <p className="text-sm text-muted-foreground">
          Update your profile, security and appearance preferences.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            This is how your name appears across Smart Revision.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-12">
              <AvatarFallback>{user.initials || "SR"}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <p className="truncate text-sm font-medium">{user.email}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{primaryRole(user.role_slugs)}</Badge>
              </div>
            </div>
          </div>

          <Separator />
          <ProfileForm user={user} />
        </CardContent>
      </Card>

      {user.role_slugs.includes("tutor") ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="size-4" aria-hidden />
              Tutor profile
            </CardTitle>
            <CardDescription>
              {user.tutor_profile?.status === "approved"
                ? "Your tutor account is approved."
                : "Keep these details current while your application is reviewed."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TutorProfileForm profile={user.tutor_profile ?? null} />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="size-4" aria-hidden />
            Password
          </CardTitle>
          <CardDescription>
            Use a unique password of at least 10 characters. Last sign-in{" "}
            {formatDateTime(user.last_login)}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="size-4" aria-hidden />
            Appearance
          </CardTitle>
          <CardDescription>
            Follow your system preference or choose a theme for this device.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Light, dark, or matched to your operating system.
          </p>
          <ThemeToggle />
        </CardContent>
      </Card>
    </div>
  );
}
