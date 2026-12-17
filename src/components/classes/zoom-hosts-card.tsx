"use client";

import {
  CheckCircle2,
  Loader2,
  PlugZap,
  Trash2,
  TriangleAlert,
  Unplug,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/console/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { describeError } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";
import {
  useAssignZoomHost,
  useConnectZoomHost,
  useDeleteZoomHost,
  useDisconnectZoomHost,
  useZoomStatus,
} from "@/lib/query/classes";
import { useTutorDirectory } from "@/lib/query/reports";

/** Radix Select reserves the empty string, so the pool gets its own sentinel. */
const POOL_VALUE = "__pool__";

export type ZoomConnectOutcome = {
  outcome: "connected" | "failed";
  email: string;
  reason: string;
} | null;

/**
 * Admin card for the licensed Zoom host pool.
 *
 * Meetings are created on a licensed host's account, so each host must consent
 * once through Zoom OAuth. The tokens are stored encrypted server-side; this
 * card only ever shows the state of each grant. `outcome` comes from the OAuth
 * callback redirect (`/admin/classes?zoom=connected|failed`).
 */
export function ZoomHostsCard({ outcome }: { outcome?: ZoomConnectOutcome }) {
  const status = useZoomStatus();
  const connect = useConnectZoomHost();
  const disconnect = useDisconnectZoomHost();
  const remove = useDeleteZoomHost();
  const assign = useAssignZoomHost();
  const tutors = useTutorDirectory();
  const [label, setLabel] = React.useState("");
  const [tutorId, setTutorId] = React.useState<string | null>(null);
  const announced = React.useRef(false);

  React.useEffect(() => {
    if (!outcome || announced.current) return;
    announced.current = true;
    if (outcome.outcome === "connected") {
      toast.success(
        outcome.email ? `Zoom host connected as ${outcome.email}.` : "Zoom host connected.",
      );
    } else {
      toast.error(outcome.reason || "The Zoom host could not be connected. Please try again.");
    }
  }, [outcome]);

  const configured = status.data?.configured ?? false;
  const hosts = status.data?.hosts ?? [];
  const approvedTutors = (tutors.data ?? []).filter(
    (tutor) => tutor.approval_status === "approved",
  );

  function displayName(host: { label: string; zoom_email: string; zoom_user_id: string }) {
    return host.label || host.zoom_email || host.zoom_user_id;
  }

  /** Access tokens last about an hour; `token_expired` is computed server-side. */
  function tokenLabel(host: { token_expires_at: string | null; token_expired: boolean }) {
    if (!host.token_expires_at) return "No live token";
    const when = formatDateTime(host.token_expires_at);
    return host.token_expired ? `Token expired ${when}` : `Token valid until ${when}`;
  }

  function assignTutor(accountId: string, tutorId: string | null, hostName: string) {
    assign.mutate(
      { accountId, tutorId },
      {
        onSuccess: () =>
          toast.success(
            tutorId
              ? `${hostName} is now dedicated to that tutor.`
              : `${hostName} returned to the shared pool.`,
          ),
        onError: (error) =>
          toast.error(describeError(error, "The host could not be reassigned.")),
      },
    );
  }

  function startConnect() {
    connect.mutate(
      { label: label.trim(), tutorId },
      {
        onSuccess: (data) => window.location.assign(data.authorization_url),
        onError: (error) =>
          toast.error(describeError(error, "Zoom could not start the connection.")),
      },
    );
  }

  function revoke(account: string) {
    disconnect.mutate(account, {
      onSuccess: () => toast.success("Zoom host disconnected."),
      onError: (error) =>
        toast.error(describeError(error, "The Zoom host could not be disconnected.")),
    });
  }

  function removeHost(account: string) {
    remove.mutate(account, {
      onSuccess: () => toast.success("Zoom host removed."),
      onError: (error) =>
        toast.error(describeError(error, "The Zoom host could not be removed.")),
    });
  }

  return (
    <Card>
      <CardHeader className="gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-base">Zoom hosts</CardTitle>
          <Badge variant={status.data?.usable_hosts ? "secondary" : "outline"}>
            {status.data?.usable_hosts ?? 0} connected
          </Badge>
        </div>
        <CardDescription>
          Meetings are booked on a licensed Zoom host account, so every host consents once
          here. Each host is dedicated to one tutor; hosts left on the shared pool can serve
          any tutor whose own host is unavailable.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 text-sm">
        {status.isPending ? (
          <p className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Reading the Zoom configuration…
          </p>
        ) : null}

        {status.isError ? (
          <p className="flex items-start gap-2 text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            We could not read the Zoom integration state.
          </p>
        ) : null}

        {!status.isPending && !status.isError && !configured ? (
          <p className="flex items-start gap-2 text-muted-foreground">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-brand-gold" aria-hidden />
            Zoom is not configured on this server yet. Set the Meeting SDK and OAuth
            credentials, then restart the API.
          </p>
        ) : null}

        {configured ? (
          <dl className="grid gap-2 text-xs sm:grid-cols-2">
            <div>
              <dt className="uppercase tracking-wide text-muted-foreground">OAuth redirect</dt>
              <dd className="break-all font-medium">{status.data?.redirect_uri || "—"}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-wide text-muted-foreground">Webhook</dt>
              <dd className="break-all font-medium">{status.data?.webhook_url || "—"}</dd>
            </div>
          </dl>
        ) : null}

        {hosts.length > 0 ? (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {hosts.map((host) => (
              <li
                key={host.id}
                className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate font-medium">
                    {host.is_usable ? (
                      <CheckCircle2 className="size-3.5 shrink-0 text-primary" aria-hidden />
                    ) : (
                      <TriangleAlert className="size-3.5 shrink-0 text-destructive" aria-hidden />
                    )}
                    {displayName(host)}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {host.zoom_email || "No email on file"} · {host.status_label}
                    {host.connected_at ? ` · ${formatDateTime(host.connected_at)}` : ""}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {host.tutor
                      ? `Dedicated to ${host.tutor.full_name || host.tutor.email}`
                      : "Shared pool — available to any tutor"}
                  </p>
                  {host.busy_with ? (
                    <p className="truncate text-xs font-medium text-primary">
                      In a class now — {host.busy_with}
                    </p>
                  ) : null}
                  <p className="truncate text-xs text-muted-foreground">
                    {tokenLabel(host)}
                    {host.scopes.length > 0
                      ? ` · ${host.scopes.length} ${host.scopes.length === 1 ? "scope" : "scopes"} granted`
                      : ""}
                  </p>
                  {host.last_error ? (
                    <p className="mt-1 text-xs text-destructive">{host.last_error}</p>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                  <Select
                    value={host.tutor?.id ?? POOL_VALUE}
                    onValueChange={(value) =>
                      assignTutor(host.id, value === POOL_VALUE ? null : value, displayName(host))
                    }
                    disabled={assign.isPending}
                  >
                    <SelectTrigger
                      className="w-full sm:w-60"
                      aria-label={`Tutor for ${displayName(host)}`}
                    >
                      <SelectValue placeholder="Shared pool" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={POOL_VALUE}>Shared pool (any tutor)</SelectItem>
                      {approvedTutors.map((tutor) => (
                        <SelectItem
                          key={tutor.id}
                          value={tutor.id}
                          disabled={hosts.some(
                            (other) => other.id !== host.id && other.tutor?.id === tutor.id,
                          )}
                        >
                          {tutor.full_name || tutor.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <ConfirmDialog
                    trigger={
                      <Button size="sm" variant="outline" disabled={disconnect.isPending}>
                        <Unplug className="size-4" aria-hidden />
                        Disconnect
                      </Button>
                    }
                    title="Disconnect this Zoom host?"
                    description="Meetings already created keep running, but new classes can no longer be booked on this host until it is connected again."
                    confirmLabel="Disconnect"
                    destructive
                    pending={disconnect.isPending}
                    onConfirm={() => revoke(host.id)}
                  />
                  <ConfirmDialog
                    trigger={
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        disabled={remove.isPending}
                      >
                        <Trash2 className="size-4" aria-hidden />
                        Remove
                      </Button>
                    }
                    title="Remove this Zoom host?"
                    description={
                      "The licence is deleted and its tutor is free to take another host. " +
                      "Classes it already hosted keep their record. Hosts with upcoming " +
                      "classes must be moved first."
                    }
                    confirmLabel="Remove host"
                    destructive
                    pending={remove.isPending}
                    onConfirm={() => removeHost(host.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : null}

        {configured ? (
          <div className="space-y-3 rounded-lg border border-border p-3">
            <p className="font-medium">Connect a host</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="zoom-host-label">Host label</Label>
                <Input
                  id="zoom-host-label"
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder="e.g. Maths host 1"
                  maxLength={80}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zoom-host-tutor">Dedicated tutor</Label>
                <Select
                  value={tutorId ?? POOL_VALUE}
                  onValueChange={(value) => setTutorId(value === POOL_VALUE ? null : value)}
                >
                  <SelectTrigger id="zoom-host-tutor" className="w-full">
                    <SelectValue placeholder="Shared pool" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={POOL_VALUE}>Shared pool (any tutor)</SelectItem>
                    {approvedTutors.map((tutor) => (
                      <SelectItem
                        key={tutor.id}
                        value={tutor.id}
                        disabled={hosts.some((host) => host.tutor?.id === tutor.id)}
                      >
                        {tutor.full_name || tutor.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button size="sm" onClick={startConnect} disabled={connect.isPending}>
                {connect.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                    Opening Zoom…
                  </>
                ) : (
                  <>
                    <PlugZap className="size-4" aria-hidden />
                    Connect a host
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground">
                Sign in to Zoom as the licensed host; the account is linked by its Zoom user id,
                so re-connecting the same host updates the grant instead of duplicating it. The
                tutor is bound as soon as Zoom redirects back.
              </p>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
