/**
 * In-process demo backend for `NEXT_PUBLIC_DEMO_MODE=1`.
 *
 * `backendRequest` / `backendForward` route every call here instead of hitting
 * Django, so the whole console — server components, the BFF proxy and the auth
 * routes — renders against the seeded fixtures in `demo_data.ts`. Reads are
 * shaped exactly like the serializer payloads (pagination, stripped demo-only
 * fields) and writes mutate the in-memory store so a session feels alive.
 */
import type { ApiEnvelope, Paginated } from "@/lib/api/types";
import {
  DEMO_PASSWORD,
  demoAccessToken,
  demoId,
  demoRefreshToken,
  demoUserIdFromRefresh,
  demoUserIdFromToken,
  findDemoAccount,
} from "./config";
import { buildDemoSeed, type DemoRecord, type DemoSeed } from "./demo_data";

export type DemoMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export type DemoResult<T = unknown> = {
  ok: boolean;
  status: number;
  body: ApiEnvelope<T> | null;
};

export type DemoRequestOptions = {
  method?: DemoMethod;
  body?: unknown;
  accessToken?: string;
};

/* -------------------------------------------------------------- envelopes */

const ok = <T>(data: T, status = 200, message = "OK"): DemoResult<T> => ({
  ok: true,
  status,
  body: { success: true, message, data },
});

const fail = (
  message: string,
  status = 400,
  errors: Record<string, string[] | string> = {},
): DemoResult => ({
  ok: false,
  status,
  body: { success: false, message, errors },
});

const notFound = (what = "That record"): DemoResult =>
  fail(`${what} could not be found.`, 404);

/* ------------------------------------------------------------ demo store */

let store: DemoSeed | null = null;
let sequence = 90_000;

export function getDemoStore(): DemoSeed {
  if (!store) store = buildDemoSeed();
  return store;
}

/** Drops every mutation made during the session. */
export function resetDemoStore(): void {
  store = null;
  sequence = 90_000;
}

function freshId(): string {
  sequence += 1;
  return demoId(sequence);
}

function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

/* ------------------------------------------------------------- utilities */

function splitPath(path: string): { pathname: string; query: URLSearchParams } {
  const [rawPath = "", rawQuery = ""] = path.split("?");
  const trimmed = `/${rawPath.replace(/^\/+/, "")}`.replace(/\/+$/, "");
  return { pathname: `${trimmed}/`, query: new URLSearchParams(rawQuery) };
}

function paginate(
  items: DemoRecord[],
  query: URLSearchParams,
  defaultPageSize = 10,
): Paginated<DemoRecord> {
  const page = Math.max(1, Number(query.get("page") ?? 1) || 1);
  const requested = Number(query.get("page_size") ?? defaultPageSize) || defaultPageSize;
  const pageSize = Math.max(1, Math.min(200, requested));
  const count = items.length;
  const numPages = Math.max(1, Math.ceil(count / pageSize));
  const start = (page - 1) * pageSize;
  return {
    count,
    num_pages: numPages,
    page,
    page_size: pageSize,
    next: page < numPages ? String(page + 1) : null,
    previous: page > 1 ? String(page - 1) : null,
    results: items.slice(start, start + pageSize),
  };
}

/** Flattens every primitive in a row to lowercase text for `search=`. */
function rowText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.toLowerCase();
  if (typeof value === "number" || typeof value === "boolean") return String(value).toLowerCase();
  if (Array.isArray(value)) return value.map(rowText).join(" ");
  if (typeof value === "object") return Object.values(value as DemoRecord).map(rowText).join(" ");
  return "";
}

function matchValue(field: unknown, needle: string): boolean {
  if (field && typeof field === "object") {
    const record = field as DemoRecord;
    for (const alias of ["id", "slug", "name", "code", "value"]) {
      const candidate = record[alias];
      if (candidate !== undefined && String(candidate).toLowerCase() === needle) return true;
    }
    return rowText(record).split(/\s+/).includes(needle);
  }
  const text = String(field).toLowerCase();
  return text === needle || text.split(",").includes(needle);
}

const RESERVED_QUERY_KEYS = new Set([
  "page",
  "page_size",
  "ordering",
  "sort",
  "search",
  "q",
  "format",
]);

/**
 * Filters rows by `search=` plus every other query parameter.
 *
 * A filter only applies when the row actually has that field: the UI sends
 * parameters the demo fixtures do not model (e.g. `level` on a flat list) and
 * those must widen nothing rather than hide every row.
 */
function filterRows(
  source: DemoRecord[],
  query: URLSearchParams,
  options: { search?: boolean } = {},
): DemoRecord[] {
  let rows = source;

  if (options.search !== false) {
    const needle = (query.get("search") ?? query.get("q") ?? "").trim().toLowerCase();
    if (needle) rows = rows.filter((row) => rowText(row).includes(needle));
  }

  for (const [key, raw] of query.entries()) {
    if (!raw || RESERVED_QUERY_KEYS.has(key)) continue;
    const needle = raw.trim().toLowerCase();
    if (!needle) continue;
    rows = rows.filter((row) => {
      if (!(key in row)) return true;
      const field = row[key];
      if (field === null || field === undefined) return false;
      if (Array.isArray(field)) return field.some((item) => matchValue(item, needle));
      return matchValue(field, needle);
    });
  }

  return rows;
}

function sortRows(source: DemoRecord[], query: URLSearchParams): DemoRecord[] {
  const raw = query.get("ordering") ?? query.get("sort");
  if (!raw) return source;
  const descending = raw.startsWith("-");
  const field = descending ? raw.slice(1) : raw;
  if (!field) return source;
  const sorted = [...source].sort((a, b) => {
    const left = rowText(a[field]);
    const right = rowText(b[field]);
    return left.localeCompare(right);
  });
  return descending ? sorted.reverse() : sorted;
}

/* --------------------------------------------------------- route registry */

type Ctx = {
  method: DemoMethod;
  params: Record<string, string>;
  query: URLSearchParams;
  body: DemoRecord;
  userId: string;
  store: DemoSeed;
};

type Handler = (ctx: Ctx) => DemoResult;

type Route = {
  matcher: RegExp;
  keys: string[];
  handlers: Partial<Record<DemoMethod, Handler>>;
};

const routes: Route[] = [];

function compile(pattern: string): { matcher: RegExp; keys: string[] } {
  const keys: string[] = [];
  const source = pattern
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean)
    .map((segment) => {
      if (segment.startsWith(":")) {
        keys.push(segment.slice(1));
        return "([^/]+)";
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return { matcher: new RegExp(`^/${source}/?$`), keys };
}

/** Registers handlers for one path pattern. First registration wins. */
function route(pattern: string, handlers: Partial<Record<DemoMethod, Handler>>): void {
  routes.push({ ...compile(pattern), handlers });
}

/* -------------------------------------------------------- row accessors */

function rows(ctx: Ctx, collection: string): DemoRecord[] {
  const existing = ctx.store.collections[collection];
  if (existing) return existing;
  const created: DemoRecord[] = [];
  ctx.store.collections[collection] = created;
  return created;
}

function findRow(ctx: Ctx, collection: string, id: string): DemoRecord | undefined {
  return rows(ctx, collection).find((row) => row.id === id);
}

function shape(
  row: DemoRecord,
  options: { strip?: string[]; map?: (row: DemoRecord) => DemoRecord },
): DemoRecord {
  let shaped: DemoRecord = { ...row };
  for (const key of options.strip ?? []) delete shaped[key];
  if (options.map) shaped = options.map(shaped);
  return clone(shaped);
}

type ListOptions = {
  /** Wraps the rows in `Paginated<T>` (default true). */
  paginated?: boolean;
  /** Disables the free-text `search=` filter. */
  search?: boolean;
  filter?: (row: DemoRecord, ctx: Ctx) => boolean;
  strip?: string[];
  map?: (row: DemoRecord) => DemoRecord;
  pageSize?: number;
};

function list(ctx: Ctx, collection: string, options: ListOptions = {}): DemoResult {
  let source = rows(ctx, collection);
  if (options.filter) source = source.filter((row) => options.filter!(row, ctx));
  const filtered = sortRows(filterRows(source, ctx.query, { search: options.search }), ctx.query);
  const shaped = filtered.map((row) => shape(row, options));
  if (options.paginated === false) return ok(shaped);
  return ok(paginate(shaped, ctx.query, options.pageSize));
}

type DetailOptions = { strip?: string[]; map?: (row: DemoRecord) => DemoRecord };

function showRow(
  ctx: Ctx,
  collection: string,
  options: DetailOptions = {},
  id = ctx.params.id,
): DemoResult {
  const row = findRow(ctx, collection, id);
  if (!row) return notFound();
  return ok(shape(row, options));
}

/**
 * Creates a row from the request body plus per-collection defaults, then
 * returns it shaped like the detail serializer.
 */
function createRow(
  ctx: Ctx,
  collection: string,
  defaults: (body: DemoRecord, ctx: Ctx) => DemoRecord,
  options: DetailOptions = {},
): DemoResult {
  const now = new Date().toISOString();
  const row: DemoRecord = {
    id: freshId(),
    created_at: now,
    updated_at: now,
    ...defaults(ctx.body, ctx),
  };
  rows(ctx, collection).unshift(row);
  return ok(shape(row, options), 201);
}

function patchRow(
  ctx: Ctx,
  collection: string,
  options: DetailOptions & { after?: (row: DemoRecord, ctx: Ctx) => void } = {},
  id = ctx.params.id,
): DemoResult {
  const row = findRow(ctx, collection, id);
  if (!row) return notFound();
  const updates = Object.fromEntries(
    Object.entries(ctx.body).filter(([, value]) => value !== undefined),
  );
  Object.assign(row, updates, { updated_at: new Date().toISOString() });
  options.after?.(row, ctx);
  return ok(shape(row, options));
}

function removeRow(ctx: Ctx, collection: string, id = ctx.params.id): DemoResult {
  const table = rows(ctx, collection);
  const index = table.findIndex((row) => row.id === id);
  if (index === -1) return notFound();
  table.splice(index, 1);
  return ok(null, 200, "Deleted.");
}

/** The signed-in user's row (`users` holds `UserDetail` rows). */
function currentUser(ctx: Ctx): DemoRecord {
  return findRow(ctx, "users", ctx.userId) ?? rows(ctx, "users")[0] ?? { id: ctx.userId };
}

function roleSlugs(ctx: Ctx): string[] {
  const user = currentUser(ctx);
  const slugs = user.role_slugs;
  if (Array.isArray(slugs) && slugs.length > 0) return slugs.map(String);
  const primary = user.primary_role;
  return typeof primary === "string" ? [primary] : ["student"];
}

/** Finds a tutor id for create payloads that only carry `tutor_name`. */
function firstTutorId(ctx: Ctx): string | null {
  const tutor = rows(ctx, "users").find((user) => roleSlugsOf(user).includes("tutor"));
  return tutor ? String(tutor.id) : null;
}

function roleSlugsOf(user: DemoRecord): string[] {
  const slugs = user.role_slugs;
  if (Array.isArray(slugs) && slugs.length > 0) return slugs.map(String);
  return typeof user.primary_role === "string" ? [user.primary_role] : [];
}

/* -------------------------------------------------------------- dispatch */

/** Routes reachable without a session; everything else answers 401. */
const PUBLIC_PATHS = new Set(["/auth/login/", "/auth/refresh/", "/auth/register/"]);

function dispatch(
  method: DemoMethod,
  rawPath: string,
  options: { body?: unknown; accessToken?: string } = {},
): DemoResult {
  const { pathname, query } = splitPath(rawPath);
  const demoStore = getDemoStore();
  const tokenUser = demoUserIdFromToken(options.accessToken);

  if (!tokenUser && !PUBLIC_PATHS.has(pathname)) {
    return fail("Authentication credentials were not provided.", 401);
  }

  const body =
    options.body && typeof options.body === "object" && !Array.isArray(options.body)
      ? (options.body as DemoRecord)
      : {};

  let matchedPath = false;

  for (const entry of routes) {
    const match = entry.matcher.exec(pathname);
    if (!match) continue;
    matchedPath = true;

    const handler = entry.handlers[method];
    if (!handler) continue;

    const params: Record<string, string> = {};
    entry.keys.forEach((key, index) => {
      params[key] = decodeURIComponent(match[index + 1] ?? "");
    });

    const ctx: Ctx = {
      method,
      params,
      query,
      body,
      userId: tokenUser ?? demoStore.defaultUserId,
      store: demoStore,
    };

    try {
      return handler(ctx);
    } catch (error) {
      return fail(error instanceof Error ? error.message : "The demo request failed.", 500);
    }
  }

  return matchedPath
    ? fail(`Method "${method}" is not allowed on this endpoint.`, 405)
    : notFound("That endpoint");
}

/** Server-side entry point used by `backendRequest`. */
export function demoRequest<T>(
  path: string,
  { method = "GET", body, accessToken }: DemoRequestOptions = {},
): DemoResult<T> {
  return dispatch(method, path, { body, accessToken }) as DemoResult<T>;
}

/**
 * Reads the text fields of a multipart/form-data body the BFF buffered.
 *
 * File parts keep their filename (matching how `demoForward` treats a browser
 * `FormData`), so handlers that only look at names and titles still work even
 * though the demo never stores the bytes.
 */
function parseMultipartForm(raw: string, contentType: string): DemoRecord {
  const boundaryMatch = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  const boundary = (boundaryMatch?.[1] ?? boundaryMatch?.[2] ?? "").trim();
  if (!boundary) return {};

  const result: DemoRecord = {};
  // `contentType` is lowercased upstream while the body keeps the boundary's
  // original casing, so the split has to be case-insensitive.
  const delimiter = new RegExp(`--${boundary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
  for (const part of raw.split(delimiter)) {
    const nameMatch = /name="([^"]+)"/i.exec(part);
    if (!nameMatch) continue;
    const name = nameMatch[1];
    const filenameMatch = /filename="([^"]*)"/i.exec(part);
    if (filenameMatch) {
      result[name] = filenameMatch[1] || "upload";
      continue;
    }
    const valueStart = part.indexOf("\r\n\r\n");
    if (valueStart === -1) continue;
    result[name] = part.slice(valueStart + 4).replace(/\r\n$/, "");
  }
  return result;
}

/** BFF proxy entry point: decodes the already-serialised body before dispatch. */
export function demoForward<T>(
  path: string,
  options: {
    method?: DemoMethod;
    body?: BodyInit | null;
    contentType?: string | null;
    accessToken?: string;
  } = {},
): DemoResult<T> {
  const { method = "GET", body, contentType, accessToken } = options;
  const type = (contentType ?? "").toLowerCase();
  let parsed: unknown;

  if (typeof body === "string" && body.length > 0) {
    const head = body.trimStart();
    if (type.includes("json") || head.startsWith("{") || head.startsWith("[")) {
      try {
        parsed = JSON.parse(body);
      } catch {
        parsed = {};
      }
    } else if (type.includes("x-www-form-urlencoded")) {
      parsed = Object.fromEntries(new URLSearchParams(body));
    } else if (type.includes("multipart/form-data")) {
      parsed = parseMultipartForm(body, type);
    }
  } else if (body && typeof body === "object" && "entries" in body) {
    const form = body as FormData;
    parsed = Object.fromEntries(
      Array.from(form.entries(), ([key, value]) => [
        key,
        typeof value === "string" ? value : value.name,
      ]),
    );
  }

  return dispatch(method, path, { body: parsed, accessToken }) as DemoResult<T>;
}

/* ------------------------------------------------------------ auth & me */

function session(ctx: Ctx, userId: string): DemoResult {
  const user = findRow(ctx, "users", userId);
  return ok({
    access: demoAccessToken(userId),
    refresh: demoRefreshToken(userId),
    user: clone(user ?? { id: userId }),
  });
}

route("/auth/login/", {
  POST: (ctx) => {
    // The form posts `identifier`; API clients may send `email` or `username`.
    const email = String(
      ctx.body.identifier ?? ctx.body.email ?? ctx.body.username ?? "",
    )
      .trim()
      .toLowerCase();
    const password = String(ctx.body.password ?? "");
    const account = findDemoAccount(email);
    if (!account || password !== DEMO_PASSWORD) {
      return fail("No active account found with the given credentials.", 400);
    }
    return session(ctx, account.id);
  },
});

route("/auth/refresh/", {
  POST: (ctx) => {
    const userId = demoUserIdFromRefresh(String(ctx.body.refresh ?? ""));
    if (!userId) return fail("Token is invalid or expired.", 401);
    return ok({ access: demoAccessToken(userId), refresh: demoRefreshToken(userId) });
  },
});

route("/auth/logout/", { POST: () => ok(null, 200, "Signed out successfully.") });

route("/auth/register/", {
  POST: () =>
    fail(
      "Registration is disabled in demo mode. Sign in with the student, tutor or admin demo account instead.",
      403,
    ),
});

route("/auth/password/change/", {
  POST: (ctx) =>
    String(ctx.body.current_password ?? "") === DEMO_PASSWORD
      ? ok(null, 200, "Password updated.")
      : fail("Your current password is incorrect.", 400, {
          current_password: ["Your current password is incorrect."],
        }),
});

const PROFILE_FIELDS = ["first_name", "last_name", "email", "phone", "username"] as const;

function applyProfileEdits(user: DemoRecord, body: DemoRecord): void {
  for (const key of PROFILE_FIELDS) {
    if (body[key] !== undefined) user[key] = body[key];
  }
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  if (fullName) user.full_name = fullName;
}

route("/me/", {
  GET: (ctx) => ok(clone(currentUser(ctx))),
  PATCH: (ctx) => {
    const user = currentUser(ctx);
    applyProfileEdits(user, ctx.body);
    return ok(clone(user));
  },
});

function levelLabel(ctx: Ctx, slug: string): string {
  const level = rows(ctx, "levels").find((item) => item.slug === slug);
  return level ? String(level.name) : slug;
}

function subjectsFor(ctx: Ctx, ids: unknown): DemoRecord[] {
  if (!Array.isArray(ids)) return [];
  return rows(ctx, "subjectOptions")
    .filter((subject) => ids.map(String).includes(String(subject.id)))
    .map((subject) => ({
      id: subject.id,
      name: subject.name,
      code: subject.code ?? "",
    }));
}

function applyStudentProfile(ctx: Ctx, body: DemoRecord, onboard: boolean): DemoResult {
  const profile = ctx.store.singles.studentProfile;
  if (typeof body.academic_level === "string" && body.academic_level) {
    profile.academic_level = body.academic_level;
    profile.academic_level_label = levelLabel(ctx, body.academic_level);
  }
  if (Array.isArray(body.subject_ids)) {
    profile.subjects = subjectsFor(ctx, body.subject_ids);
  }
  if (body.plan_id !== undefined) {
    const plan = rows(ctx, "plans").find((item) => item.id === body.plan_id);
    profile.preferred_plan = plan
      ? { id: plan.id, name: plan.name, slug: plan.slug }
      : null;
  }
  if (onboard) {
    profile.is_onboarded = true;
    profile.onboarded_at = new Date().toISOString();
  }
  const user = currentUser(ctx);
  if (user.id === ctx.userId) user.student_profile = clone(profile);
  return ok(clone(profile));
}

route("/me/student-profile/", {
  GET: (ctx) => ok(clone(ctx.store.singles.studentProfile)),
  PATCH: (ctx) => applyStudentProfile(ctx, ctx.body, false),
});

route("/me/onboarding/", {
  POST: (ctx) => applyStudentProfile(ctx, ctx.body, true),
});

route("/me/tutor-profile/", {
  GET: (ctx) => ok(clone(ctx.store.singles.tutorProfile)),
  PATCH: (ctx) => {
    Object.assign(ctx.store.singles.tutorProfile, ctx.body);
    return ok(clone(ctx.store.singles.tutorProfile));
  },
});

/* -------------------------------------------------- users, roles & tutors */

function rolesFromSlugs(ctx: Ctx, slugs: unknown): DemoRecord[] {
  if (!Array.isArray(slugs)) return [];
  return rows(ctx, "roles").filter((role) => slugs.map(String).includes(String(role.slug)));
}

function initialsOf(first: unknown, last: unknown): string {
  return `${String(first ?? "").charAt(0)}${String(last ?? "").charAt(0)}`.toUpperCase();
}

route("/users/", { GET: (ctx) => list(ctx, "adminUsers") });

route("/users/create/", {
  POST: (ctx) => {
    const now = new Date().toISOString();
    const created = createRow(ctx, "users", (input) => {
      const slugs = Array.isArray(input.roles) ? input.roles.map(String) : ["student"];
      const first = String(input.first_name ?? "");
      const last = String(input.last_name ?? "");
      return {
        email: String(input.email ?? ""),
        first_name: first,
        last_name: last,
        full_name: `${first} ${last}`.trim(),
        initials: initialsOf(first, last),
        phone: String(input.phone ?? ""),
        roles: rolesFromSlugs(ctx, slugs),
        role_slugs: slugs,
        primary_role: slugs[0] ?? "student",
        is_active: true,
        is_email_verified: true,
        is_staff: slugs.includes("admin") || slugs.includes("super_admin"),
        date_joined: now,
        last_login: null,
        student_profile: slugs.includes("student")
          ? {
              id: freshId(),
              academic_level: String(input.academic_level ?? "s1"),
              academic_level_label: levelLabel(ctx, String(input.academic_level ?? "s1")),
              subjects: [],
              preferred_plan: null,
              onboarded_at: null,
              is_onboarded: false,
              created_at: now,
            }
          : null,
        tutor_profile: slugs.includes("tutor")
          ? {
              id: freshId(),
              status: "pending",
              status_label: "Pending review",
              qualification: String(input.qualification ?? ""),
              bio: "",
              review_note: "",
              reviewed_by: null,
              reviewed_at: null,
              created_at: now,
            }
          : null,
      };
    });

    if (created.ok && created.body?.success) {
      const row = created.body.data as DemoRecord;
      rows(ctx, "adminUsers").unshift({
        ...row,
        resources: 0,
        published: 0,
        downloads: 0,
        tutor_status: "pending",
      });
    }
    return created;
  },
});

route("/users/:id/", { GET: (ctx) => showRow(ctx, "users") });

route("/users/:id/update/", {
  PATCH: (ctx) =>
    patchRow(ctx, "users", {
      after: (row) => {
        applyProfileEdits(row, ctx.body);
        if (Array.isArray(ctx.body.roles)) {
          row.role_slugs = ctx.body.roles.map(String);
          row.roles = rolesFromSlugs(ctx, ctx.body.roles);
        }
        const mirror = findRow(ctx, "adminUsers", String(row.id));
        if (mirror) {
          mirror.first_name = row.first_name;
          mirror.last_name = row.last_name;
          mirror.full_name = row.full_name;
          mirror.email = row.email;
        }
      },
    }),
  PUT: (ctx) =>
    patchRow(ctx, "users", {
      after: (row) => applyProfileEdits(row, ctx.body),
    }),
});

route("/users/:id/activation/", {
  POST: (ctx) => {
    const active = ctx.body.is_active !== false;
    const result = patchRow(ctx, "users", {
      after: (row) => {
        row.is_active = active;
      },
    });
    const mirror = findRow(ctx, "adminUsers", ctx.params.id);
    if (mirror) mirror.is_active = active;
    return result;
  },
});

route("/users/:id/delete/", {
  DELETE: (ctx) => {
    const result = removeRow(ctx, "users");
    if (result.ok) removeRow(ctx, "adminUsers");
    return result;
  },
});

route("/roles/", { GET: (ctx) => list(ctx, "roles", { paginated: false }) });

route("/tutors/:id/review/", {
  POST: (ctx) => {
    const user = findRow(ctx, "users", ctx.params.id);
    if (!user) return notFound();
    const decision = ctx.body.decision === "rejected" ? "rejected" : "approved";
    const profile = (user.tutor_profile as DemoRecord | null) ?? {};
    profile.status = decision;
    profile.status_label = decision === "approved" ? "Approved" : "Rejected";
    profile.review_note = String(ctx.body.note ?? "");
    profile.reviewed_by = ctx.userId;
    profile.reviewed_at = new Date().toISOString();
    user.tutor_profile = profile;
    const summary = findRow(ctx, "adminUsers", ctx.params.id);
    if (summary) summary.tutor_status = decision;
    return ok(clone(user));
  },
});

/* ------------------------------------------------------------- academics */

function subjectDefaults(input: DemoRecord): DemoRecord {
  const name = String(input.name ?? "Untitled subject");
  return {
    name,
    code: String(input.code ?? ""),
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    description: String(input.description ?? ""),
    is_active: input.is_active !== false,
    levels: [],
    topics_count: 0,
    resources_count: 0,
  };
}

route("/subjects/options/", {
  GET: (ctx) => list(ctx, "subjectOptions", { paginated: false }),
});

route("/subjects/", { GET: (ctx) => list(ctx, "subjects") });

route("/subjects/create/", {
  POST: (ctx) => createRow(ctx, "subjects", (input) => subjectDefaults(input)),
});

route("/subjects/:id/", { GET: (ctx) => showRow(ctx, "subjects") });

route("/subjects/:id/update/", {
  PATCH: (ctx) => patchRow(ctx, "subjects"),
  PUT: (ctx) => patchRow(ctx, "subjects"),
});

route("/subjects/:id/delete/", { DELETE: (ctx) => removeRow(ctx, "subjects") });

route("/levels/", { GET: (ctx) => list(ctx, "levels", { paginated: false }) });

route("/levels/create/", {
  POST: (ctx) =>
    createRow(ctx, "levels", (input) => {
      const name = String(input.name ?? "New level");
      return {
        name,
        slug: String(input.slug ?? name).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: String(input.description ?? ""),
        is_active: input.is_active !== false,
        order: Number(input.order ?? rows(ctx, "levels").length + 1),
        students_count: 0,
      };
    }),
});

route("/levels/:id/update/", {
  PATCH: (ctx) => patchRow(ctx, "levels"),
  PUT: (ctx) => patchRow(ctx, "levels"),
});

route("/levels/:id/delete/", { DELETE: (ctx) => removeRow(ctx, "levels") });

route("/topics/", { GET: (ctx) => list(ctx, "topics") });

route("/topics/create/", {
  POST: (ctx) =>
    createRow(ctx, "topics", (input) => {
      const name = String(input.name ?? "Untitled topic");
      return {
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: String(input.description ?? ""),
        subject: rows(ctx, "subjects").find((item) => item.id === input.subject) ?? null,
        is_active: input.is_active !== false,
        order: Number(input.order ?? 0),
        resources_count: 0,
        questions_count: 0,
      };
    }),
});

route("/topics/:id/update/", {
  PATCH: (ctx) => patchRow(ctx, "topics"),
  PUT: (ctx) => patchRow(ctx, "topics"),
});

route("/topics/:id/delete/", { DELETE: (ctx) => removeRow(ctx, "topics") });

route("/tutor-subjects/", {
  GET: (ctx) => list(ctx, "tutorSubjects", { paginated: false }),
});

route("/tutor-subjects/create/", {
  POST: (ctx) => {
    const body = ctx.body;
    const subject = rows(ctx, "subjects").find((item) => item.id === body.subject);
    const level = rows(ctx, "levels").find((item) => item.id === body.level);
    const tutorId = String(body.tutor ?? ctx.userId);
    const tutor = findRow(ctx, "users", tutorId);
    return createRow(ctx, "tutorSubjects", () => ({
      tutor: tutor
        ? { id: tutor.id, full_name: tutor.full_name }
        : { id: tutorId, full_name: "Tutor" },
      tutor_id: tutorId,
      subject: subject ? { id: subject.id, name: subject.name } : null,
      subject_id: body.subject ?? null,
      level: level ? { id: level.id, name: level.name } : null,
      level_id: body.level ?? null,
      is_active: true,
    }));
  },
});

route("/tutor-subjects/:id/delete/", { DELETE: (ctx) => removeRow(ctx, "tutorSubjects") });

/* ------------------------------------------- resources, library, boards */

function briefOf(row: DemoRecord | undefined, keys: string[]): DemoRecord | null {
  if (!row) return null;
  const brief: DemoRecord = {};
  for (const key of keys) brief[key] = row[key];
  return brief;
}

route("/resources/", { GET: (ctx) => list(ctx, "resources") });

route("/resources/create/", {
  POST: (ctx) =>
    createRow(ctx, "resources", (input, inner) => {
      const user = currentUser(inner);
      const subject = rows(inner, "subjects").find((item) => item.id === input.subject);
      const topic = rows(inner, "topics").find((item) => item.id === input.topic);
      const level = rows(inner, "levels").find((item) => item.id === input.level);
      const submit = input.submit === true;
      const contentType = String(input.content_type ?? "document");
      return {
        title: String(input.title ?? "Untitled resource"),
        description: String(input.description ?? ""),
        owner: { id: user.id, email: user.email, full_name: user.full_name },
        subject: subject
          ? { id: subject.id, name: subject.name, code: subject.code ?? "" }
          : { id: String(input.subject ?? ""), name: "Subject", code: "" },
        topic: topic
          ? { id: topic.id, title: topic.name }
          : { id: String(input.topic ?? ""), title: "Topic" },
        level: level
          ? { id: level.id, name: level.name, slug: level.slug }
          : null,
        content_type: contentType,
        content_type_label: contentType.replace(/_/g, " "),
        status: submit ? "pending" : "draft",
        status_label: submit ? "Pending" : "Draft",
        is_published: false,
        files_count: Array.isArray(input.upload_ids) ? input.upload_ids.length : 0,
        files: [],
        thumbnail_url: null,
        external_url: String(input.external_url ?? ""),
        download_count: 0,
        view_count: 0,
        can_download: false,
        download_block_reason: "",
        published_at: null,
        review_note: "",
        reviewed_by: null,
        reviewed_at: null,
      };
    }),
});

route("/resources/:id/", { GET: (ctx) => showRow(ctx, "resources") });

route("/resources/:id/update/", {
  PATCH: (ctx) => patchRow(ctx, "resources"),
  PUT: (ctx) => patchRow(ctx, "resources"),
});

route("/resources/:id/bookmark/", {
  POST: (ctx) => {
    const row = findRow(ctx, "resources", ctx.params.id);
    if (!row) return notFound();
    row.is_bookmarked = !row.is_bookmarked;
    return ok({ resource_id: row.id, bookmarked: row.is_bookmarked === true });
  },
});

route("/resources/:id/submit/", {
  POST: (ctx) =>
    patchRow(ctx, "resources", {
      after: (row) => {
        row.status = "pending";
        row.status_label = "Pending";
        row.is_published = false;
      },
    }),
});

route("/resources/:id/review/", {
  POST: (ctx) => {
    const action = String(ctx.body.action ?? "publish");
    return patchRow(ctx, "resources", {
      after: (row) => {
        const reviewer = currentUser(ctx);
        row.review_note = String(ctx.body.note ?? "");
        row.reviewed_by = { id: reviewer.id, email: reviewer.email, full_name: reviewer.full_name };
        row.reviewed_at = new Date().toISOString();
        if (action === "publish") {
          row.status = "published";
          row.status_label = "Published";
          row.is_published = true;
          row.published_at = row.published_at ?? new Date().toISOString();
        } else if (action === "reject") {
          row.status = "rejected";
          row.status_label = "Rejected";
          row.is_published = false;
        } else {
          row.status = "draft";
          row.status_label = "Draft";
          row.is_published = false;
        }
      },
    });
  },
});

route("/resources/:id/delete/", { DELETE: (ctx) => removeRow(ctx, "resources") });

/* -------------------------------------------------------- library & boards */

function sizeLabel(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

route("/library/storage/", {
  GET: (ctx) => {
    const items = rows(ctx, "libraryItems");
    const images = items.filter((item) => item.preview_kind === "image").length;
    const bytes = items.reduce((sum, item) => sum + Number(item.size_bytes ?? 0), 0);
    return ok({
      items: items.length,
      archived: items.filter((item) => item.is_archived === true).length,
      documents: items.length - images,
      media: items.filter((item) => item.preview_kind === "media").length,
      images,
      bytes,
      size_label: sizeLabel(bytes),
    });
  },
});

route("/library/", { GET: (ctx) => list(ctx, "libraryItems") });

route("/library/create/", {
  POST: (ctx) =>
    createRow(ctx, "libraryItems", (input) => {
      const name = String(input.original_name ?? input.title ?? "Untitled file");
      const extension = String(input.extension ?? name.split(".").pop() ?? "bin");
      const size = Number(input.size_bytes ?? 1024);
      return {
        title: String(input.title ?? name),
        description: String(input.description ?? ""),
        url: null,
        original_name: name,
        size_bytes: size,
        size_label: sizeLabel(size),
        mime_type: String(input.mime_type ?? "application/octet-stream"),
        extension,
        preview_kind: String(input.preview_kind ?? "text"),
        preview_kind_label: String(input.preview_kind ?? "text").replace(/_/g, " "),
        is_archived: false,
      };
    }),
});

route("/library/:id/", { GET: (ctx) => showRow(ctx, "libraryItems") });

route("/library/:id/update/", {
  PATCH: (ctx) => patchRow(ctx, "libraryItems"),
  PUT: (ctx) => patchRow(ctx, "libraryItems"),
});

route("/library/:id/delete/", { DELETE: (ctx) => removeRow(ctx, "libraryItems") });

function makeAsset(fileType: string, name: string, mimeType = "image/png"): DemoRecord {
  const id = freshId();
  const bytes = 24_576;
  return {
    id,
    file_type: fileType,
    file_type_label: fileType.replace(/_/g, " "),
    url: null,
    path: `demo/whiteboards/${id}/${name}`,
    original_name: name,
    size_bytes: bytes,
    size_label: sizeLabel(bytes),
    mime_type: mimeType,
    created_at: new Date().toISOString(),
  };
}

route("/whiteboards/", { GET: (ctx) => list(ctx, "whiteboards") });

route("/whiteboards/create/", {
  POST: (ctx) =>
    createRow(ctx, "whiteboards", (input, inner) => {
      const user = currentUser(inner);
      return {
        title: String(input.title ?? "Untitled whiteboard"),
        description: String(input.description ?? ""),
        owner: { id: user.id, full_name: user.full_name },
        subject: briefOf(
          rows(inner, "subjects").find((item) => item.id === input.subject),
          ["id", "name"],
        ),
        scene_data: input.scene_data ?? { elements: [], appState: {}, files: {} },
        assets: [],
        thumbnail_url: null,
        is_archived: false,
      };
    }),
});

route("/whiteboards/:id/", { GET: (ctx) => showRow(ctx, "whiteboards") });

route("/whiteboards/:id/update/", {
  PATCH: (ctx) =>
    patchRow(ctx, "whiteboards", {
      after: (row) => {
        if (ctx.body.scene_data !== undefined) row.scene_data = ctx.body.scene_data;
      },
    }),
  PUT: (ctx) =>
    patchRow(ctx, "whiteboards", {
      after: (row) => {
        if (ctx.body.scene_data !== undefined) row.scene_data = ctx.body.scene_data;
      },
    }),
});

route("/whiteboards/:id/delete/", { DELETE: (ctx) => removeRow(ctx, "whiteboards") });

route("/whiteboards/:id/assets/", {
  POST: (ctx) => {
    const row = findRow(ctx, "whiteboards", ctx.params.id);
    if (!row) return notFound();
    const asset = makeAsset("image", String(ctx.body.original_name ?? "image.png"));
    const assets = Array.isArray(row.assets) ? row.assets : [];
    assets.push(asset);
    row.assets = assets;
    return ok(asset, 201);
  },
});

route("/whiteboards/:id/export/", {
  POST: (ctx) => {
    const row = findRow(ctx, "whiteboards", ctx.params.id);
    if (!row) return notFound();
    const format = String(ctx.body.format ?? ctx.query.get("format") ?? "png");
    const fileType = format === "svg" ? "export_svg" : format === "json" ? "export_json" : "export_png";
    const asset = makeAsset(
      fileType,
      `${String(row.title ?? "whiteboard").toLowerCase().replace(/\s+/g, "-")}.${format}`,
      fileType === "export_json" ? "application/json" : "image/png",
    );
    const assets = Array.isArray(row.assets) ? row.assets : [];
    assets.push(asset);
    row.assets = assets;
    return ok(asset, 201);
  },
});

/* ---------------------------------------------- reports, activity, inbox */

route("/reports/me/", {
  GET: (ctx) => {
    const roles = roleSlugs(ctx);
    const singles = ctx.store.singles;
    if (roles.includes("admin") || roles.includes("super_admin")) {
      return ok(clone(singles.dashboardAdmin));
    }
    if (roles.includes("tutor")) return ok(clone(singles.dashboardTutor));
    return ok(clone(singles.dashboardStudent));
  },
});

route("/reports/overview/", {
  GET: (ctx) => ok(clone(ctx.store.singles.overview)),
});

route("/reports/tutors/", {
  GET: (ctx) => list(ctx, "tutorDirectory", { paginated: false }),
});

route("/activity/", { GET: (ctx) => list(ctx, "activity") });

function notificationVisible(row: DemoRecord, ctx: Ctx): boolean {
  const audience = row.audience;
  if (audience === undefined || audience === null || audience === "all") return true;
  return roleSlugs(ctx).includes(String(audience));
}

function notificationShape(row: DemoRecord): DemoRecord {
  return {
    id: row.id,
    category: row.category,
    title: row.title,
    message: row.message,
    action_url: row.action_url,
    is_read: row.is_read === true,
    read_at: row.read_at ?? null,
    created_at: row.created_at,
  };
}

route("/notifications/unread-count/", {
  GET: (ctx) =>
    ok({
      unread: rows(ctx, "notifications").filter(
        (row) => notificationVisible(row, ctx) && row.is_read !== true,
      ).length,
    }),
});

route("/notifications/preferences/", {
  GET: (ctx) => ok(clone(ctx.store.singles.notificationPreferences)),
  PATCH: (ctx) => {
    const preferences = ctx.store.singles.notificationPreferences;
    Object.assign(preferences, ctx.body, { updated_at: new Date().toISOString() });
    return ok(clone(preferences));
  },
});

route("/notifications/read-all/", {
  POST: (ctx) => {
    const unread = rows(ctx, "notifications").filter(
      (row) => notificationVisible(row, ctx) && row.is_read !== true,
    );
    const now = new Date().toISOString();
    for (const row of unread) {
      row.is_read = true;
      row.read_at = now;
    }
    return ok({ updated: unread.length, unread: 0 });
  },
});

route("/notifications/:id/read/", {
  POST: (ctx) => {
    const row = findRow(ctx, "notifications", ctx.params.id);
    if (!row) return notFound();
    row.is_read = true;
    row.read_at = row.read_at ?? new Date().toISOString();
    return ok(notificationShape(row));
  },
});

route("/notifications/", {
  GET: (ctx) =>
    list(ctx, "notifications", {
      filter: (row, inner) => notificationVisible(row, inner),
      map: notificationShape,
    }),
});

/* --------------------------------------------------------------- billing */

const SUBJECT_PRICE = 60_000;

function decimal(value: number): string {
  return value.toFixed(2);
}

function packagePrice(ctx: Ctx, count: number): string | null {
  const catalog = ctx.store.singles.billingCatalog;
  const tiers = Array.isArray(catalog.package_prices) ? catalog.package_prices : [];
  const tier = tiers.find((item) => item.subject_count === count && item.is_active !== false);
  return tier ? String(tier.price_amount) : null;
}

function cartTotal(ctx: Ctx, count: number): number {
  const tier = packagePrice(ctx, count);
  return tier ? Number(tier) : count * SUBJECT_PRICE;
}

route("/plans/", { GET: (ctx) => list(ctx, "plans") });

route("/plans/create/", {
  POST: (ctx) =>
    createRow(ctx, "plans", (input, inner) => {
      const user = currentUser(inner);
      const name = String(input.name ?? "Untitled plan");
      const price = Number(input.price_amount ?? 0);
      const percent = Number(inner.store.singles.billingCatalog.part_payment_percent ?? 50);
      const deposit = Math.round((price * percent) / 100);
      return {
        name,
        code: String(input.code ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-")),
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        description: String(input.description ?? ""),
        billing_period: String(input.billing_period ?? "term"),
        duration_days: Number(input.duration_days ?? inner.store.singles.billingCatalog.duration_days ?? 84),
        price_amount: decimal(price),
        currency: String(input.currency ?? "UGX"),
        subject_limit: input.subject_limit === null ? null : Number(input.subject_limit ?? 1),
        subject_allowance_label:
          input.subject_limit === null || input.subject_limit === undefined
            ? "Every subject"
            : `Up to ${input.subject_limit} subjects`,
        includes_classes: input.includes_classes !== false,
        gateway_available: true,
        deposit_amount: decimal(deposit),
        balance_after_deposit: decimal(Math.max(price - deposit, 0)),
        part_payment_percent: percent,
        balance_grace_days: Number(inner.store.singles.billingCatalog.balance_grace_days ?? 7),
        trial_days: Number(input.trial_days ?? 0),
        is_active: input.is_active !== false,
        is_featured: input.is_featured === true,
        order: Number(input.order ?? rows(inner, "plans").length + 1),
        subscribers_count: 0,
        entitlements: Array.isArray(input.entitlements) ? input.entitlements : [],
        created_by: user.id,
        updated_by: null,
      };
    }),
});

route("/plans/:id/", { GET: (ctx) => showRow(ctx, "plans") });

route("/plans/:id/update/", {
  PATCH: (ctx) =>
    patchRow(ctx, "plans", {
      after: (row, inner) => {
        const price = Number(row.price_amount ?? 0);
        const percent = Number(row.part_payment_percent ?? 50);
        const deposit = Math.round((price * percent) / 100);
        row.deposit_amount = decimal(deposit);
        row.balance_after_deposit = decimal(Math.max(price - deposit, 0));
        row.updated_by = inner.userId;
      },
    }),
  PUT: (ctx) =>
    patchRow(ctx, "plans", {
      after: (row, inner) => {
        row.updated_by = inner.userId;
      },
    }),
});

route("/plans/:id/delete/", { DELETE: (ctx) => removeRow(ctx, "plans") });

route("/billing/catalog/", {
  GET: (ctx) => ok(clone(ctx.store.singles.billingCatalog)),
});

route("/billing/configuration/", {
  GET: (ctx) => ok(clone(ctx.store.singles.billingCatalog)),
  PATCH: (ctx) => {
    const catalog = ctx.store.singles.billingCatalog;
    for (const [key, value] of Object.entries(ctx.body)) {
      if (value !== undefined) catalog[key] = value;
    }
    catalog.updated_at = new Date().toISOString();
    return ok(clone(catalog));
  },
});

route("/billing/quote/", {
  POST: (ctx) => {
    const catalog = ctx.store.singles.billingCatalog;
    const requested = Array.isArray(ctx.body.subjects) ? ctx.body.subjects.map(String) : [];
    const chosen = rows(ctx, "subjectOptions").filter((item) => requested.includes(String(item.id)));
    const count = chosen.length;
    const total = cartTotal(ctx, count);
    const percent = Number(catalog.part_payment_percent ?? 50);
    const enabled = catalog.part_payment_enabled === true;
    const deposit = enabled && count >= 2 ? Math.round((total * percent) / 100) : total;
    const trialSettings = catalog.trial ?? {};
    const tier = packagePrice(ctx, count);
    return ok({
      subject_count: count,
      duration_weeks: catalog.duration_weeks,
      duration_days: catalog.duration_days,
      subjects: chosen.map((item) => ({
        id: item.id,
        name: item.name,
        code: item.code ?? "",
        price_amount: decimal(SUBJECT_PRICE),
      })),
      total_amount: decimal(total),
      currency: catalog.currency,
      part_payment_allowed: enabled && count >= 2,
      part_payment_percent: percent,
      deposit_amount: decimal(deposit),
      balance_after_deposit: decimal(Math.max(total - deposit, 0)),
      balance_grace_days: catalog.balance_grace_days,
      gateway_available: true,
      package: { applies: tier !== null, subject_count: count, price_amount: tier },
      trial: {
        ...trialSettings,
        available: false,
        reason: "trial_already_used",
        message: "The one-time demo trial has already been used on this account.",
        already_used: true,
        eligible_subject_ids: [],
      },
    });
  },
});

function subscriptionSubjects(ctx: Ctx, ids: unknown): DemoRecord[] {
  if (!Array.isArray(ids)) return [];
  return rows(ctx, "subjectOptions")
    .filter((item) => ids.map(String).includes(String(item.id)))
    .map((item) => ({ id: item.id, name: item.name, code: item.code ?? "" }));
}

/** Fills in the period and price fields the checkout and grant forms rely on. */
function subscriptionDefaults(ctx: Ctx, input: DemoRecord, ownerId: string): DemoRecord {
  const catalog = ctx.store.singles.billingCatalog;
  const subjects = subscriptionSubjects(ctx, input.subjects);
  const count = Math.max(subjects.length, 1);
  const total = cartTotal(ctx, count);
  const half = Math.round(total / 2);
  const now = new Date();
  const days = Number(catalog.duration_days ?? 84);
  const periodEnd = new Date(now.getTime() + days * 86_400_000).toISOString();
  const owner = findRow(ctx, "users", ownerId);
  const plan = rows(ctx, "plans").find((item) => item.id === input.plan);
  const currency = String(catalog.currency ?? "UGX");
  return {
    user: owner
      ? { id: owner.id, email: owner.email, full_name: owner.full_name }
      : { id: ownerId, email: String(input.email ?? ""), full_name: "Student" },
    plan: plan ? clone(plan) : null,
    display_name: subjects.length
      ? subjects.map((item) => String(item.name)).join(", ")
      : String(plan?.name ?? "Subscription"),
    subject_count: subjects.length,
    duration_weeks: Number(catalog.duration_weeks ?? 12),
    price_amount: decimal(total),
    currency,
    effective_currency: currency,
    effective_price: decimal(total),
    price_label: `${currency} ${total.toLocaleString("en-US")}`,
    part_payment_allowed: count >= 2,
    deposit_amount: decimal(half),
    balance_after_deposit: decimal(total - half),
    part_payment_percent: Number(catalog.part_payment_percent ?? 50),
    balance_grace_days: Number(catalog.balance_grace_days ?? 7),
    status: "active",
    access_status: "active",
    access_status_label: "Active",
    source: input.student ? "admin" : "checkout",
    subjects,
    pending_plan: null,
    started_at: now.toISOString(),
    current_period_start: now.toISOString(),
    current_period_end: periodEnd,
    trial_end: null,
    trial_started_at: null,
    trial_converted_at: null,
    is_trial: false,
    trial_seconds_remaining: null,
    cancel_at_period_end: false,
    days_remaining: days,
    is_live: true,
    outstanding_balance: decimal(0),
    balance_label: `${currency} 0`,
    balance_due_at: null,
    balance_settled_at: now.toISOString(),
    access_suspended_at: null,
    access_suspend_reason: "",
    cancelled_at: null,
    cancel_reason: "",
    latest_payment: null,
    invoice: null,
    payments: [],
    plan_change_effective: "period_end",
    plan_change_effective_label: "At period end",
    plan_change_requested_at: null,
  };
}

route("/subscriptions/me/", {
  GET: (ctx) => ok(clone(ctx.store.singles.mySubscription)),
});

route("/subscriptions/trials/", { GET: (ctx) => list(ctx, "trials") });

route("/subscriptions/trial/", {
  POST: (ctx) => {
    const subjects = subscriptionSubjects(ctx, ctx.body.subjects);
    const user = currentUser(ctx);
    return createRow(ctx, "trials", (input, inner) => {
      const settings = (inner.store.singles.billingCatalog.trial ?? {}) as DemoRecord;
      const hours = Number(settings.duration_hours ?? 48);
      const now = Date.now();
      const expires = new Date(now + hours * 3_600_000).toISOString();
      const index = (inner.store.collections.trials?.length ?? 0) + 1;
      return {
        reference: `TRL-2026-${String(index).padStart(4, "0")}`,
        student: { id: user.id, email: user.email, full_name: user.full_name },
        status: "active",
        status_label: "Active",
        subscription: null,
        converted_subscription_id: null,
        subject_names: subjects.map((item) => String(item.name)).join(", "),
        subject_count: subjects.length,
        duration_hours: hours,
        access_scope: String(settings.access_scope ?? "full"),
        access_scope_label: "Full access",
        features: Array.isArray(settings.features) ? settings.features : [],
        activated_at: new Date(now).toISOString(),
        expires_at: expires,
        original_expires_at: expires,
        converted_at: null,
        seconds_remaining: hours * 3600,
        approved_by: null,
        approved_at: null,
        approval_note: "",
        reason: String(input.reason ?? "Started from the pricing page."),
        updated_at: new Date(now).toISOString(),
      };
    });
  },
});

route("/subscriptions/", { GET: (ctx) => list(ctx, "subscriptions") });

route("/subscriptions/create/", {
  POST: (ctx) =>
    createRow(ctx, "subscriptions", (input, inner) =>
      subscriptionDefaults(inner, input, inner.userId),
    ),
});

route("/subscriptions/admin-create/", {
  POST: (ctx) =>
    createRow(ctx, "subscriptions", (input, inner) =>
      subscriptionDefaults(inner, input, String(input.student ?? inner.userId)),
    ),
});

route("/subscriptions/:id/", { GET: (ctx) => showRow(ctx, "subscriptions") });

route("/subscriptions/:id/subjects/", {
  POST: (ctx) =>
    patchRow(ctx, "subscriptions", {
      after: (row, inner) => {
        const subjects = subscriptionSubjects(inner, inner.body.subjects);
        const total = cartTotal(inner, Math.max(subjects.length, 1));
        row.subjects = subjects;
        row.subject_count = subjects.length;
        row.display_name = subjects.map((item) => String(item.name)).join(", ");
        row.price_amount = decimal(total);
        row.effective_price = decimal(total);
        row.price_label = `${String(row.currency ?? "UGX")} ${total.toLocaleString("en-US")}`;
      },
    }),
});

route("/subscriptions/:id/cancel/", {
  POST: (ctx) =>
    patchRow(ctx, "subscriptions", {
      after: (row, inner) => {
        const immediate = inner.body.immediate === true || row.is_trial === true;
        row.cancel_reason = String(inner.body.reason ?? "");
        row.cancel_at_period_end = !immediate;
        if (immediate) {
          row.status = "cancelled";
          row.status_label = "Cancelled";
          row.is_live = false;
          row.cancelled_at = new Date().toISOString();
        }
      },
    }),
});

route("/subscriptions/:id/change-plan/", {
  POST: (ctx) =>
    patchRow(ctx, "subscriptions", {
      after: (row, inner) => {
        const plan = rows(inner, "plans").find((item) => item.id === inner.body.plan);
        if (!plan) return;
        const timing = String(inner.body.effective ?? "period_end");
        row.plan_change_effective = timing;
        row.plan_change_effective_label = timing === "immediate" ? "Immediately" : "At period end";
        row.plan_change_requested_at = new Date().toISOString();
        if (timing === "immediate") {
          row.plan = clone(plan);
          row.display_name = String(plan.name ?? row.display_name);
          row.price_amount = String(plan.price_amount ?? row.price_amount);
        } else {
          row.pending_plan = clone(plan);
        }
      },
    }),
});

/* ------------------------------------------------- payments and invoices */

function paymentDetail(ctx: Ctx, row: DemoRecord): DemoRecord {
  const sub = findRow(ctx, "subscriptions", String(row.subscription ?? ""));
  const student = (row.student as DemoRecord | undefined) ?? {};
  return {
    ...clone(row),
    subscription_status: sub?.status ?? "active",
    subscription_plan_id: (sub?.plan as DemoRecord | undefined)?.id ?? sub?.id ?? "",
    student_id: student.id ?? "",
  };
}

function paymentSnapshot(ctx: Ctx, row: DemoRecord): DemoRecord {
  const sub = findRow(ctx, "subscriptions", String(row.subscription ?? ""));
  return {
    id: row.id,
    status: row.status,
    status_label: row.status_label,
    provider: row.provider,
    provider_label: row.provider_label,
    provider_status: row.provider_status,
    provider_reference: row.provider_reference,
    is_gateway: row.is_gateway === true,
    amount: row.amount,
    amount_label: row.amount_label,
    currency: row.currency,
    method: row.method,
    method_label: row.method_label,
    reference: row.reference,
    receipt_number: row.receipt_number,
    failure_reason: row.failure_reason,
    paid_at: row.paid_at ?? null,
    created_at: row.created_at,
    subscription_status: sub?.status ?? "active",
    current_period_end: sub?.current_period_end ?? null,
  };
}

function paymentReceipt(ctx: Ctx, row: DemoRecord): DemoRecord {
  const catalog = ctx.store.singles.billingCatalog;
  const sub = findRow(ctx, "subscriptions", String(row.subscription ?? ""));
  const student = (row.student as DemoRecord | undefined) ?? {};
  const plan = ((sub?.plan as DemoRecord | undefined) ?? {}) as DemoRecord;
  return {
    receipt_number: row.receipt_number || `RCT-DEMO-${row.id}`,
    issued_at: row.paid_at ?? row.created_at,
    payment_id: row.id,
    status: row.status,
    status_label: row.status_label,
    amount: row.amount,
    amount_label: row.amount_label,
    currency: row.currency,
    method: row.method,
    method_label: row.method_label,
    provider: row.provider,
    provider_label: row.provider_label,
    provider_reference: row.provider_reference,
    reference: row.reference,
    paid_at: row.paid_at ?? null,
    student: {
      id: String(student.id ?? ""),
      name: String(student.full_name ?? ""),
      email: String(student.email ?? ""),
    },
    plan: {
      id: String(plan.id ?? ""),
      name: String(plan.name ?? sub?.display_name ?? "Subscription"),
      billing_period: plan.billing_period ?? "term",
      duration_days: Number(plan.duration_days ?? catalog.duration_days ?? 84),
      duration_weeks: plan.duration_weeks ?? catalog.duration_weeks ?? 12,
    },
    subscription: {
      id: String(sub?.id ?? ""),
      status: sub?.status ?? "active",
      period_start: sub?.current_period_start ?? null,
      period_end: sub?.current_period_end ?? null,
    },
    issuer: { name: "SmartRevision Billing" },
  };
}

function settlePayment(row: DemoRecord): void {
  const now = new Date().toISOString();
  row.status = "paid";
  row.status_label = "Paid";
  row.provider_status = "SUCCESSFUL";
  row.paid_at = row.paid_at ?? now;
  row.confirmed_at = row.confirmed_at ?? now;
  row.applied_at = row.applied_at ?? now;
  row.receipt_number = row.receipt_number || `RCT-DEMO-${row.id}`;
  row.failure_reason = "";
  row.updated_at = now;
}

route("/payments/gateway/initiate/", {
  POST: (ctx) => {
    const subscriptionId = String(ctx.body.subscription ?? "");
    const sub = findRow(ctx, "subscriptions", subscriptionId);
    if (!sub) return notFound("That subscription");
    const owed = Number(sub.outstanding_balance ?? 0);
    const amount = owed > 0 ? owed : Number(sub.effective_price ?? sub.price_amount ?? 0);
    const student = (sub.user as DemoRecord | undefined) ?? {};
    const currency = String(sub.currency ?? "UGX");
    const created = createRow(ctx, "payments", (input, inner) => {
      const index = (inner.store.collections.payments?.length ?? 0) + 1;
      const planName = (sub.plan as DemoRecord | undefined)?.name ?? sub.display_name ?? "";
      return {
        subscription: subscriptionId,
        subscription_plan: String(planName),
        student: {
          id: student.id ?? "",
          email: student.email ?? "",
          full_name: student.full_name ?? "",
        },
        purpose: owed > 0 ? "balance" : input.part_payment === true ? "deposit" : "renewal",
        purpose_label: owed > 0 ? "Balance" : input.part_payment === true ? "Deposit" : "Renewal",
        amount: decimal(amount),
        amount_label: `${currency} ${amount.toLocaleString("en-US")}`,
        currency,
        method: "mobile_money",
        method_label: "Mobile money",
        provider: "marzpay",
        provider_label: "MarzPay",
        provider_reference: `MZ-DEMO${index}`,
        provider_status: "PENDING",
        is_gateway: true,
        phone_number: String(input.phone_number ?? ""),
        reference: `PAY-DEMO-${index}`,
        receipt_number: "",
        note: "",
        failure_reason: "",
        status: "pending",
        status_label: "Pending",
        paid_at: null,
        confirmed_at: null,
        confirmed_by: null,
        applied_at: null,
      };
    });
    if (!created.ok) return created;
    const payment = rows(ctx, "payments")[0] as DemoRecord;
    const stored = findRow(ctx, "payments", String(payment.id)) ?? payment;
    return ok(
      {
        payment: paymentDetail(ctx, stored),
        provider_reference: stored.provider_reference,
        provider_status: stored.provider_status,
      },
      201,
    );
  },
});

route("/payments/reports/summary/", {
  GET: (ctx) => ok(clone(ctx.store.singles.financialSummary)),
});

route("/payments/reports/outstanding/", {
  GET: (ctx) => ok(clone(ctx.store.singles.partPaymentReport)),
});

route("/payments/", { GET: (ctx) => list(ctx, "payments") });

route("/payments/:id/", {
  GET: (ctx) => {
    const row = findRow(ctx, "payments", ctx.params.id);
    return row ? ok(paymentDetail(ctx, row)) : notFound();
  },
});

route("/payments/:id/status/", {
  GET: (ctx) => {
    const row = findRow(ctx, "payments", ctx.params.id);
    return row ? ok(paymentSnapshot(ctx, row)) : notFound();
  },
});

route("/payments/:id/refresh/", {
  POST: (ctx) => {
    const row = findRow(ctx, "payments", ctx.params.id);
    if (!row) return notFound();
    if (row.status === "pending") settlePayment(row);
    return ok(paymentSnapshot(ctx, row));
  },
});

route("/payments/:id/receipt/", {
  GET: (ctx) => {
    const row = findRow(ctx, "payments", ctx.params.id);
    return row ? ok(paymentReceipt(ctx, row)) : notFound();
  },
});

route("/invoices/", { GET: (ctx) => list(ctx, "invoices") });
route("/invoices/:id/", { GET: (ctx) => showRow(ctx, "invoices") });

/* --------------------------------------------------------------- classes */

function rosterPayload(ctx: Ctx, cls: DemoRecord): DemoRecord {
  const entries = rows(ctx, "enrollments").filter((item) => item.online_class === cls.id);
  return {
    class_id: cls.id,
    capacity: cls.capacity,
    enrolled_count: entries.length,
    results: entries.map((item) => ({
      enrollment_id: item.id,
      student: item.student,
      status: item.status,
      joined_at: item.joined_at ?? null,
      marked_at: item.marked_at ?? null,
      marked_by: item.marked_by ?? null,
      level_match: item.level_match !== false,
    })),
  };
}

function commentsPayload(ctx: Ctx, cls: DemoRecord): DemoRecord {
  const all = rows(ctx, "classComments").filter((item) => item.online_class === cls.id);
  const roles = roleSlugs(ctx);
  const canModerate =
    roles.includes("admin") || roles.includes("super_admin") || roles.includes("tutor");
  const mine =
    all.find((item) => (item.student as DemoRecord | undefined)?.id === ctx.userId) ?? null;
  const visible = canModerate ? all : all.filter((item) => item.status !== "hidden");
  return {
    class_id: cls.id,
    can_moderate: canModerate,
    can_comment: !canModerate,
    count: visible.length,
    mine: mine ? clone(mine) : null,
    results: clone(visible).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))),
  };
}

function materialsPayload(ctx: Ctx, cls: DemoRecord): DemoRecord {
  const roles = roleSlugs(ctx);
  const entries = rows(ctx, "classMaterials").filter((item) => item.online_class === cls.id);
  return {
    class_id: cls.id,
    can_manage:
      roles.includes("admin") || roles.includes("super_admin") || roles.includes("tutor"),
    count: entries.length,
    results: clone(entries),
  };
}

route("/classes/", { GET: (ctx) => list(ctx, "classes") });

route("/classes/create/", {
  POST: (ctx) =>
    createRow(ctx, "classes", (input, inner) => {
      const user = currentUser(inner);
      const subject = rows(inner, "subjects").find((item) => item.id === input.subject);
      const level = rows(inner, "levels").find((item) => item.id === input.level);
      const topic = rows(inner, "topics").find((item) => item.id === input.topic);
      const startsAt = String(input.starts_at ?? new Date(Date.now() + 3_600_000).toISOString());
      const minutes = Number(input.duration_minutes ?? 60);
      const endsAt = new Date(new Date(startsAt).getTime() + minutes * 60_000).toISOString();
      const capacity = Number(input.capacity ?? 25);
      const provider = String(input.meeting_provider ?? "internal");
      return {
        title: String(input.title ?? "Untitled class"),
        description: String(input.description ?? ""),
        tutor: { id: user.id, email: user.email, full_name: user.full_name },
        subject: subject
          ? { id: subject.id, name: subject.name, code: subject.code ?? "" }
          : { id: String(input.subject ?? ""), name: "Subject", code: "" },
        topic: topic ? { id: topic.id, title: topic.name, slug: topic.slug } : null,
        level: level
          ? { id: level.id, name: level.name, slug: level.slug }
          : { id: "s4", name: "Senior 4", slug: "s4" },
        starts_at: startsAt,
        ends_at: String(input.ends_at ?? endsAt),
        duration_minutes: minutes,
        capacity,
        enrolled_count: 0,
        materials_count: 0,
        comments_count: 0,
        seats_remaining: capacity,
        requires_subscription: input.requires_subscription !== false,
        recording_enabled: input.recording_enabled !== false,
        meeting_provider: provider,
        status: "scheduled",
        status_label: "Scheduled",
        is_enrolled: false,
        enrollment_status: null,
        can_join: false,
        level_match: true,
        join_blocked_reason: "",
        meeting: {
          provider,
          mode: "host",
          status: "",
          has_room: false,
          room_name: "",
          privacy: "public",
        },
        join_opens_at: startsAt,
        join_closes_at: endsAt,
        cancel_reason: "",
        created_by: user.id,
      };
    }),
});

/**
 * Registered before `/classes/:id/` because that pattern also matches the
 * literal segment `comments` — first registration wins.
 */
route("/classes/comments/", {
  GET: (ctx) => {
    const enriched = rows(ctx, "classComments").map((item) => {
      const cls = findRow(ctx, "classes", String(item.online_class ?? ""));
      const subject = (cls?.subject as DemoRecord | undefined) ?? {};
      const level = (cls?.level as DemoRecord | undefined) ?? {};
      const tutor = (cls?.tutor as DemoRecord | undefined) ?? {};
      return {
        ...clone(item),
        online_class: cls
          ? {
              id: cls.id,
              title: cls.title,
              subject: subject.name ?? "",
              level: level.name ?? "",
              tutor: tutor.full_name ?? "",
              starts_at: cls.starts_at,
              ends_at: cls.ends_at,
            }
          : null,
      };
    });
    return ok(paginate(filterRows(enriched, ctx.query), ctx.query));
  },
});

route("/classes/:id/", { GET: (ctx) => showRow(ctx, "classes") });

route("/classes/:id/update/", {
  PATCH: (ctx) => patchRow(ctx, "classes"),
  PUT: (ctx) => patchRow(ctx, "classes"),
});

route("/classes/:id/cancel/", {
  POST: (ctx) =>
    patchRow(ctx, "classes", {
      after: (row, inner) => {
        row.status = "cancelled";
        row.status_label = "Cancelled";
        row.cancel_reason = String(inner.body.reason ?? "");
        row.can_join = false;
      },
    }),
});

route("/classes/:id/enroll/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const studentId = String(ctx.body.student ?? ctx.userId);
    const student = findRow(ctx, "users", studentId);
    const already = rows(ctx, "enrollments").some(
      (item) =>
        item.online_class === cls.id &&
        (item.student as DemoRecord | undefined)?.id === studentId,
    );
    if (!already) {
      createRow(ctx, "enrollments", () => ({
        online_class: cls.id,
        student: student
          ? { id: student.id, email: student.email, full_name: student.full_name }
          : { id: studentId, email: "", full_name: "Student" },
        status: "enrolled",
        joined_at: null,
        marked_at: null,
        marked_by: null,
        level_match: true,
      }));
    }
    const roster = rosterPayload(ctx, cls);
    const enrolled = Number(roster.enrolled_count ?? 0);
    cls.enrolled_count = enrolled;
    cls.seats_remaining = Math.max(Number(cls.capacity ?? 0) - enrolled, 0);
    cls.is_enrolled = true;
    cls.enrollment_status = "enrolled";
    cls.can_join = cls.status === "live" || cls.status === "scheduled";
    return ok(clone(cls));
  },
});

route("/classes/:id/leave/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const table = rows(ctx, "enrollments");
    const index = table.findIndex(
      (item) =>
        item.online_class === cls.id &&
        (item.student as DemoRecord | undefined)?.id === ctx.userId,
    );
    if (index !== -1) table.splice(index, 1);
    const roster = rosterPayload(ctx, cls);
    const enrolled = Number(roster.enrolled_count ?? 0);
    cls.enrolled_count = enrolled;
    cls.seats_remaining = Math.max(Number(cls.capacity ?? 0) - enrolled, 0);
    cls.is_enrolled = false;
    cls.enrollment_status = null;
    cls.can_join = false;
    return ok(clone(cls));
  },
});

route("/classes/:id/roster/", {
  GET: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    return cls ? ok(rosterPayload(ctx, cls)) : notFound();
  },
});

route("/classes/:id/materials/", {
  GET: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    return cls ? ok(materialsPayload(ctx, cls)) : notFound();
  },
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const user = currentUser(ctx);
    const externalUrl = String(ctx.body.external_url ?? "");
    const fileName = String(ctx.body.file ?? ctx.body.original_name ?? "");
    const kind = externalUrl && !fileName ? "link" : "file";
    const created = createRow(ctx, "classMaterials", (input) => ({
      online_class: cls.id,
      kind,
      kind_label: kind === "link" ? "Link" : "File",
      title: String(input.title ?? (kind === "link" ? "Shared link" : fileName || "Handout")),
      description: String(input.description ?? ""),
      url: kind === "link" ? externalUrl : null,
      external_url: externalUrl,
      original_name: fileName,
      size_bytes: fileName ? 41_984 : 0,
      size_label: fileName ? "41 KB" : "",
      mime_type: kind === "link" ? "" : "application/octet-stream",
      created_by: user.id,
    }));
    if (created.ok) cls.materials_count = Number(cls.materials_count ?? 0) + 1;
    return created;
  },
});

route("/classes/:id/materials/:materialId/delete/", {
  DELETE: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    const result = removeRow(ctx, "classMaterials", ctx.params.materialId);
    if (result.ok && cls) {
      cls.materials_count = Math.max(Number(cls.materials_count ?? 0) - 1, 0);
    }
    return result;
  },
});

route("/classes/comments/summary/", {
  GET: (ctx) => {
    const all = rows(ctx, "classComments");
    const hidden = all.filter((item) => item.status === "hidden").length;
    return ok({ total: all.length, visible: all.length - hidden, hidden });
  },
});

route("/classes/comments/mine/", {
  GET: (ctx) => {
    const written = rows(ctx, "classComments").filter(
      (item) => (item.student as DemoRecord | undefined)?.id === ctx.userId,
    );
    return ok({
      comments: clone(written),
      awaiting: [],
      counts: { written: written.length, awaiting: 0 },
    });
  },
});

route("/classes/:id/comments/", {
  GET: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    return cls ? ok(commentsPayload(ctx, cls)) : notFound();
  },
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const user = currentUser(ctx);
    const created = createRow(ctx, "classComments", (input) => ({
      online_class: cls.id,
      student: { id: user.id, email: user.email, full_name: user.full_name },
      body: String(input.body ?? ""),
      status: "visible",
      status_label: "Visible",
      moderated_by: null,
      moderated_at: null,
    }));
    if (created.ok) cls.comments_count = Number(cls.comments_count ?? 0) + 1;
    return created;
  },
});

route("/classes/:id/comments/:commentId/moderate/", {
  POST: (ctx) => {
    const status = ctx.body.status === "hidden" ? "hidden" : "visible";
    return patchRow(
      ctx,
      "classComments",
      {
        after: (row, inner) => {
          row.status = status;
          row.status_label = status === "hidden" ? "Hidden" : "Visible";
          row.moderated_by = inner.userId;
          row.moderated_at = new Date().toISOString();
        },
      },
      ctx.params.commentId,
    );
  },
});

/* ------------------------------------------- meetings, Zoom and attendance */

function meetingStateFor(cls: DemoRecord, status: string): DemoRecord {
  return {
    provider: cls.meeting_provider ?? "internal",
    mode: "host",
    status,
    has_room: status === "created",
    room_name: status === "created" ? `demo-${cls.id}` : "",
    privacy: "public",
  };
}

const MEETING_ATTENDANCE_LABELS: Record<string, string> = {
  pending: "Pending",
  present: "Present",
  late: "Late",
  absent: "Absent",
  left_early: "Left early",
  excused: "Excused",
};

/** One attendance row per enrolled student, seeded from the enrollment status. */
function meetingAttendanceRows(ctx: Ctx, cls: DemoRecord): DemoRecord[] {
  const table = rows(ctx, "meetingAttendance");
  const now = new Date().toISOString();
  const enrollments = rows(ctx, "enrollments").filter((item) => item.online_class === cls.id);
  const result: DemoRecord[] = [];
  for (const entry of enrollments) {
    const student = ((entry.student as DemoRecord | undefined) ?? {}) as DemoRecord;
    const studentId = String(student.id ?? "");
    if (!studentId) continue;
    let row = table.find((item) => item.class_id === cls.id && item.student_id === studentId);
    if (!row) {
      const status =
        entry.status === "attended" ? "present" : entry.status === "no_show" ? "absent" : "pending";
      row = {
        id: freshId(),
        class_id: cls.id,
        student_id: studentId,
        student_brief: student,
        status,
        status_label: MEETING_ATTENDANCE_LABELS[status] ?? capitalise(status),
        source: "system",
        source_label: "System",
        joined_at: entry.joined_at ?? null,
        left_at: null,
        duration_seconds: status === "present" ? 2400 : 0,
        participant_name: String(student.full_name ?? ""),
        notes: "",
        adjusted_by: null,
        adjusted_at: null,
        updated_at: now,
      };
      table.push(row);
    }
    result.push(row);
  }
  return result;
}

function meetingAttendancePayload(row: DemoRecord): DemoRecord {
  const { class_id: _classId, student_id: _studentId, student_brief: brief, ...rest } = clone(row);
  return { ...rest, student: brief };
}

function meetingPayload(ctx: Ctx, cls: DemoRecord, state: DemoRecord): DemoRecord {
  const sessionId = `js-${cls.id}`;
  const future = new Date(Date.now() + 2 * 3_600_000).toISOString();
  return {
    id: `mt-${cls.id}`,
    class_id: cls.id,
    title: cls.title,
    meeting_provider: state.provider,
    mode: state.mode,
    meeting_status: state.status,
    has_room: state.has_room,
    join_session_id: sessionId,
    join_token: `demo-join-${cls.id}`,
    join_path: `/classroom/${cls.id}?session=${sessionId}`,
    expires_at: future,
    signature: null,
    sdk_key: "",
    meeting_number: "",
    topic: String(cls.title ?? ""),
    role: 1,
    zak: "",
    meeting_passcode: "demo",
    user_name: String(currentUser(ctx).full_name ?? "Demo user"),
  };
}

function recordingPayload(cls: DemoRecord): DemoRecord {
  const enabled = cls.recording_enabled !== false;
  return {
    available: false,
    reason: enabled ? "not_recorded" : "recording_disabled",
    watch_url: "",
    passcode: "",
    size_bytes: 0,
    recorded_at: null,
    recording_enabled: enabled,
  };
}

route("/classes/:id/recording/", {
  GET: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    return cls ? ok(recordingPayload(cls)) : notFound();
  },
});

route("/classes/:id/recording/sync/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    return cls ? ok(recordingPayload(cls)) : notFound();
  },
});

route("/classes/:id/join/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const state = meetingStateFor(cls, "created");
    cls.meeting = state;
    cls.can_join = true;
    if (cls.status !== "live") {
      cls.status = "live";
      cls.status_label = "Live";
    }
    return ok(meetingPayload(ctx, cls, state));
  },
});

route("/classes/join-sessions/:sessionId/authorize/", {
  POST: (ctx) => {
    const classId = String(ctx.params.sessionId).replace(/^js-/, "");
    const cls = findRow(ctx, "classes", classId) ?? rows(ctx, "classes")[0] ?? {};
    const future = new Date(Date.now() + 2 * 3_600_000).toISOString();
    return ok({
      class_id: String(cls.id ?? classId),
      title: String(cls.title ?? "Demo class"),
      provider: cls.meeting_provider ?? "internal",
      embed_enabled: true,
      expires_at: future,
      signature: null,
      sdk_key: "",
      meeting_number: "",
      topic: String(cls.title ?? "Demo class"),
      role: 1,
      zak: "",
      meeting_passcode: "demo",
      user_name: String(currentUser(ctx).full_name ?? "Demo user"),
      is_owner: true,
      token_expires_at: future,
    });
  },
});

route("/classes/:id/meeting/create/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const state = meetingStateFor(cls, "created");
    cls.meeting = state;
    return ok({ meeting: state, join: meetingPayload(ctx, cls, state) }, 201);
  },
});

route("/classes/:id/meeting/end/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const state = meetingStateFor(cls, "ended");
    cls.meeting = state;
    cls.status = "completed";
    cls.status_label = "Completed";
    cls.can_join = false;
    return ok(state);
  },
});

route("/classes/:id/meeting/attendance/", {
  GET: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const state = (cls.meeting as DemoRecord | undefined) ?? meetingStateFor(cls, "");
    return ok({
      class_id: cls.id,
      meeting: state,
      results: meetingAttendanceRows(ctx, cls).map(meetingAttendancePayload),
    });
  },
});

route("/classes/:id/meeting/attendance/sync/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const state = (cls.meeting as DemoRecord | undefined) ?? meetingStateFor(cls, "");
    return ok({
      class_id: cls.id,
      meeting: state,
      results: meetingAttendanceRows(ctx, cls).map(meetingAttendancePayload),
      synced: 0,
      skipped: true,
      reason: "no_meeting",
      message: "Zoom is not connected in demo mode, so there is no presence to sync.",
      counts: {},
    });
  },
});

route("/classes/:id/meeting/attendance/:studentId/adjust/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const rowsForClass = meetingAttendanceRows(ctx, cls);
    const row = rowsForClass.find((item) => item.student_id === ctx.params.studentId);
    if (!row) return notFound("That attendance row");
    const status = String(ctx.body.status ?? "manual");
    const marker = currentUser(ctx);
    row.status = status;
    row.status_label = MEETING_ATTENDANCE_LABELS[status] ?? capitalise(status);
    row.source = "manual";
    row.source_label = "Manual";
    row.notes = String(ctx.body.note ?? "");
    row.adjusted_by = String(marker.full_name ?? marker.email ?? "Demo user");
    row.adjusted_at = new Date().toISOString();
    row.updated_at = new Date().toISOString();
    return ok(meetingAttendancePayload(row));
  },
});

route("/classes/:id/attendance/", {
  POST: (ctx) => {
    const cls = findRow(ctx, "classes", ctx.params.id);
    if (!cls) return notFound();
    const submitted = Array.isArray(ctx.body.records) ? (ctx.body.records as DemoRecord[]) : [];
    let updated = 0;
    for (const record of submitted) {
      const entry = rows(ctx, "enrollments").find(
        (item) =>
          item.online_class === cls.id &&
          (item.student as DemoRecord | undefined)?.id === String(record.student ?? ""),
      );
      if (entry) {
        entry.status = record.status === "attended" ? "attended" : "no_show";
        entry.marked_at = new Date().toISOString();
        entry.marked_by = ctx.userId;
        updated += 1;
      }
    }
    return ok({ ...rosterPayload(ctx, cls), updated });
  },
});

route("/classes/zoom/status/", {
  GET: () =>
    ok({
      configured: false,
      redirect_uri: "",
      scopes: [],
      webhook_url: "",
      hosts: [],
      usable_hosts: 0,
    }),
});

route("/classes/zoom/connect/", {
  POST: () =>
    ok({
      authorization_url: "#zoom-is-not-connected-in-demo-mode",
      expires_at: new Date(Date.now() + 900_000).toISOString(),
      redirect_uri: "",
      tutor: null,
    }),
});

function zoomHost(ctx: Ctx, id: string, connected: boolean): DemoRecord {
  const user = currentUser(ctx);
  return {
    id,
    label: "Demo Zoom host",
    zoom_email: "",
    zoom_user_id: "",
    status: connected ? "connected" : "revoked",
    status_label: connected ? "Connected" : "Revoked",
    connected_at: connected ? new Date().toISOString() : null,
    last_refreshed_at: connected ? new Date().toISOString() : null,
    token_expires_at: null,
    token_expired: false,
    last_error: "",
    is_usable: connected,
    scopes: [],
    busy_with: "",
    tutor: connected ? { id: user.id, email: user.email, full_name: user.full_name } : null,
  };
}

route("/classes/zoom/disconnect/", { POST: (ctx) => ok(zoomHost(ctx, "zoom-demo", false)) });

route("/classes/zoom/hosts/:accountId/assign/", {
  POST: (ctx) => ok(zoomHost(ctx, ctx.params.accountId, true)),
});

route("/classes/zoom/hosts/:accountId/delete/", {
  DELETE: () => ok({ detail: "Zoom host removed." }),
});

/* --------------------------------------------------------------- marking */

const SUBMISSION_METHOD_LABELS: Record<string, string> = {
  online: "Online",
  paper: "Paper",
  hybrid: "Hybrid",
};

/** Statuses the marking queue still has work for. */
const MARKING_OPEN_STATUSES = new Set(["submitted", "marking_in_progress", "awaiting_review"]);

const ATTEMPT_STATUS_LABELS: Record<string, string> = {
  in_progress: "In progress",
  submitted: "Submitted",
  marking_in_progress: "Marking in progress",
  awaiting_review: "Awaiting review",
  graded: "Graded",
  awaiting_publication: "Awaiting publication",
  returned: "Returned",
  returned_for_resubmission: "Returned for resubmission",
  expired: "Expired",
};

function markingQueueRow(attempt: DemoRecord): DemoRecord {
  const method = String(attempt.submission_method ?? "online");
  const annotations = Array.isArray(attempt.annotations) ? attempt.annotations.length : 0;
  const files = Array.isArray(attempt.files) ? attempt.files : [];
  return {
    ...clone(attempt),
    submission_method: method,
    submission_method_label: SUBMISSION_METHOD_LABELS[method] ?? "Online",
    marking_started_at: attempt.marking_started_at ?? null,
    page_count: files.length,
    annotation_count: annotations,
    needs_marking: MARKING_OPEN_STATUSES.has(String(attempt.status ?? "")),
  };
}

function markingSession(ctx: Ctx, attempt: DemoRecord): DemoRecord {
  const table = rows(ctx, "markingSessions");
  const existing = table.find((item) => item.attempt === attempt.id);
  if (existing) {
    existing.last_activity_at = new Date().toISOString();
    return existing;
  }
  const marker = currentUser(ctx);
  createRow(ctx, "markingSessions", () => ({
    attempt: attempt.id,
    marker: { id: marker.id, email: marker.email, full_name: marker.full_name },
    status: "in_progress",
    started_at: new Date().toISOString(),
    completed_at: null,
    last_activity_at: new Date().toISOString(),
    time_spent_seconds: 0,
    private_notes: "",
    checklist: {},
  }));
  return rows(ctx, "markingSessions")[0] ?? table[0] ?? { attempt: attempt.id, status: "in_progress" };
}

function markingAnnotations(ctx: Ctx, attemptId: string): DemoRecord[] {
  return rows(ctx, "annotations")
    .filter((item) => item.attempt === attemptId)
    .map((item) => clone(item));
}

function markingWorkspace(ctx: Ctx, attempt: DemoRecord): DemoRecord {
  const numeric = (value: unknown) => Number(value ?? 0);
  const score = numeric(attempt.score);
  const maxScore = numeric(attempt.max_score);
  return {
    attempt: {
      id: attempt.id,
      attempt_number: attempt.attempt_number ?? 1,
      status: attempt.status,
      status_label: attempt.status_label ?? "Submitted",
      submission_method: attempt.submission_method ?? "online",
      submission_method_label:
        SUBMISSION_METHOD_LABELS[String(attempt.submission_method ?? "online")] ?? "Online",
      student: attempt.student,
      started_at: attempt.started_at,
      submitted_at: attempt.submitted_at ?? null,
      graded_at: attempt.graded_at ?? null,
      marking_started_at: attempt.marking_started_at ?? null,
      score,
      max_score: maxScore,
      percentage: numeric(attempt.percentage),
      passed: attempt.passed === true,
      feedback: String(attempt.feedback ?? ""),
      paper_metadata: (attempt.paper_metadata as DemoRecord | undefined) ?? {},
      resubmission_count: numeric(attempt.resubmission_count),
      results_released: attempt.results_released === true,
    },
    assessment: attempt.assessment,
    answers: clone(attempt.answers ?? []),
    files: clone(attempt.files ?? []),
    annotations: markingAnnotations(ctx, String(attempt.id)),
    session: clone(markingSession(ctx, attempt)),
  };
}

function markingSummary(ctx: Ctx): DemoRecord {
  const all = rows(ctx, "attempts");
  const pending = all.filter((item) => MARKING_OPEN_STATUSES.has(String(item.status ?? ""))).length;
  const inProgress = all.filter((item) => item.status === "marking_in_progress").length;
  const unstarted = all.filter((item) => item.status === "submitted").length;
  const awaiting = all.filter(
    (item) =>
      (item.status === "graded" || item.status === "awaiting_publication") &&
      item.results_released !== true,
  ).length;
  const completedToday = all.filter(
    (item) =>
      Boolean(item.graded_at) &&
      String(item.graded_at).slice(0, 10) === new Date().toISOString().slice(0, 10),
  ).length;
  return {
    pending,
    unstarted,
    in_progress: inProgress,
    awaiting_publication: awaiting,
    completed_today: completedToday,
    total: all.length,
  };
}

route("/marking/summary/", { GET: (ctx) => ok(markingSummary(ctx)) });

route("/marking/", {
  GET: (ctx) => {
    const queue = rows(ctx, "attempts")
      .filter((item) => markingQueueRow(item).needs_marking === true)
      .map((item) => markingQueueRow(item));
    const filtered = sortRows(filterRows(queue, ctx.query), ctx.query);
    return ok(paginate(clone(filtered), ctx.query));
  },
});

route("/marking/:attemptId/", {
  GET: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    if (!attempt.marking_started_at) {
      attempt.marking_started_at = new Date().toISOString();
      if (attempt.status === "submitted") {
        attempt.status = "marking_in_progress";
        attempt.status_label = ATTEMPT_STATUS_LABELS.marking_in_progress;
      }
    }
    return ok(markingWorkspace(ctx, attempt));
  },
});

/** Applies one `AnswerMarkInput` to the stored answer review row. */
function applyAnswerMark(answer: DemoRecord, mark: DemoRecord): void {
  const raw = mark.awarded_marks;
  const awarded = raw === undefined || raw === null ? null : Number(raw);
  if (awarded !== null) answer.awarded_marks = awarded.toFixed(2);
  if (mark.feedback !== undefined) answer.feedback = String(mark.feedback ?? "");
  const question = (answer.question as DemoRecord | undefined) ?? {};
  const marks = Number(question.marks ?? 0);
  if (awarded !== null && marks > 0) answer.is_correct = awarded >= marks;

  const parts = Array.isArray(mark.parts) ? (mark.parts as DemoRecord[]) : [];
  if (parts.length > 0) {
    const existing = Array.isArray(answer.part_answers) ? (answer.part_answers as DemoRecord[]) : [];
    answer.part_answers = parts.map((part) => {
      const prior = existing.find((item) => item.part === part.part) ?? {};
      return {
        part: String(part.part ?? ""),
        text_answer: String(prior.text_answer ?? ""),
        awarded_marks:
          part.awarded_marks === undefined || part.awarded_marks === null
            ? null
            : Number(part.awarded_marks),
        is_correct: prior.is_correct ?? null,
        feedback: String(part.feedback ?? prior.feedback ?? ""),
      };
    });
  }

  const criteria = Array.isArray(mark.criteria) ? (mark.criteria as DemoRecord[]) : [];
  if (criteria.length > 0) {
    const existing = Array.isArray(answer.criterion_marks)
      ? (answer.criterion_marks as DemoRecord[])
      : [];
    answer.criterion_marks = criteria.map((item) => {
      const prior = existing.find((entry) => entry.criterion === item.criterion) ?? {};
      return {
        criterion: String(item.criterion ?? ""),
        answer_part: prior.answer_part ?? null,
        awarded_marks: Number(item.awarded_marks ?? 0),
        comment: String(item.comment ?? ""),
      };
    });
  }
}

route("/marking/:attemptId/marks/", {
  POST: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const submitted = Array.isArray(ctx.body.answers) ? (ctx.body.answers as DemoRecord[]) : [];
    const answers = Array.isArray(attempt.answers) ? (attempt.answers as DemoRecord[]) : [];

    for (const mark of submitted) {
      const answer = answers.find((item) => String(item.id) === String(mark.answer));
      if (answer) applyAnswerMark(answer, mark);
    }

    const score = answers.reduce((total, answer) => {
      const value = Number(answer.awarded_marks ?? 0);
      return total + (Number.isFinite(value) ? value : 0);
    }, 0);
    const maxScore = answers.reduce((total, answer) => {
      const question = (answer.question as DemoRecord | undefined) ?? {};
      return total + Number(question.marks ?? 0);
    }, 0);
    const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
    const passMark = Number((attempt.assessment as DemoRecord | undefined)?.pass_mark ?? 50);

    attempt.score = score.toFixed(2);
    attempt.max_score = maxScore.toFixed(2);
    attempt.percentage = percentage.toFixed(2);
    attempt.passed = percentage >= passMark;
    if (ctx.body.feedback !== undefined) attempt.feedback = String(ctx.body.feedback ?? "");
    attempt.graded_by = ctx.userId;

    const session = markingSession(ctx, attempt);
    if (ctx.body.private_notes !== undefined) {
      session.private_notes = String(ctx.body.private_notes ?? "");
    }
    if (ctx.body.complete === true) {
      attempt.status = "graded";
      attempt.status_label = ATTEMPT_STATUS_LABELS.graded;
      attempt.graded_at = new Date().toISOString();
      session.status = "completed";
      session.completed_at = new Date().toISOString();
    } else {
      attempt.status = "marking_in_progress";
      attempt.status_label = ATTEMPT_STATUS_LABELS.marking_in_progress;
    }

    return ok(markingWorkspace(ctx, attempt));
  },
});

route("/marking/:attemptId/annotations/", {
  GET: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    return ok(markingAnnotations(ctx, String(attempt.id)));
  },
  POST: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const kind = String(ctx.body.kind ?? "comment");
    const style = String(ctx.body.style ?? "primary");
    return createRow(ctx, "annotations", (input) => ({
      attempt: attempt.id,
      answer: input.answer ?? null,
      file: input.file ?? null,
      page_number: Number(input.page_number ?? 1),
      kind,
      kind_label: kind.replace(/^\w/, (letter) => letter.toUpperCase()),
      style,
      style_label: style.replace(/^\w/, (letter) => letter.toUpperCase()),
      geometry: (input.geometry as DemoRecord | undefined) ?? {},
      text: String(input.text ?? ""),
      marks_delta:
        input.marks_delta === undefined || input.marks_delta === null
          ? null
          : Number(input.marks_delta).toFixed(2),
      is_visible_to_student: input.is_visible_to_student !== false,
    }));
  },
});

route("/marking/annotations/:annotationId/", {
  PATCH: (ctx) => {
    const annotation = findRow(ctx, "annotations", ctx.params.annotationId);
    if (!annotation) return notFound("That annotation");
    const updates: DemoRecord = {};
    for (const key of [
      "style",
      "geometry",
      "text",
      "marks_delta",
      "page_number",
      "is_visible_to_student",
    ]) {
      if (ctx.body[key] !== undefined) updates[key] = ctx.body[key];
    }
    if (typeof updates.style === "string") {
      updates.style_label = updates.style.replace(/^\w/, (letter) => letter.toUpperCase());
    }
    if (updates.marks_delta !== undefined && updates.marks_delta !== null) {
      updates.marks_delta = Number(updates.marks_delta).toFixed(2);
    }
    Object.assign(annotation, updates, { updated_at: new Date().toISOString() });
    return ok(clone(annotation));
  },
  DELETE: (ctx) => removeRow(ctx, "annotations", ctx.params.annotationId),
});

/* ---------------------------------------------------- questions & papers */

const QUESTION_KIND_LABELS: Record<string, string> = {
  multiple_choice: "Multiple choice",
  true_false: "True / false",
  short_answer: "Short answer",
  essay: "Essay",
};

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const ANSWER_KIND_LABELS: Record<string, string> = {
  text: "Text",
  short: "Short answer",
  numeric: "Numeric",
  essay: "Essay",
  drawing: "Drawing",
};

const capitalise = (value: string): string => value.replace(/^\w/, (letter) => letter.toUpperCase());

function subjectRef(ctx: Ctx, id: unknown): DemoRecord {
  const match = rows(ctx, "subjects").find(
    (item) => item.id === id || item.code === id || item.slug === id,
  );
  return match
    ? { id: match.id, name: match.name, code: match.code ?? "" }
    : { id: String(id ?? ""), name: "Subject", code: "" };
}

function topicRef(ctx: Ctx, id: unknown): DemoRecord | null {
  if (!id) return null;
  const match = rows(ctx, "topics").find(
    (item) => item.id === id || item.slug === id || item.title === id,
  );
  return match ? { id: match.id, title: match.title ?? match.name } : null;
}

function userBriefOf(user: DemoRecord): DemoRecord {
  return { id: user.id, email: user.email, full_name: user.full_name };
}

/** Marks a question's total and counts from its parts and criteria. */
function refreshQuestionTotals(question: DemoRecord): void {
  const parts = Array.isArray(question.parts) ? (question.parts as DemoRecord[]) : [];
  const criteria = Array.isArray(question.criteria) ? (question.criteria as DemoRecord[]) : [];
  const choices = Array.isArray(question.choices) ? (question.choices as DemoRecord[]) : [];
  const files = Array.isArray(question.files) ? (question.files as DemoRecord[]) : [];
  question.parts_count = parts.length;
  question.criteria_count = criteria.length;
  question.choices_count = choices.length;
  question.total_marks = parts.length
    ? parts.reduce((total, part) => total + Number(part.marks ?? 0), 0)
    : Number(question.default_marks ?? 0);
  question.files_count = files.length;
  question.usage_count = Number(question.usage_count ?? 0);
}

function questionDefaults(ctx: Ctx, input: DemoRecord): DemoRecord {
  const kind = String(input.kind ?? "short_answer");
  const difficulty = String(input.difficulty ?? "medium");
  const rawChoices = Array.isArray(input.choices) ? (input.choices as DemoRecord[]) : [];
  const choices = rawChoices.map((choice, index) => ({
    id: freshId(),
    text: String(choice.text ?? ""),
    is_correct: choice.is_correct === true || choice.correct === true,
    order: index + 1,
  }));
  const marks = Number(input.default_marks ?? input.marks ?? 1);
  const question: DemoRecord = {
    text: String(input.text ?? ""),
    scenario: String(input.scenario ?? ""),
    scenario_format: String(input.scenario_format ?? "plain"),
    scenario_format_label: "Plain text",
    kind,
    kind_label: QUESTION_KIND_LABELS[kind] ?? "Question",
    difficulty,
    difficulty_label: DIFFICULTY_LABELS[difficulty] ?? "Medium",
    default_marks: marks,
    total_marks: marks,
    subject: subjectRef(ctx, input.subject),
    topic: topicRef(ctx, input.topic),
    owner: userBriefOf(currentUser(ctx)),
    is_active: input.is_active !== false,
    choices_count: choices.length,
    parts_count: 0,
    criteria_count: 0,
    files_count: 0,
    usage_count: 0,
    answer_key: String(input.answer_key ?? ""),
    explanation: String(input.explanation ?? ""),
    choices,
    parts: [],
    criteria: [],
    files: [],
  };
  return question;
}

route("/questions/", { GET: (ctx) => list(ctx, "questions") });

route("/questions/create/", {
  POST: (ctx) => createRow(ctx, "questions", (input, inner) => questionDefaults(inner, input)),
});

route("/questions/:questionId/", {
  GET: (ctx) => showRow(ctx, "questions", {}, ctx.params.questionId),
});

route("/questions/:questionId/update/", {
  PATCH: (ctx) =>
    patchRow(
      ctx,
      "questions",
      {
        after: (row, inner) => {
          if (inner.body.text !== undefined) row.text = String(inner.body.text ?? "");
          if (inner.body.kind !== undefined) {
            row.kind = String(inner.body.kind);
            row.kind_label = QUESTION_KIND_LABELS[String(row.kind)] ?? "Question";
          }
          if (inner.body.difficulty !== undefined) {
            row.difficulty = String(inner.body.difficulty);
            row.difficulty_label = DIFFICULTY_LABELS[String(row.difficulty)] ?? "Medium";
          }
          if (inner.body.subject !== undefined) row.subject = subjectRef(inner, inner.body.subject);
          if (inner.body.topic !== undefined) row.topic = topicRef(inner, inner.body.topic);
          refreshQuestionTotals(row);
        },
      },
      ctx.params.questionId,
    ),
  PUT: (ctx) =>
    patchRow(ctx, "questions", { after: (row) => refreshQuestionTotals(row) }, ctx.params.questionId),
});

route("/questions/:questionId/delete/", {
  DELETE: (ctx) => removeRow(ctx, "questions", ctx.params.questionId),
});

function listOf(row: DemoRecord, key: string): DemoRecord[] {
  const value = row[key];
  if (Array.isArray(value)) return value as DemoRecord[];
  const created: DemoRecord[] = [];
  row[key] = created;
  return created;
}

route("/questions/:questionId/parts/", {
  GET: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    return ok(clone(listOf(question, "parts")), 200);
  },
  POST: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    const parts = listOf(question, "parts");
    const kind = String(ctx.body.answer_kind ?? "text");
    const part: DemoRecord = {
      id: freshId(),
      label: String(ctx.body.label ?? String.fromCharCode(97 + parts.length)),
      prompt: String(ctx.body.prompt ?? ""),
      answer_kind: kind,
      answer_kind_label: ANSWER_KIND_LABELS[kind] ?? capitalise(kind),
      marks: Number(ctx.body.marks ?? 0).toFixed(2),
      order: Number(ctx.body.order ?? parts.length + 1),
      expected_answer: String(ctx.body.expected_answer ?? ""),
    };
    parts.push(part);
    refreshQuestionTotals(question);
    return ok(clone(part), 201);
  },
});

route("/questions/:questionId/parts/:partId/", {
  PATCH: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    const part = listOf(question, "parts").find((item) => item.id === ctx.params.partId);
    if (!part) return notFound("That part");
    for (const key of ["label", "prompt", "expected_answer", "order"]) {
      if (ctx.body[key] !== undefined) part[key] = ctx.body[key];
    }
    if (ctx.body.marks !== undefined) part.marks = Number(ctx.body.marks ?? 0).toFixed(2);
    if (ctx.body.answer_kind !== undefined) {
      const kind = String(ctx.body.answer_kind);
      part.answer_kind = kind;
      part.answer_kind_label = ANSWER_KIND_LABELS[kind] ?? capitalise(kind);
    }
    refreshQuestionTotals(question);
    return ok(clone(part));
  },
});

route("/questions/:questionId/parts/:partId/delete/", {
  DELETE: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    const parts = listOf(question, "parts");
    const index = parts.findIndex((item) => item.id === ctx.params.partId);
    if (index === -1) return notFound("That part");
    parts.splice(index, 1);
    if (Array.isArray(question.criteria)) {
      question.criteria = (question.criteria as DemoRecord[]).filter(
        (criterion) => criterion.part !== ctx.params.partId,
      );
    }
    refreshQuestionTotals(question);
    return ok(null, 200, "Deleted.");
  },
});

route("/questions/:questionId/criteria/", {
  GET: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    return ok(clone(listOf(question, "criteria")), 200);
  },
  POST: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    const criteria = listOf(question, "criteria");
    const criterion: DemoRecord = {
      id: freshId(),
      part: ctx.body.part ?? null,
      label: String(ctx.body.label ?? "Criterion"),
      description: String(ctx.body.description ?? ""),
      guidance: String(ctx.body.guidance ?? ""),
      max_marks: Number(ctx.body.max_marks ?? 0).toFixed(2),
      order: Number(ctx.body.order ?? criteria.length + 1),
    };
    criteria.push(criterion);
    refreshQuestionTotals(question);
    return ok(clone(criterion), 201);
  },
});

route("/questions/:questionId/criteria/:criterionId/", {
  PATCH: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    const criterion = listOf(question, "criteria").find(
      (item) => item.id === ctx.params.criterionId,
    );
    if (!criterion) return notFound("That criterion");
    for (const key of ["label", "description", "guidance", "part", "order"]) {
      if (ctx.body[key] !== undefined) criterion[key] = ctx.body[key];
    }
    if (ctx.body.max_marks !== undefined) {
      criterion.max_marks = Number(ctx.body.max_marks ?? 0).toFixed(2);
    }
    return ok(clone(criterion));
  },
});

route("/questions/:questionId/criteria/:criterionId/delete/", {
  DELETE: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    const criteria = listOf(question, "criteria");
    const index = criteria.findIndex((item) => item.id === ctx.params.criterionId);
    if (index === -1) return notFound("That criterion");
    criteria.splice(index, 1);
    refreshQuestionTotals(question);
    return ok(null, 200, "Deleted.");
  },
});

route("/questions/:questionId/files/", {
  POST: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    const files = listOf(question, "files");
    const kind = String(ctx.body.kind ?? "stimulus");
    const record: DemoRecord = {
      id: freshId(),
      part: ctx.body.part ?? null,
      kind,
      kind_label: capitalise(kind),
      title: String(ctx.body.title ?? ctx.body.file ?? "Stimulus"),
      description: String(ctx.body.description ?? ""),
      url: `/media/demo/${String(ctx.body.file ?? "stimulus.pdf")}`,
      original_name: String(ctx.body.file ?? "stimulus.pdf"),
      size_bytes: 0,
      mime_type: "application/octet-stream",
      created_at: new Date().toISOString(),
    };
    files.push(record);
    refreshQuestionTotals(question);
    return ok(clone(record), 201);
  },
});

route("/questions/:questionId/files/:fileId/delete/", {
  DELETE: (ctx) => {
    const question = findRow(ctx, "questions", ctx.params.questionId);
    if (!question) return notFound("That question");
    const files = listOf(question, "files");
    const index = files.findIndex((item) => item.id === ctx.params.fileId);
    if (index === -1) return notFound("That file");
    files.splice(index, 1);
    refreshQuestionTotals(question);
    return ok(null, 200, "Deleted.");
  },
});

/* ---------------------------------------------------------- assessments */

const ASSESSMENT_KIND_LABELS: Record<string, string> = {
  quiz: "Quiz",
  assignment: "Assignment",
  practice: "Practice",
  topic_test: "Topic test",
  continuous_assessment: "Continuous assessment",
  exam: "Exam",
  mock_exam: "Mock exam",
  scenario_based: "Scenario based",
  practical: "Practical",
  revision: "Revision",
};

const ASSESSMENT_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  archived: "Archived",
};

function questionLinkOf(question: DemoRecord, order: number): DemoRecord {
  const parts = Array.isArray(question.parts) ? (question.parts as DemoRecord[]) : [];
  const choices = Array.isArray(question.choices) ? (question.choices as DemoRecord[]) : [];
  return {
    question: question.id,
    text: question.text,
    scenario: question.scenario ?? "",
    scenario_format: question.scenario_format ?? "plain",
    kind: question.kind,
    kind_label: question.kind_label ?? capitalise(String(question.kind ?? "")),
    difficulty: question.difficulty,
    marks: Number(question.total_marks ?? question.default_marks ?? 0),
    parts_marks: parts.reduce((sum, part) => sum + Number(part.marks ?? 0), 0),
    order,
    answer_key: question.answer_key ?? "",
    explanation: question.explanation ?? "",
    choices: choices.map((choice) => ({
      id: choice.id,
      text: choice.text,
      is_correct: choice.is_correct === true,
    })),
    parts,
    criteria: Array.isArray(question.criteria) ? question.criteria : [],
    files: Array.isArray(question.files) ? question.files : [],
  };
}

/** Recomputes counts and marks from the attached question links. */
function refreshAssessmentTotals(assessment: DemoRecord): void {
  const links = listOf(assessment, "questions");
  assessment.question_count = links.length;
  assessment.total_marks = links.reduce((total, link) => total + Number(link.marks ?? 0), 0);
  const targets = Array.isArray(assessment.targets) ? (assessment.targets as DemoRecord[]) : [];
  assessment.targets_count = targets.length;
  const now = Date.now();
  if (assessment.status === "published") {
    const opens = Date.parse(String(assessment.opens_at ?? ""));
    const closes = Date.parse(String(assessment.closes_at ?? ""));
    assessment.window_state =
      Number.isFinite(opens) && opens > now
        ? "upcoming"
        : Number.isFinite(closes) && closes < now
          ? "expired"
          : "open";
  } else {
    assessment.window_state = String(assessment.status ?? "draft");
  }
  assessment.can_attempt = assessment.window_state === "open";
}

function assessmentDefaults(ctx: Ctx, input: DemoRecord): DemoRecord {
  const kind = String(input.kind ?? "quiz");
  const level = String(input.academic_level ?? "s4");
  const now = new Date().toISOString();
  const assessment: DemoRecord = {
    title: String(input.title ?? "Untitled assessment"),
    kind,
    kind_label: ASSESSMENT_KIND_LABELS[kind] ?? capitalise(kind),
    status: "draft",
    status_label: ASSESSMENT_STATUS_LABELS.draft,
    subject: subjectRef(ctx, input.subject),
    topic: topicRef(ctx, input.topic),
    owner: userBriefOf(currentUser(ctx)),
    academic_level: level,
    academic_level_label: levelLabel(ctx, level),
    opens_at: String(input.opens_at ?? now),
    closes_at: String(input.closes_at ?? now),
    duration_minutes:
      input.duration_minutes === undefined || input.duration_minutes === null
        ? null
        : Number(input.duration_minutes),
    pass_mark: Number(input.pass_mark ?? 50),
    max_attempts: Number(input.max_attempts ?? 1),
    question_count: 0,
    total_marks: 0,
    attempt_count: 0,
    targets_count: 0,
    requires_subscription: input.requires_subscription === true,
    show_results_immediately: input.show_results_immediately === true,
    results_visible: false,
    results_published_at: null,
    window_state: "draft",
    my_attempts: 0,
    best_percentage: null,
    active_attempt_id: null,
    can_attempt: false,
    published_at: null,
    description: String(input.description ?? ""),
    instructions: String(input.instructions ?? ""),
    shuffle_questions: input.shuffle_questions === true,
    allow_text_submission: input.allow_text_submission !== false,
    allow_file_submission: input.allow_file_submission !== false,
    allow_image_submission: input.allow_image_submission !== false,
    allowed_file_types: ["pdf", "jpg", "png"],
    max_files: 5,
    max_file_mb: 20,
    paper_requires_cover_page: false,
    resubmission_allowed: false,
    max_resubmissions: 0,
    closed_at: null,
    targets: [],
    files: [],
    questions: [],
    versions: [
      {
        id: freshId(),
        version: 1,
        question_count: 0,
        total_marks: "0.00",
        note: "Initial version",
        created_by_email: currentUser(ctx).email,
        created_at: now,
      },
    ],
  };
  const requested = Array.isArray(input.questions) ? (input.questions as DemoRecord[]) : [];
  const links = listOf(assessment, "questions");
  for (const [index, item] of requested.entries()) {
    const question = findRow(ctx, "questions", String(item.question ?? ""));
    if (!question) continue;
    const link = questionLinkOf(question, Number(item.order ?? index + 1));
    if (item.marks !== undefined) link.marks = Number(item.marks);
    links.push(link);
  }
  refreshAssessmentTotals(assessment);
  return assessment;
}

route("/assessments/", { GET: (ctx) => list(ctx, "assessments") });

route("/assessments/create/", {
  POST: (ctx) => createRow(ctx, "assessments", (input, inner) => assessmentDefaults(inner, input)),
});

route("/assessments/:assessmentId/", {
  GET: (ctx) => showRow(ctx, "assessments", {}, ctx.params.assessmentId),
});

function applyAssessmentEdits(ctx: Ctx, row: DemoRecord): void {
  const input = ctx.body;
  if (input.title !== undefined) row.title = String(input.title ?? "");
  if (input.instructions !== undefined) row.instructions = String(input.instructions ?? "");
  if (input.description !== undefined) row.description = String(input.description ?? "");
  if (input.kind !== undefined) {
    row.kind = String(input.kind);
    row.kind_label = ASSESSMENT_KIND_LABELS[String(row.kind)] ?? capitalise(String(row.kind));
  }
  if (input.subject !== undefined) row.subject = subjectRef(ctx, input.subject);
  if (input.topic !== undefined) row.topic = topicRef(ctx, input.topic);
  if (input.academic_level !== undefined) {
    row.academic_level = String(input.academic_level);
    row.academic_level_label = levelLabel(ctx, String(row.academic_level));
  }
  for (const key of [
    "opens_at",
    "closes_at",
    "pass_mark",
    "max_attempts",
    "duration_minutes",
    "shuffle_questions",
    "show_results_immediately",
    "requires_subscription",
    "allow_text_submission",
    "allow_file_submission",
    "allow_image_submission",
  ]) {
    if (input[key] !== undefined) row[key] = input[key];
  }
  refreshAssessmentTotals(row);
}

route("/assessments/:assessmentId/update/", {
  PATCH: (ctx) =>
    patchRow(
      ctx,
      "assessments",
      { after: (row, inner) => applyAssessmentEdits(inner, row) },
      ctx.params.assessmentId,
    ),
  PUT: (ctx) =>
    patchRow(
      ctx,
      "assessments",
      { after: (row, inner) => applyAssessmentEdits(inner, row) },
      ctx.params.assessmentId,
    ),
});

route("/assessments/:assessmentId/delete/", {
  DELETE: (ctx) => removeRow(ctx, "assessments", ctx.params.assessmentId),
});

function setAssessmentStatus(ctx: Ctx, status: string): DemoResult {
  const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
  if (!assessment) return notFound("That assessment");
  assessment.status = status;
  assessment.status_label = ASSESSMENT_STATUS_LABELS[status] ?? capitalise(status);
  if (status === "published") assessment.published_at = new Date().toISOString();
  if (status === "closed") assessment.closed_at = new Date().toISOString();
  refreshAssessmentTotals(assessment);
  return ok(clone(assessment));
}

route("/assessments/:assessmentId/publish/", {
  POST: (ctx) => setAssessmentStatus(ctx, "published"),
});

route("/assessments/:assessmentId/close/", {
  POST: (ctx) => setAssessmentStatus(ctx, "closed"),
});

route("/assessments/:assessmentId/archive/", {
  POST: (ctx) => setAssessmentStatus(ctx, "archived"),
});

route("/assessments/:assessmentId/publish-results/", {
  POST: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    assessment.results_visible = true;
    assessment.results_published_at = new Date().toISOString();
    return ok(clone(assessment));
  },
});

route("/assessments/:assessmentId/duplicate/", {
  POST: (ctx) => {
    const source = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!source) return notFound("That assessment");
    const copy = clone(source);
    copy.id = freshId();
    copy.title = String(ctx.body.title || `${source.title} (copy)`);
    copy.status = "draft";
    copy.status_label = ASSESSMENT_STATUS_LABELS.draft;
    copy.published_at = null;
    copy.closed_at = null;
    copy.window_state = "draft";
    copy.can_attempt = false;
    copy.attempt_count = 0;
    copy.results_visible = false;
    copy.results_published_at = null;
    const now = new Date().toISOString();
    copy.created_at = now;
    copy.updated_at = now;
    rows(ctx, "assessments").unshift(copy);
    return ok(clone(copy), 201);
  },
});

route("/assessments/:assessmentId/questions/", {
  POST: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const question = findRow(ctx, "questions", String(ctx.body.question ?? ""));
    if (!question) return notFound("That question");
    const links = listOf(assessment, "questions");
    if (links.some((link) => link.question === question.id)) {
      return fail("That question is already on this assessment.", 400);
    }
    const link = questionLinkOf(question, links.length + 1);
    if (ctx.body.marks !== undefined) link.marks = Number(ctx.body.marks);
    links.push(link);
    refreshAssessmentTotals(assessment);
    return ok(clone(assessment), 201);
  },
});

route("/assessments/:assessmentId/questions/:questionId/delete/", {
  DELETE: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const links = listOf(assessment, "questions");
    const remaining = links.filter((link) => link.question !== ctx.params.questionId);
    assessment.questions = remaining.map((link, index) => ({ ...link, order: index + 1 }));
    refreshAssessmentTotals(assessment);
    return ok(clone(assessment));
  },
});

route("/assessments/:assessmentId/targets/", {
  POST: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const targets = listOf(assessment, "targets");
    const studentId = ctx.body.student ? String(ctx.body.student) : null;
    const student = studentId ? findRow(ctx, "users", studentId) : undefined;
    const levelSlug = String(ctx.body.academic_level ?? assessment.academic_level ?? "");
    const onlineClass = ctx.body.online_class ? String(ctx.body.online_class) : null;
    const classRow = onlineClass ? findRow(ctx, "classes", onlineClass) : undefined;
    const target: DemoRecord = {
      id: freshId(),
      student: student
        ? { id: student.id, email: student.email, full_name: student.full_name }
        : null,
      academic_level: studentId ? "" : levelSlug,
      academic_level_label: studentId ? null : levelLabel(ctx, levelSlug),
      online_class: onlineClass,
      online_class_title: classRow ? classRow.title : null,
      due_at: ctx.body.due_at ?? assessment.closes_at ?? null,
      created_at: new Date().toISOString(),
    };
    targets.push(target);
    refreshAssessmentTotals(assessment);
    return ok(clone(target), 201);
  },
});

route("/assessments/:assessmentId/targets/:targetId/delete/", {
  DELETE: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const targets = listOf(assessment, "targets");
    const index = targets.findIndex((item) => item.id === ctx.params.targetId);
    if (index === -1) return notFound("That target");
    targets.splice(index, 1);
    refreshAssessmentTotals(assessment);
    return ok(null, 200, "Deleted.");
  },
});

route("/assessments/:assessmentId/files/", {
  POST: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const files = listOf(assessment, "files");
    const kind = String(ctx.body.kind ?? "attachment");
    const record: DemoRecord = {
      id: freshId(),
      kind,
      kind_label: kind === "brief" ? "Brief" : "Attachment",
      title: String(ctx.body.title ?? ctx.body.file ?? "Document"),
      description: String(ctx.body.description ?? ""),
      url: `/media/demo/${String(ctx.body.file ?? "document.pdf")}`,
      original_name: String(ctx.body.file ?? "document.pdf"),
      size_bytes: 0,
      mime_type: "application/octet-stream",
      created_at: new Date().toISOString(),
    };
    files.push(record);
    return ok(clone(record), 201);
  },
});

route("/assessments/:assessmentId/files/:fileId/delete/", {
  DELETE: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const files = listOf(assessment, "files");
    const index = files.findIndex((item) => item.id === ctx.params.fileId);
    if (index === -1) return notFound("That file");
    files.splice(index, 1);
    return ok(null, 200, "Deleted.");
  },
});

function attemptSummaryOf(attempt: DemoRecord): DemoRecord {
  const files = Array.isArray(attempt.files) ? (attempt.files as DemoRecord[]) : [];
  return {
    id: attempt.id,
    assessment: attempt.assessment,
    student: attempt.student,
    attempt_number: attempt.attempt_number ?? 1,
    status: attempt.status,
    status_label: attempt.status_label ?? ATTEMPT_STATUS_LABELS[String(attempt.status)] ?? "",
    started_at: attempt.started_at,
    expires_at: attempt.expires_at ?? null,
    submitted_at: attempt.submitted_at ?? null,
    graded_at: attempt.graded_at ?? null,
    returned_at: attempt.returned_at ?? null,
    score: attempt.score,
    max_score: attempt.max_score,
    percentage: attempt.percentage,
    passed: attempt.passed === true,
    graded_by: attempt.graded_by ?? null,
    files_count: files.length,
    results_released: attempt.results_released === true,
  };
}

function attemptsForAssessment(ctx: Ctx, assessmentId: string): DemoRecord[] {
  return rows(ctx, "attempts").filter(
    (item) => String((item.assessment as DemoRecord | undefined)?.id ?? "") === assessmentId,
  );
}

route("/assessments/:assessmentId/analytics/", {
  GET: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const attempts = attemptsForAssessment(ctx, String(assessment.id));
    const submitted = attempts.filter((item) => item.status !== "in_progress");
    const marked = attempts.filter(
      (item) => Boolean(item.graded_at) || item.status === "graded" || item.status === "returned",
    );
    const percentages = marked
      .map((item) => Number(item.percentage ?? 0))
      .filter((value) => Number.isFinite(value));
    const average = percentages.length
      ? percentages.reduce((total, value) => total + value, 0) / percentages.length
      : 0;
    const passMark = Number(assessment.pass_mark ?? 50);
    const passed = marked.filter((item) => item.passed === true).length;
    const bands = [
      { band: "0–49%", count: 0 },
      { band: "50–69%", count: 0 },
      { band: "70–89%", count: 0 },
      { band: "90–100%", count: 0 },
    ];
    for (const value of percentages) {
      const index = value >= 90 ? 3 : value >= 70 ? 2 : value >= 50 ? 1 : 0;
      bands[index].count += 1;
    }
    const links = Array.isArray(assessment.questions) ? (assessment.questions as DemoRecord[]) : [];
    const questionStats = links.map((link) => {
      const answers = attempts.flatMap((attempt) =>
        (Array.isArray(attempt.answers) ? (attempt.answers as DemoRecord[]) : []).filter(
          (answer) => String((answer.question as DemoRecord | undefined)?.id ?? "") === link.question,
        ),
      );
      const awarded = answers.map((answer) => Number(answer.awarded_marks ?? 0));
      return {
        question: link.question,
        text: link.text,
        marks: Number(link.marks ?? 0),
        answered: answers.length,
        correct: answers.filter((answer) => answer.is_correct === true).length,
        average_marks: awarded.length
          ? awarded.reduce((total, value) => total + value, 0) / awarded.length
          : 0,
      };
    });
    return ok({
      eligible_students: Math.max(attempts.length, 1),
      students_started: attempts.length,
      students_not_started: 0,
      attempts: attempts.length,
      submitted: submitted.length,
      in_progress: attempts.length - submitted.length,
      awaiting_marking: submitted.filter((item) => MARKING_OPEN_STATUSES.has(String(item.status))).length,
      marked: marked.length,
      passed,
      average_percentage: Number(average.toFixed(2)),
      highest_percentage: percentages.length ? Math.max(...percentages) : 0,
      lowest_percentage: percentages.length ? Math.min(...percentages) : 0,
      pass_rate: marked.length ? Number(((passed / marked.length) * 100).toFixed(2)) : 0,
      score_distribution: bands,
      question_stats: questionStats,
      pass_mark: passMark,
    });
  },
});

route("/assessments/:assessmentId/submissions/", {
  GET: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const rowsForAssessment = attemptsForAssessment(ctx, String(assessment.id)).map(
      attemptSummaryOf,
    );
    const filtered = sortRows(filterRows(rowsForAssessment, ctx.query), ctx.query);
    return ok(paginate(clone(filtered), ctx.query));
  },
});

/* --------------------------------------------------- attempts & results */

function answerReviewFor(ctx: Ctx, question: DemoRecord): DemoRecord {
  const choices = Array.isArray(question.choices) ? (question.choices as DemoRecord[]) : [];
  const kind = String(question.kind ?? "short_answer");
  return {
    id: freshId(),
    question: {
      id: question.id,
      text: question.text,
      scenario: question.scenario ?? "",
      scenario_format: question.scenario_format ?? "plain",
      kind: question.kind,
      marks: Number(question.total_marks ?? question.default_marks ?? 0),
      choices: choices.map((choice) => ({ id: choice.id, text: choice.text })),
      correct_choice_ids: choices.filter((choice) => choice.is_correct === true).map((c) => c.id),
      answer_key: question.answer_key ?? "",
      explanation: question.explanation ?? "",
      parts: Array.isArray(question.parts) ? question.parts : [],
      criteria: Array.isArray(question.criteria) ? question.criteria : [],
      files: Array.isArray(question.files) ? question.files : [],
    },
    text_answer: "",
    awarded_marks: null,
    is_correct: null,
    auto_graded: kind === "multiple_choice" || kind === "true_false",
    feedback: "",
    part_answers: [],
    criterion_marks: [],
  };
}

function studentQuestionOf(answer: DemoRecord, index: number): DemoRecord {
  const question = (answer.question as DemoRecord | undefined) ?? {};
  const choices = Array.isArray(question.choices) ? (question.choices as DemoRecord[]) : [];
  const correctIds = Array.isArray(question.correct_choice_ids)
    ? (question.correct_choice_ids as unknown[]).map(String)
    : [];
  const savedText = String(answer.text_answer ?? "");
  const savedChoiceIds = choices
    .filter(
      (choice) => correctIds.includes(String(choice.id)) === false && savedText && choice.text === savedText,
    )
    .map((choice) => String(choice.id));
  return {
    question: question.id,
    position: index + 1,
    text: question.text,
    scenario: question.scenario ?? "",
    scenario_format: question.scenario_format ?? "plain",
    kind: question.kind,
    marks: Number(question.marks ?? 0),
    choices: choices.map((choice) => ({ id: choice.id, text: choice.text })),
    parts: Array.isArray(question.parts) ? question.parts : [],
    files: Array.isArray(question.files) ? question.files : [],
    saved_choice_ids: savedChoiceIds,
    saved_text: savedText,
    saved_parts: [],
    awarded_marks: answer.awarded_marks == null ? null : Number(answer.awarded_marks),
    is_correct: answer.is_correct ?? null,
    feedback: answer.feedback ?? "",
  };
}

function studentAttemptOf(attempt: DemoRecord): DemoRecord {
  const answers = Array.isArray(attempt.answers) ? (attempt.answers as DemoRecord[]) : [];
  const documents = Array.isArray(attempt.documents) ? (attempt.documents as DemoRecord[]) : [];
  const num = (value: unknown) => (value === null || value === undefined ? null : Number(value));
  return {
    id: attempt.id,
    assessment: attempt.assessment,
    attempt_number: attempt.attempt_number ?? 1,
    status: attempt.status,
    status_label: attempt.status_label ?? ATTEMPT_STATUS_LABELS[String(attempt.status)] ?? "",
    started_at: attempt.started_at,
    expires_at: attempt.expires_at ?? null,
    last_saved_at: attempt.last_saved_at ?? null,
    submitted_at: attempt.submitted_at ?? null,
    graded_at: attempt.graded_at ?? null,
    returned_at: attempt.returned_at ?? null,
    remaining_seconds: null,
    server_now: new Date().toISOString(),
    results_released: attempt.results_released === true,
    score: num(attempt.score),
    max_score: num(attempt.max_score),
    percentage: num(attempt.percentage),
    passed: attempt.passed ?? null,
    feedback: String(attempt.feedback ?? ""),
    questions: answers.map(studentQuestionOf),
    files: Array.isArray(attempt.files) ? attempt.files : [],
    documents,
  };
}

route("/attempts/", {
  GET: (ctx) => {
    const items = rows(ctx, "attempts").map(attemptSummaryOf);
    const filtered = sortRows(filterRows(items, ctx.query), ctx.query);
    return ok(paginate(clone(filtered), ctx.query));
  },
});

route("/attempts/:attemptId/", {
  GET: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const owner = String((attempt.student as DemoRecord | undefined)?.id ?? "");
    return ok(owner === ctx.userId ? studentAttemptOf(attempt) : clone(attempt));
  },
});

route("/attempts/:attemptId/answers/", {
  PATCH: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const submitted = Array.isArray(ctx.body.answers) ? (ctx.body.answers as DemoRecord[]) : [];
    const answers = listOf(attempt, "answers");
    for (const row of submitted) {
      const answer = answers.find(
        (item) => String((item.question as DemoRecord | undefined)?.id ?? "") === String(row.question),
      );
      if (!answer) continue;
      const choices = Array.isArray(row.choices) ? (row.choices as unknown[]).map(String) : [];
      const question = (answer.question as DemoRecord | undefined) ?? {};
      const questionChoices = Array.isArray(question.choices)
        ? (question.choices as DemoRecord[])
        : [];
      const chosen = questionChoices
        .filter((choice) => choices.includes(String(choice.id)))
        .map((choice) => String(choice.text));
      if (row.text_answer !== undefined) {
        answer.text_answer = String(row.text_answer ?? "");
      } else if (chosen.length > 0) {
        answer.text_answer = chosen.join(", ");
      }
    }
    attempt.last_saved_at = new Date().toISOString();
    return ok(studentAttemptOf(attempt));
  },
});

route("/attempts/:attemptId/submit/", {
  POST: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const now = new Date().toISOString();
    attempt.status = "submitted";
    attempt.status_label = ATTEMPT_STATUS_LABELS.submitted;
    attempt.submitted_at = now;
    const answers = listOf(attempt, "answers");
    const score = answers.reduce((total, answer) => total + Number(answer.awarded_marks ?? 0), 0);
    const maxScore = answers.reduce(
      (total, answer) =>
        total + Number((answer.question as DemoRecord | undefined)?.marks ?? 0),
      0,
    );
    attempt.score = score.toFixed(2);
    attempt.max_score = maxScore.toFixed(2);
    attempt.percentage = maxScore > 0 ? ((score / maxScore) * 100).toFixed(2) : "0.00";
    return ok(studentAttemptOf(attempt));
  },
});

route("/attempts/:attemptId/files/", {
  POST: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const files = listOf(attempt, "files");
    const record: DemoRecord = {
      id: freshId(),
      kind: String(ctx.body.kind ?? "answer_page"),
      kind_label: "Answer page",
      url: `/media/demo/${String(ctx.body.file ?? "answer-page.jpg")}`,
      original_name: String(ctx.body.file ?? "answer-page.jpg"),
      size_bytes: 0,
      mime_type: "image/jpeg",
      page_number: files.length + 1,
      rotation: 0,
      width: null,
      height: null,
      caption: String(ctx.body.caption ?? ""),
      answer: null,
      created_at: new Date().toISOString(),
    };
    files.push(record);
    return ok(clone(record), 201);
  },
});

route("/attempts/:attemptId/files/reorder/", {
  PATCH: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const files = listOf(attempt, "files");
    const order = Array.isArray(ctx.body.files) ? (ctx.body.files as unknown[]).map(String) : [];
    const sorted = [...files].sort(
      (left, right) => order.indexOf(String(left.id)) - order.indexOf(String(right.id)),
    );
    sorted.forEach((file, index) => {
      file.page_number = index + 1;
    });
    attempt.files = sorted;
    return ok(clone(sorted));
  },
});

route("/attempts/:attemptId/files/:fileId/delete/", {
  DELETE: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const files = listOf(attempt, "files");
    const index = files.findIndex((item) => item.id === ctx.params.fileId);
    if (index === -1) return notFound("That file");
    files.splice(index, 1);
    return ok(null, 200, "Deleted.");
  },
});

/** Totals a graded attempt from its awarded answer marks. */
function refreshAttemptScore(attempt: DemoRecord): void {
  const answers = listOf(attempt, "answers");
  const score = answers.reduce((total, answer) => total + Number(answer.awarded_marks ?? 0), 0);
  const maxScore = answers.reduce(
    (total, answer) => total + Number((answer.question as DemoRecord | undefined)?.marks ?? 0),
    0,
  );
  const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;
  const passMark = Number((attempt.assessment as DemoRecord | undefined)?.pass_mark ?? 50);
  attempt.score = score.toFixed(2);
  attempt.max_score = maxScore.toFixed(2);
  attempt.percentage = percentage.toFixed(2);
  attempt.passed = percentage >= passMark;
}

route("/attempts/:attemptId/grade/", {
  POST: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const submitted = Array.isArray(ctx.body.answers) ? (ctx.body.answers as DemoRecord[]) : [];
    const answers = listOf(attempt, "answers");
    for (const row of submitted) {
      const answer = answers.find(
        (item) => String((item.question as DemoRecord | undefined)?.id ?? "") === String(row.question),
      );
      if (!answer) continue;
      answer.awarded_marks = Number(row.awarded_marks ?? 0).toFixed(2);
      if (row.feedback !== undefined) answer.feedback = String(row.feedback ?? "");
    }
    refreshAttemptScore(attempt);
    attempt.status = "graded";
    attempt.status_label = ATTEMPT_STATUS_LABELS.graded;
    attempt.graded_at = new Date().toISOString();
    attempt.graded_by = ctx.userId;
    if (ctx.body.feedback !== undefined) attempt.feedback = String(ctx.body.feedback ?? "");
    return ok(clone(attempt));
  },
});

route("/attempts/:attemptId/return/", {
  POST: (ctx) => {
    const attempt = findRow(ctx, "attempts", ctx.params.attemptId);
    if (!attempt) return notFound("That attempt");
    const now = new Date().toISOString();
    attempt.status = "returned";
    attempt.status_label = ATTEMPT_STATUS_LABELS.returned;
    attempt.returned_at = now;
    if (!attempt.graded_at) attempt.graded_at = now;
    attempt.results_released = true;
    if (ctx.body.feedback !== undefined) attempt.feedback = String(ctx.body.feedback ?? "");
    return ok(clone(attempt));
  },
});

route("/results/", {
  GET: (ctx) => {
    const items = rows(ctx, "attempts")
      .filter((item) => item.results_released === true)
      .map(attemptSummaryOf);
    const filtered = sortRows(filterRows(items, ctx.query), ctx.query);
    return ok(paginate(clone(filtered), ctx.query));
  },
});

function attemptBriefOf(assessment: DemoRecord): DemoRecord {
  return {
    id: assessment.id,
    title: assessment.title,
    kind: assessment.kind,
    kind_label: assessment.kind_label,
    subject: assessment.subject,
    pass_mark: assessment.pass_mark,
    opens_at: assessment.opens_at,
    closes_at: assessment.closes_at,
    allow_file_submission: assessment.allow_file_submission === true,
    allow_image_submission: assessment.allow_image_submission === true,
    allow_text_submission: assessment.allow_text_submission !== false,
    allowed_file_types: assessment.allowed_file_types ?? [],
    max_files: assessment.max_files ?? 5,
    max_file_mb: assessment.max_file_mb ?? 20,
    paper_requires_cover_page: assessment.paper_requires_cover_page === true,
  };
}

route("/assessments/:assessmentId/start/", {
  POST: (ctx) => {
    const assessment = findRow(ctx, "assessments", ctx.params.assessmentId);
    if (!assessment) return notFound("That assessment");
    const user = currentUser(ctx);
    const links = listOf(assessment, "questions");
    const answers = links
      .map((link) => findRow(ctx, "questions", String(link.question ?? "")))
      .filter((question): question is DemoRecord => Boolean(question))
      .map((question) => answerReviewFor(ctx, question));
    const now = new Date();
    const duration = assessment.duration_minutes ? Number(assessment.duration_minutes) : null;
    const prior = rows(ctx, "attempts").filter(
      (item) =>
        String((item.assessment as DemoRecord | undefined)?.id ?? "") === String(assessment.id) &&
        String((item.student as DemoRecord | undefined)?.id ?? "") === String(user.id),
    );
    const attempt: DemoRecord = {
      id: freshId(),
      assessment: attemptBriefOf(assessment),
      student: userBriefOf(user),
      attempt_number: prior.length + 1,
      status: "in_progress",
      status_label: ATTEMPT_STATUS_LABELS.in_progress,
      started_at: now.toISOString(),
      expires_at: duration ? new Date(now.getTime() + duration * 60_000).toISOString() : null,
      submitted_at: null,
      graded_at: null,
      returned_at: null,
      score: "0.00",
      max_score: links.reduce((total, link) => total + Number(link.marks ?? 0), 0).toFixed(2),
      percentage: "0.00",
      passed: false,
      graded_by: null,
      results_released: false,
      answers,
      files: [],
      documents: Array.isArray(assessment.files) ? assessment.files : [],
      feedback: "",
      last_saved_at: now.toISOString(),
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };
    rows(ctx, "attempts").unshift(attempt);
    assessment.attempt_count = Number(assessment.attempt_count ?? 0) + 1;
    assessment.my_attempts = prior.length + 1;
    if (assessment.active_attempt_id == null) assessment.active_attempt_id = attempt.id;
    return ok(studentAttemptOf(attempt), 201);
  },
});

route("/assessments/:assessmentId/result/", {
  GET: (ctx) => {
    const attempt = attemptsForAssessment(ctx, ctx.params.assessmentId)
      .filter((item) => item.results_released === true)
      .sort(
        (left, right) =>
          Date.parse(String(right.submitted_at ?? right.started_at)) -
          Date.parse(String(left.submitted_at ?? left.started_at)),
      )[0];
    if (!attempt) return notFound("That result");
    return ok(studentAttemptOf(attempt));
  },
});

/* ------------------------------------------------------------ past papers */

function pastPaperDefaults(ctx: Ctx, input: DemoRecord): DemoRecord {
  const now = new Date().toISOString();
  return {
    exam_title: String(input.exam_title ?? "Untitled paper"),
    year: Number(input.year ?? new Date().getFullYear()),
    paper_label: String(input.paper_label ?? "Paper 1"),
    description: String(input.description ?? ""),
    instructions: String(input.instructions ?? ""),
    subject: subjectRef(ctx, input.subject),
    topic: topicRef(ctx, input.topic),
    owner: userBriefOf(currentUser(ctx)),
    status: "draft",
    status_label: "Draft",
    files_count: 0,
    download_count: 0,
    has_practice: false,
    published_at: null,
    files: [],
    practice_assessment: null,
    created_at: now,
    updated_at: now,
  };
}

route("/past-papers/", { GET: (ctx) => list(ctx, "pastPapers") });

route("/past-papers/create/", {
  POST: (ctx) => createRow(ctx, "pastPapers", (input, inner) => pastPaperDefaults(inner, input)),
});

route("/past-papers/:paperId/", {
  GET: (ctx) => showRow(ctx, "pastPapers", {}, ctx.params.paperId),
});

route("/past-papers/:paperId/update/", {
  PATCH: (ctx) =>
    patchRow(
      ctx,
      "pastPapers",
      {
        after: (row, inner) => {
          const input = inner.body;
          if (input.subject !== undefined) row.subject = subjectRef(inner, input.subject);
          if (input.topic !== undefined) row.topic = topicRef(inner, input.topic);
          if (input.year !== undefined) row.year = Number(input.year);
          if (input.paper_label !== undefined) row.paper_label = String(input.paper_label ?? "");
        },
      },
      ctx.params.paperId,
    ),
});

route("/past-papers/:paperId/publish/", {
  POST: (ctx) => {
    const paper = findRow(ctx, "pastPapers", ctx.params.paperId);
    if (!paper) return notFound("That past paper");
    paper.status = "published";
    paper.status_label = "Published";
    paper.published_at = new Date().toISOString();
    return ok(clone(paper));
  },
});

route("/past-papers/:paperId/delete/", {
  DELETE: (ctx) => removeRow(ctx, "pastPapers", ctx.params.paperId),
});

route("/past-papers/:paperId/files/", {
  POST: (ctx) => {
    const paper = findRow(ctx, "pastPapers", ctx.params.paperId);
    if (!paper) return notFound("That past paper");
    const files = listOf(paper, "files");
    const record: DemoRecord = {
      id: freshId(),
      url: `/media/past-papers/${String(ctx.body.file ?? "paper.pdf")}`,
      is_primary: files.length === 0 || ctx.body.is_primary === true || ctx.body.is_primary === "true",
      original_name: String(ctx.body.file ?? "paper.pdf"),
      size_bytes: 0,
      mime_type: "application/pdf",
      created_at: new Date().toISOString(),
    };
    files.push(record);
    paper.files_count = files.length;
    paper.download_count = Number(paper.download_count ?? 0);
    return ok({ id: record.id }, 201);
  },
});

route("/past-papers/:paperId/practice/", {
  POST: (ctx) => {
    const paper = findRow(ctx, "pastPapers", ctx.params.paperId);
    if (!paper) return notFound("That past paper");
    const requested = Array.isArray(ctx.body.questions) ? (ctx.body.questions as DemoRecord[]) : [];
    const links: DemoRecord[] = [];
    requested.forEach((item, index) => {
      const question = findRow(ctx, "questions", String(item.question ?? ""));
      if (question) {
        const link = questionLinkOf(question, index + 1);
        if (item.marks !== undefined) link.marks = Number(item.marks);
        links.push(link);
      }
    });
    if (links.length === 0) return fail("Select at least one question for the practice set.", 400);
    const now = new Date().toISOString();
    const practice: DemoRecord = assessmentDefaults(ctx, {
      title: `${paper.exam_title} — practice`,
      kind: "practice",
      subject: (paper.subject as DemoRecord | undefined)?.id ?? "",
      topic: (paper.topic as DemoRecord | undefined)?.id ?? null,
      opens_at: now,
      closes_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      duration_minutes: ctx.body.duration_minutes ?? null,
      pass_mark: 50,
      max_attempts: 2,
      instructions: "Practice set generated from the past paper.",
    });
    practice.questions = links;
    practice.id = freshId();
    practice.status = "published";
    practice.status_label = ASSESSMENT_STATUS_LABELS.published;
    practice.published_at = now;
    practice.results_visible = true;
    practice.results_published_at = now;
    refreshAssessmentTotals(practice);
    rows(ctx, "assessments").unshift(practice);
    paper.has_practice = true;
    paper.practice_assessment = {
      id: practice.id,
      title: practice.title,
      status: practice.status,
    };
    return ok(clone(practice), 201);
  },
});

/* ----------------------------------------------------------- timetables */

const TIMETABLE_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

function nameInitialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function timetablePerson(user: DemoRecord): DemoRecord {
  const name = String(user.full_name ?? user.email ?? "Demo user");
  return {
    id: user.id,
    full_name: name,
    email: user.email ?? null,
    initials: nameInitialsOf(name),
  };
}

function levelBriefOf(ctx: Ctx, slug: string): DemoRecord {
  const level = rows(ctx, "levels").find((item) => item.slug === slug || item.id === slug);
  return {
    id: level ? level.id : slug,
    name: level ? String(level.name) : capitalise(slug),
    slug: level ? String(level.slug ?? slug) : slug,
  };
}

function termBriefOf(term: DemoRecord | undefined): DemoRecord | null {
  if (!term) return null;
  return {
    id: term.id,
    name: term.name,
    start_date: term.start_date,
    end_date: term.end_date,
    is_current: term.is_current === true,
  };
}

function slotBriefOf(slot: DemoRecord | undefined): DemoRecord | null {
  if (!slot) return null;
  return {
    id: slot.id,
    label: slot.label,
    kind: slot.kind,
    start_time: slot.start_time,
    end_time: slot.end_time,
  };
}

function classroomBriefOf(room: DemoRecord | undefined): DemoRecord | null {
  if (!room) return null;
  return { id: room.id, name: room.name, building: room.building ?? "" };
}

function teacherRow(ctx: Ctx): DemoRecord {
  const users = rows(ctx, "users");
  return (
    users.find((user) => roleSlugsOf(user).includes("tutor")) ??
    users[0] ?? { id: ctx.userId, full_name: "Demo Tutor", email: "tutor@demo.local" }
  );
}

/** Seeds the timetable configuration the first time any timetable route runs. */
function ensureTimetableSeed(ctx: Ctx): void {
  const existing = ctx.store.collections.teachingDays;
  if (existing && existing.length > 0) return;
  const now = new Date().toISOString();
  const year = new Date().getFullYear();

  const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  ctx.store.collections.teachingDays = WEEKDAYS.map((label, weekday) => ({
    id: demoId(2000 + weekday),
    weekday,
    label,
    is_active: weekday < 5,
    order: weekday + 1,
  }));

  ctx.store.collections.terms = [
    {
      id: demoId(2011),
      name: `Term 1 ${year}`,
      start_date: `${year}-02-02`,
      end_date: `${year}-05-01`,
      is_current: true,
      timetable_count: 1,
    },
    {
      id: demoId(2012),
      name: `Term 3 ${year - 1}`,
      start_date: `${year - 1}-09-01`,
      end_date: `${year - 1}-12-05`,
      is_current: false,
      timetable_count: 0,
    },
  ];

  const SLOT_DEFS = [
    { label: "Lesson 1", kind: "lesson", start: "08:00", end: "08:40" },
    { label: "Lesson 2", kind: "lesson", start: "08:40", end: "09:20" },
    { label: "Morning break", kind: "break", start: "09:20", end: "09:40" },
    { label: "Lesson 3", kind: "lesson", start: "09:40", end: "10:20" },
    { label: "Lunch", kind: "lunch", start: "12:40", end: "13:20" },
    { label: "Lesson 4", kind: "lesson", start: "13:20", end: "14:00" },
  ];
  ctx.store.collections.timeSlots = SLOT_DEFS.map((slot, index) => ({
    id: demoId(2021 + index),
    label: slot.label,
    kind: slot.kind,
    start_time: slot.start,
    end_time: slot.end,
    order: index + 1,
    is_active: true,
    created_at: now,
  }));

  ctx.store.collections.classrooms = [
    { id: demoId(2031), name: "Room A1", capacity: 40, building: "Main block", is_active: true, created_at: now },
    { id: demoId(2032), name: "Room B2", capacity: 36, building: "Main block", is_active: true, created_at: now },
    { id: demoId(2033), name: "Science Lab", capacity: 30, building: "Science block", is_active: true, created_at: now },
  ];
}

function ensureTimetableSchedule(ctx: Ctx): void {
  const existing = ctx.store.collections.classSubjects;
  if (existing && existing.length > 0) return;
  const now = new Date().toISOString();
  const subjects = rows(ctx, "subjects");
  const subjectOf = (code: string) =>
    subjects.find((item) => item.code === code) ?? subjects[0] ?? { id: code, name: code, code };
  const levelOf = (slug: string) => levelBriefOf(ctx, slug);
  const subjectBriefFor = (code: string) => {
    const subject = subjectOf(code);
    return { id: subject.id, name: subject.name, code: subject.code ?? code };
  };
  const teacher = timetablePerson(teacherRow(ctx));

  ctx.store.collections.classSubjects = [
    { id: demoId(2041), level: levelOf("s4"), subject: subjectBriefFor("MTH"), weekly_periods: 5, is_active: true, created_at: now },
    { id: demoId(2042), level: levelOf("s4"), subject: subjectBriefFor("PHY"), weekly_periods: 4, is_active: true, created_at: now },
    { id: demoId(2043), level: levelOf("s3"), subject: subjectBriefFor("BIO"), weekly_periods: 3, is_active: true, created_at: now },
  ];

  ctx.store.collections.teachingAssignments = [
    { id: demoId(2051), level: levelOf("s4"), subject: subjectBriefFor("MTH"), teacher, is_active: true, created_at: now },
    { id: demoId(2052), level: levelOf("s4"), subject: subjectBriefFor("PHY"), teacher, is_active: true, created_at: now },
    { id: demoId(2053), level: levelOf("s3"), subject: subjectBriefFor("BIO"), teacher, is_active: true, created_at: now },
  ];

  const term = termBriefOf(rows(ctx, "terms").find((item) => item.is_current === true));
  const slots = rows(ctx, "timeSlots");
  const rooms = rows(ctx, "classrooms");
  const entry = (
    n: number,
    code: string,
    levelSlug: string,
    weekday: number,
    slotIndex: number,
    roomIndex: number,
    lessonType = "regular",
  ): DemoRecord => {
    const slot = slots[slotIndex];
    return {
      id: demoId(n),
      level: levelOf(levelSlug),
      subject: subjectBriefFor(code),
      teacher,
      classroom: classroomBriefOf(rooms[roomIndex]),
      day_of_week: weekday,
      day_label: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][weekday],
      time_slot: slotBriefOf(slot),
      start_time: slot ? slot.start_time : "08:00",
      end_time: slot ? slot.end_time : "08:40",
      lesson_type: lessonType,
      notes: "",
      created_at: now,
    };
  };
  const entries = [
    entry(2061, "MTH", "s4", 0, 0, 0),
    entry(2062, "PHY", "s4", 0, 1, 2, "practical"),
    entry(2063, "MTH", "s4", 1, 3, 0),
    entry(2064, "BIO", "s3", 2, 0, 1),
    entry(2065, "PHY", "s4", 3, 5, 2),
    entry(2066, "MTH", "s4", 4, 2 + 1, 0),
  ];
  const publishedAt = now;
  ctx.store.collections.timetables = [
    {
      id: demoId(2071),
      display_name: `${term ? term.name : "Term"} · Main timetable`,
      name: "Main timetable",
      term: term ?? { id: "", name: "Term", start_date: "", end_date: "", is_current: true },
      status: "published",
      status_label: TIMETABLE_STATUS_LABELS.published,
      version: 1,
      entries_count: entries.length,
      published_at: publishedAt,
      published_by: teacher,
      supersedes: null,
      changes_count: 1,
      notes: "Baseline weekly grid for the current term.",
      entries,
      created_at: now,
      updated_at: now,
    },
  ];
  ctx.store.collections.timetableChanges = [
    {
      id: demoId(2081),
      timetable: demoId(2071),
      entry: demoId(2062),
      entry_level: "s4",
      entry_subject: "Physics",
      date: `${new Date().getFullYear()}-02-10`,
      kind: "room_changed",
      kind_label: "Room changed",
      substitute_teacher: null,
      replacement_classroom: classroomBriefOf(rooms[1]),
      note: "Science lab booked for a practical.",
      created_at: now,
    },
  ];
}

function timetableReady(ctx: Ctx): void {
  ensureTimetableSeed(ctx);
  ensureTimetableSchedule(ctx);
}

route("/timetables/options/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const terms = rows(ctx, "terms").map(termBriefOf);
    const slots = rows(ctx, "timeSlots")
      .filter((slot) => slot.is_active !== false)
      .map((slot) => ({
        id: slot.id,
        label: slot.label,
        kind: slot.kind,
        start_time: slot.start_time,
        end_time: slot.end_time,
        order: slot.order,
      }));
    const classrooms = rows(ctx, "classrooms")
      .filter((room) => room.is_active !== false)
      .map((room) => ({
        id: room.id,
        name: room.name,
        building: room.building ?? "",
        capacity: room.capacity ?? null,
      }));
    const levels = rows(ctx, "levels").map((level) => ({
      id: level.id,
      name: level.name,
      slug: level.slug ?? level.id,
    }));
    const subjects = rows(ctx, "subjects").map((subject) => ({
      id: subject.id,
      name: subject.name,
      code: subject.code ?? "",
    }));
    const teachers = rows(ctx, "users")
      .filter((user) => roleSlugsOf(user).includes("tutor"))
      .map(timetablePerson);
    return ok({
      current_term: terms.find((term) => term?.is_current === true) ?? terms[0] ?? null,
      terms,
      teaching_days: clone(rows(ctx, "teachingDays")),
      time_slots: slots,
      classrooms,
      levels,
      subjects,
      teachers,
      lesson_types: [
        { value: "regular", label: "Regular" },
        { value: "practical", label: "Practical" },
        { value: "double", label: "Double" },
        { value: "remedial", label: "Remedial" },
      ],
      change_kinds: [
        { value: "cancelled", label: "Cancelled" },
        { value: "substituted", label: "Substituted" },
        { value: "room_changed", label: "Room changed" },
      ],
      weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
        (label, value) => ({ value, label }),
      ),
    });
  },
});

route("/timetables/teaching-days/", {
  GET: (ctx) => {
    timetableReady(ctx);
    return ok(clone(sortRows(rows(ctx, "teachingDays"), ctx.query)));
  },
});

route("/timetables/teaching-days/:dayId/update/", {
  PATCH: (ctx) => {
    timetableReady(ctx);
    const day = findRow(ctx, "teachingDays", ctx.params.dayId);
    if (!day) return notFound("That teaching day");
    if (ctx.body.is_active !== undefined) day.is_active = ctx.body.is_active === true;
    if (ctx.body.order !== undefined) day.order = Number(ctx.body.order);
    return ok(clone(day));
  },
});

route("/timetables/terms/", {
  GET: (ctx) => {
    timetableReady(ctx);
    return ok(clone(sortRows(rows(ctx, "terms"), ctx.query)));
  },
});

route("/timetables/terms/create/", {
  POST: (ctx) => {
    timetableReady(ctx);
    const terms = rows(ctx, "terms");
    const term: DemoRecord = {
      id: freshId(),
      name: String(ctx.body.name ?? "New term"),
      start_date: String(ctx.body.start_date ?? ""),
      end_date: String(ctx.body.end_date ?? ""),
      is_current: ctx.body.is_current === true,
      timetable_count: 0,
    };
    if (term.is_current) terms.forEach((item) => (item.is_current = false));
    terms.push(term);
    return ok(clone(term), 201);
  },
});

route("/timetables/terms/:termId/update/", {
  PATCH: (ctx) => {
    timetableReady(ctx);
    const term = findRow(ctx, "terms", ctx.params.termId);
    if (!term) return notFound("That term");
    for (const key of ["name", "start_date", "end_date"]) {
      if (ctx.body[key] !== undefined) term[key] = ctx.body[key];
    }
    if (ctx.body.is_current !== undefined) {
      term.is_current = ctx.body.is_current === true;
      if (term.is_current) {
        rows(ctx, "terms").forEach((item) => {
          if (item.id !== term.id) item.is_current = false;
        });
      }
    }
    return ok(clone(term));
  },
});

route("/timetables/terms/:termId/delete/", {
  DELETE: (ctx) => {
    timetableReady(ctx);
    return removeRow(ctx, "terms", ctx.params.termId);
  },
});

route("/timetables/time-slots/", {
  GET: (ctx) => {
    timetableReady(ctx);
    return ok(clone(sortRows(rows(ctx, "timeSlots"), ctx.query)));
  },
});

route("/timetables/time-slots/create/", {
  POST: (ctx) => {
    timetableReady(ctx);
    const slots = rows(ctx, "timeSlots");
    const slot: DemoRecord = {
      id: freshId(),
      label: String(ctx.body.label ?? "New slot"),
      kind: String(ctx.body.kind ?? "lesson"),
      start_time: String(ctx.body.start_time ?? "08:00"),
      end_time: String(ctx.body.end_time ?? "08:40"),
      order: Number(ctx.body.order ?? slots.length + 1),
      is_active: ctx.body.is_active !== false,
      created_at: new Date().toISOString(),
    };
    slots.push(slot);
    return ok(clone(slot), 201);
  },
});

route("/timetables/time-slots/:slotId/update/", {
  PATCH: (ctx) => {
    timetableReady(ctx);
    const slot = findRow(ctx, "timeSlots", ctx.params.slotId);
    if (!slot) return notFound("That time slot");
    for (const key of ["label", "kind", "start_time", "end_time", "order", "is_active"]) {
      if (ctx.body[key] !== undefined) slot[key] = ctx.body[key];
    }
    return ok(clone(slot));
  },
});

route("/timetables/time-slots/:slotId/delete/", {
  DELETE: (ctx) => {
    timetableReady(ctx);
    return removeRow(ctx, "timeSlots", ctx.params.slotId);
  },
});

route("/timetables/classrooms/", {
  GET: (ctx) => {
    timetableReady(ctx);
    return list(ctx, "classrooms");
  },
});

route("/timetables/classrooms/create/", {
  POST: (ctx) => {
    timetableReady(ctx);
    return createRow(ctx, "classrooms", (input) => ({
      name: String(input.name ?? "New classroom"),
      capacity: input.capacity === undefined || input.capacity === null ? null : Number(input.capacity),
      building: String(input.building ?? ""),
      is_active: input.is_active !== false,
    }));
  },
});

route("/timetables/classrooms/:roomId/update/", {
  PATCH: (ctx) => {
    timetableReady(ctx);
    return patchRow(ctx, "classrooms", {}, ctx.params.roomId);
  },
});

route("/timetables/classrooms/:roomId/delete/", {
  DELETE: (ctx) => {
    timetableReady(ctx);
    return removeRow(ctx, "classrooms", ctx.params.roomId);
  },
});

function levelById(ctx: Ctx, id: unknown): DemoRecord {
  const key = String(id ?? "");
  const level = rows(ctx, "levels").find((item) => item.id === key || item.slug === key);
  return level
    ? { id: level.id, name: level.name, slug: level.slug ?? key }
    : { id: key, name: capitalise(key), slug: key };
}

function subjectById(ctx: Ctx, id: unknown): DemoRecord {
  const key = String(id ?? "");
  const subject = rows(ctx, "subjects").find(
    (item) => item.id === key || item.code === key || item.slug === key,
  );
  return subject
    ? { id: subject.id, name: subject.name, code: subject.code ?? "" }
    : { id: key, name: key || "Subject", code: "" };
}

function personById(ctx: Ctx, id: unknown): DemoRecord {
  const key = String(id ?? "");
  const user = rows(ctx, "users").find((item) => item.id === key);
  return timetablePerson(user ?? teacherRow(ctx));
}

route("/timetables/class-subjects/", {
  GET: (ctx) => {
    timetableReady(ctx);
    return list(ctx, "classSubjects");
  },
});

route("/timetables/class-subjects/create/", {
  POST: (ctx) => {
    timetableReady(ctx);
    return createRow(ctx, "classSubjects", (input, inner) => ({
      level: levelById(inner, input.level),
      subject: subjectById(inner, input.subject),
      weekly_periods: Number(input.weekly_periods ?? 1),
      is_active: input.is_active !== false,
    }));
  },
});

route("/timetables/class-subjects/:subjectId/update/", {
  PATCH: (ctx) => {
    timetableReady(ctx);
    const row = findRow(ctx, "classSubjects", ctx.params.subjectId);
    if (!row) return notFound("That class subject");
    if (ctx.body.weekly_periods !== undefined) row.weekly_periods = Number(ctx.body.weekly_periods);
    if (ctx.body.is_active !== undefined) row.is_active = ctx.body.is_active === true;
    return ok(clone(row));
  },
});

route("/timetables/class-subjects/:subjectId/delete/", {
  DELETE: (ctx) => {
    timetableReady(ctx);
    return removeRow(ctx, "classSubjects", ctx.params.subjectId);
  },
});

route("/timetables/teaching-assignments/", {
  GET: (ctx) => {
    timetableReady(ctx);
    return list(ctx, "teachingAssignments");
  },
});

route("/timetables/teaching-assignments/create/", {
  POST: (ctx) => {
    timetableReady(ctx);
    return createRow(ctx, "teachingAssignments", (input, inner) => ({
      level: levelById(inner, input.level),
      subject: subjectById(inner, input.subject),
      teacher: personById(inner, input.teacher),
      is_active: input.is_active !== false,
    }));
  },
});

route("/timetables/teaching-assignments/:assignmentId/update/", {
  PATCH: (ctx) => {
    timetableReady(ctx);
    const row = findRow(ctx, "teachingAssignments", ctx.params.assignmentId);
    if (!row) return notFound("That assignment");
    if (ctx.body.teacher !== undefined) row.teacher = personById(ctx, ctx.body.teacher);
    if (ctx.body.is_active !== undefined) row.is_active = ctx.body.is_active === true;
    return ok(clone(row));
  },
});

route("/timetables/teaching-assignments/:assignmentId/delete/", {
  DELETE: (ctx) => {
    timetableReady(ctx);
    return removeRow(ctx, "teachingAssignments", ctx.params.assignmentId);
  },
});

function timetableEntries(row: DemoRecord): DemoRecord[] {
  return listOf(row, "entries");
}

function timetableSummaryOf(row: DemoRecord): DemoRecord {
  const { entries: _entries, notes: _notes, published_by: _by, supersedes: _supersedes, ...rest } =
    clone(row);
  return { ...rest, entries_count: timetableEntries(row).length };
}

function timetableDetailOf(row: DemoRecord): DemoRecord {
  const detail = clone(row);
  const entries = clone(timetableEntries(row));
  detail.entries = entries;
  detail.entries_count = entries.length;
  return detail;
}

const WEEKDAY_LABELS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function gridEntryOf(entry: DemoRecord): DemoRecord {
  const slot = entry.time_slot as DemoRecord | null;
  const lessonType = String(entry.lesson_type ?? "regular");
  return {
    id: entry.id,
    day_of_week: Number(entry.day_of_week ?? 0),
    day_label: entry.day_label ?? WEEKDAY_LABELS[Number(entry.day_of_week ?? 0)] ?? "Monday",
    date: null,
    start_time: entry.start_time,
    end_time: entry.end_time,
    level: entry.level,
    subject: entry.subject,
    teacher: entry.teacher,
    classroom: entry.classroom ?? null,
    time_slot: slot ? { id: slot.id, label: slot.label, kind: slot.kind } : null,
    lesson_type: lessonType,
    lesson_type_label: capitalise(lessonType),
    notes: String(entry.notes ?? ""),
    status: "scheduled",
    change: null,
  };
}

/** One weekly grid payload shared by builder preview, class and personal views. */
function buildGrid(ctx: Ctx, timetable: DemoRecord | undefined, entries: DemoRecord[]): DemoRecord {
  const days = rows(ctx, "teachingDays")
    .filter((day) => day.is_active !== false)
    .sort((left, right) => Number(left.order ?? 0) - Number(right.order ?? 0))
    .map((day) => ({
      weekday: day.weekday,
      label: day.label,
      short_label: String(day.label ?? "").slice(0, 3),
      order: day.order,
    }));
  const slots = rows(ctx, "timeSlots")
    .filter((slot) => slot.is_active !== false)
    .sort((left, right) => Number(left.order ?? 0) - Number(right.order ?? 0))
    .map((slot) => ({
      id: slot.id,
      label: slot.label,
      kind: slot.kind,
      start_time: slot.start_time,
      end_time: slot.end_time,
      order: slot.order,
    }));
  const term = (timetable?.term as DemoRecord | undefined) ?? {};
  return {
    timetable: timetable
      ? {
          id: timetable.id,
          display_name: timetable.display_name,
          version: timetable.version ?? 1,
          status: timetable.status,
          published_at: timetable.published_at ?? null,
          term: { id: term.id ?? "", name: term.name ?? "" },
        }
      : null,
    days,
    slots,
    entries: entries.map(gridEntryOf),
    filtered_by_subscription: false,
    reason: timetable ? "" : "No published timetable yet.",
    generated_at: new Date().toISOString(),
  };
}

route("/timetables/", {
  GET: (ctx) => {
    timetableReady(ctx);
    return list(ctx, "timetables", { map: timetableSummaryOf });
  },
});

route("/timetables/create/", {
  POST: (ctx) => {
    timetableReady(ctx);
    const terms = rows(ctx, "terms");
    const term =
      terms.find((item) => item.id === ctx.body.term) ??
      terms.find((item) => item.is_current === true) ??
      terms[0];
    const name = String(ctx.body.name ?? "New timetable");
    const now = new Date().toISOString();
    const created: DemoRecord = {
      id: freshId(),
      display_name: `${term ? term.name : "Term"} · ${name}`,
      name,
      term: termBriefOf(term) ?? { id: "", name: "Term", start_date: "", end_date: "", is_current: true },
      status: "draft",
      status_label: TIMETABLE_STATUS_LABELS.draft,
      version: 1,
      entries_count: 0,
      published_at: null,
      published_by: null,
      supersedes: null,
      changes_count: 0,
      notes: String(ctx.body.notes ?? ""),
      entries: [],
      created_at: now,
      updated_at: now,
    };
    rows(ctx, "timetables").unshift(created);
    return ok(timetableDetailOf(created), 201);
  },
});

function publishedTimetable(ctx: Ctx): DemoRecord | undefined {
  return (
    rows(ctx, "timetables").find((item) => item.status === "published") ??
    rows(ctx, "timetables")[0]
  );
}

/** Entries visible to the signed-in user: their lessons or their level's grid. */
function personalEntries(ctx: Ctx, timetable: DemoRecord): DemoRecord[] {
  const entries = timetableEntries(timetable);
  const roles = roleSlugs(ctx);
  if (roles.includes("tutor")) {
    return entries.filter(
      (entry) => String((entry.teacher as DemoRecord | undefined)?.id ?? "") === ctx.userId,
    );
  }
  const profile = ctx.store.singles.studentProfile as DemoRecord | undefined;
  const level = String(profile?.academic_level ?? "");
  if (!level) return entries;
  return entries.filter((entry) => {
    const entryLevel = entry.level as DemoRecord | undefined;
    return String(entryLevel?.slug ?? entryLevel?.id ?? "") === level;
  });
}

const isoDate = (date: Date): string => date.toISOString().slice(0, 10);

const weekdayOf = (date: Date): number => (date.getDay() + 6) % 7;

route("/timetables/me/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const timetable = publishedTimetable(ctx);
    const entries = timetable ? personalEntries(ctx, timetable) : [];
    const grid = buildGrid(ctx, timetable, entries);
    return ok({ ...grid, person: timetablePerson(currentUser(ctx)), level: null });
  },
});

route("/timetables/me/today/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const timetable = publishedTimetable(ctx);
    const entries = timetable ? personalEntries(ctx, timetable) : [];
    const today = new Date();
    const weekday = weekdayOf(today);
    const day = rows(ctx, "teachingDays").find((item) => item.weekday === weekday);
    return ok({
      date: isoDate(today),
      weekday,
      day_label: WEEKDAY_LABELS[weekday] ?? "Monday",
      is_school_day: day ? day.is_active !== false : weekday < 5,
      lessons: entries.filter((entry) => Number(entry.day_of_week) === weekday).map(gridEntryOf),
      timetable: timetable
        ? {
            id: timetable.id,
            display_name: timetable.display_name,
            version: timetable.version ?? 1,
            status: timetable.status,
            published_at: timetable.published_at ?? null,
            term: {
              id: (timetable.term as DemoRecord | undefined)?.id ?? "",
              name: (timetable.term as DemoRecord | undefined)?.name ?? "",
            },
          }
        : null,
      reason: timetable ? "" : "No published timetable yet.",
    });
  },
});

route("/timetables/me/upcoming/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const timetable = publishedTimetable(ctx);
    const entries = timetable ? personalEntries(ctx, timetable) : [];
    const start = new Date();
    const days: DemoRecord[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const date = new Date(start.getTime() + offset * 86_400_000);
      const weekday = weekdayOf(date);
      const day = rows(ctx, "teachingDays").find((item) => item.weekday === weekday);
      days.push({
        date: isoDate(date),
        weekday,
        day_label: WEEKDAY_LABELS[weekday] ?? "Monday",
        is_school_day: day ? day.is_active !== false : weekday < 5,
        lessons: entries
          .filter((entry) => Number(entry.day_of_week) === weekday)
          .map(gridEntryOf),
      });
    }
    return ok({
      from: isoDate(start),
      to: isoDate(new Date(start.getTime() + 6 * 86_400_000)),
      days,
      timetable: timetable
        ? {
            id: timetable.id,
            display_name: timetable.display_name,
            version: timetable.version ?? 1,
            status: timetable.status,
            published_at: timetable.published_at ?? null,
            term: {
              id: (timetable.term as DemoRecord | undefined)?.id ?? "",
              name: (timetable.term as DemoRecord | undefined)?.name ?? "",
            },
          }
        : null,
      reason: timetable ? "" : "No published timetable yet.",
    });
  },
});

route("/timetables/class/:levelId/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const timetable = publishedTimetable(ctx);
    const levelKey = ctx.params.levelId;
    const level = levelById(ctx, levelKey);
    const entries = (timetable ? timetableEntries(timetable) : []).filter((entry) => {
      const entryLevel = entry.level as DemoRecord | undefined;
      return (
        String(entryLevel?.id ?? "") === String(level.id) ||
        String(entryLevel?.slug ?? "") === levelKey
      );
    });
    const grid = buildGrid(ctx, timetable, entries);
    return ok({ ...grid, level });
  },
});

function timetableOf(ctx: Ctx): DemoRecord | undefined {
  return findRow(ctx, "timetables", ctx.params.timetableId);
}

route("/timetables/:timetableId/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    return ok(timetableDetailOf(row));
  },
});

route("/timetables/:timetableId/update/", {
  PATCH: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    if (ctx.body.name !== undefined) {
      row.name = String(ctx.body.name ?? "");
      row.display_name = `${(row.term as DemoRecord | undefined)?.name ?? "Term"} · ${row.name}`;
    }
    if (ctx.body.notes !== undefined) row.notes = String(ctx.body.notes ?? "");
    row.updated_at = new Date().toISOString();
    return ok(timetableDetailOf(row));
  },
});

route("/timetables/:timetableId/delete/", {
  DELETE: (ctx) => {
    timetableReady(ctx);
    return removeRow(ctx, "timetables", ctx.params.timetableId);
  },
});

function setTimetableStatus(ctx: Ctx, status: string): DemoResult {
  const row = timetableOf(ctx);
  if (!row) return notFound("That timetable");
  row.status = status;
  row.status_label = TIMETABLE_STATUS_LABELS[status] ?? capitalise(status);
  if (status === "published") {
    row.published_at = new Date().toISOString();
    row.published_by = timetablePerson(currentUser(ctx));
  }
  row.updated_at = new Date().toISOString();
  return ok(timetableDetailOf(row));
}

route("/timetables/:timetableId/publish/", {
  POST: (ctx) => {
    timetableReady(ctx);
    return setTimetableStatus(ctx, "published");
  },
});

route("/timetables/:timetableId/archive/", {
  POST: (ctx) => {
    timetableReady(ctx);
    return setTimetableStatus(ctx, "archived");
  },
});

route("/timetables/:timetableId/draft/", {
  POST: (ctx) => {
    timetableReady(ctx);
    const source = timetableOf(ctx);
    if (!source) return notFound("That timetable");
    const copy = clone(source);
    copy.id = freshId();
    copy.version = Number(source.version ?? 1) + 1;
    copy.status = "draft";
    copy.status_label = TIMETABLE_STATUS_LABELS.draft;
    copy.published_at = null;
    copy.published_by = null;
    copy.supersedes = {
      id: source.id,
      display_name: source.display_name,
      version: source.version ?? 1,
      status: source.status,
      published_at: source.published_at ?? null,
    };
    const now = new Date().toISOString();
    copy.created_at = now;
    copy.updated_at = now;
    copy.changes_count = 0;
    rows(ctx, "timetables").unshift(copy);
    return ok(timetableDetailOf(copy), 201);
  },
});

route("/timetables/:timetableId/preview/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const grid = buildGrid(ctx, row, timetableEntries(row));
    const conflicts: Record<string, string[]> = {};
    return ok({ ...grid, conflicts });
  },
});

route("/timetables/:timetableId/validate/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const entries = timetableEntries(row);
    const conflicts: Record<string, string[]> = {};
    const seen = new Map<string, DemoRecord>();
    for (const entry of entries) {
      const key = `${entry.day_of_week}:${(entry.time_slot as DemoRecord | undefined)?.id ?? entry.start_time}`;
      const clash = seen.get(key);
      if (clash) {
        const message = `Clash between ${(clash.subject as DemoRecord | undefined)?.name ?? "a lesson"} and ${(entry.subject as DemoRecord | undefined)?.name ?? "a lesson"}.`;
        conflicts[String(clash.id)] = [...(conflicts[String(clash.id)] ?? []), message];
        conflicts[String(entry.id)] = [...(conflicts[String(entry.id)] ?? []), message];
      } else {
        seen.set(key, entry);
      }
    }
    return ok({ valid: Object.keys(conflicts).length === 0, conflicts });
  },
});

route("/timetables/:timetableId/versions/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const termId = String((row.term as DemoRecord | undefined)?.id ?? "");
    const versions = rows(ctx, "timetables")
      .filter((item) => String((item.term as DemoRecord | undefined)?.id ?? "") === termId)
      .map(timetableSummaryOf);
    return ok(clone(versions.length ? versions : [timetableSummaryOf(row)]));
  },
});

function timetableChanges(ctx: Ctx, timetableId: string): DemoRecord[] {
  return rows(ctx, "timetableChanges").filter(
    (change) => String(change.timetable ?? "") === timetableId,
  );
}

route("/timetables/:timetableId/changes/", {
  GET: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const changes = timetableChanges(ctx, String(row.id)).map((change) => {
      const { timetable: _timetable, kind_label: _label, ...rest } = clone(change);
      return rest;
    });
    const filtered = sortRows(filterRows(changes, ctx.query), ctx.query);
    return ok(paginate(filtered, ctx.query));
  },
});

route("/timetables/:timetableId/changes/create/", {
  POST: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const entry = timetableEntries(row).find((item) => item.id === ctx.body.entry);
    if (!entry) return notFound("That entry");
    const kind = String(ctx.body.kind ?? "cancelled");
    const rooms = rows(ctx, "classrooms");
    const substitute = ctx.body.substitute_teacher
      ? personById(ctx, ctx.body.substitute_teacher)
      : null;
    const replacement = ctx.body.replacement_classroom
      ? classroomBriefOf(rooms.find((room) => room.id === ctx.body.replacement_classroom))
      : null;
    const change: DemoRecord = {
      id: freshId(),
      timetable: row.id,
      entry: entry.id,
      entry_level: String((entry.level as DemoRecord | undefined)?.name ?? ""),
      entry_subject: String((entry.subject as DemoRecord | undefined)?.name ?? ""),
      date: String(ctx.body.date ?? isoDate(new Date())),
      kind,
      kind_label: kind === "room_changed" ? "Room changed" : capitalise(kind),
      substitute_teacher: substitute,
      replacement_classroom: replacement,
      note: String(ctx.body.note ?? ""),
      created_at: new Date().toISOString(),
    };
    rows(ctx, "timetableChanges").push(change);
    row.changes_count = timetableChanges(ctx, String(row.id)).length;
    const { timetable: _timetable, kind_label: _label, ...payload } = clone(change);
    return ok(payload, 201);
  },
});

route("/timetables/:timetableId/changes/:changeId/delete/", {
  DELETE: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const table = rows(ctx, "timetableChanges");
    const index = table.findIndex((change) => change.id === ctx.params.changeId);
    if (index === -1) return notFound("That change");
    table.splice(index, 1);
    row.changes_count = timetableChanges(ctx, String(row.id)).length;
    return ok(null, 200, "Deleted.");
  },
});

function entryFromInput(
  ctx: Ctx,
  input: DemoRecord,
  base?: DemoRecord,
): DemoRecord {
  const dayIndex = Number(input.day_of_week ?? base?.day_of_week ?? 0);
  const slot = input.time_slot
    ? rows(ctx, "timeSlots").find((item) => item.id === input.time_slot)
    : (base?.time_slot as DemoRecord | undefined);
  const roomId = input.classroom;
  return {
    id: base?.id ?? freshId(),
    level: input.level !== undefined ? levelById(ctx, input.level) : base?.level,
    subject: input.subject !== undefined ? subjectById(ctx, input.subject) : base?.subject,
    teacher: input.teacher !== undefined ? personById(ctx, input.teacher) : base?.teacher,
    classroom:
      roomId === undefined
        ? base?.classroom ?? null
        : roomId === null
          ? null
          : classroomBriefOf(rows(ctx, "classrooms").find((room) => room.id === roomId)),
    day_of_week: dayIndex,
    day_label: WEEKDAY_LABELS[dayIndex] ?? "Monday",
    time_slot: slot ? slotBriefOf(slot) : base?.time_slot ?? null,
    start_time: String(input.start_time ?? slot?.start_time ?? base?.start_time ?? "08:00"),
    end_time: String(input.end_time ?? slot?.end_time ?? base?.end_time ?? "08:40"),
    lesson_type: String(input.lesson_type ?? base?.lesson_type ?? "regular"),
    notes: String(input.notes ?? base?.notes ?? ""),
    created_at: base?.created_at ?? new Date().toISOString(),
  };
}

/** Messages describing why `candidate` would clash with the existing entries. */
function entryConflicts(entries: DemoRecord[], candidate: DemoRecord): string[] {
  const messages: string[] = [];
  const candidateSlot =
    (candidate.time_slot as DemoRecord | undefined)?.id ?? candidate.start_time;
  for (const other of entries) {
    if (other.id === candidate.id) continue;
    if (Number(other.day_of_week) !== Number(candidate.day_of_week)) continue;
    const otherSlot = (other.time_slot as DemoRecord | undefined)?.id ?? other.start_time;
    if (otherSlot !== candidateSlot) continue;
    const teacher = (record: DemoRecord) => String((record.teacher as DemoRecord | undefined)?.id ?? "");
    const level = (record: DemoRecord) => String((record.level as DemoRecord | undefined)?.id ?? "");
    const room = (record: DemoRecord) => String((record.classroom as DemoRecord | null)?.id ?? "");
    if (teacher(other) === teacher(candidate) && teacher(candidate) !== "") {
      messages.push("This teacher already has a lesson in that slot.");
    }
    if (level(other) === level(candidate) && level(candidate) !== "") {
      messages.push("This class already has a lesson in that slot.");
    }
    if (room(other) !== "" && room(other) === room(candidate)) {
      messages.push("This classroom is already in use in that slot.");
    }
  }
  return messages;
}

route("/timetables/:timetableId/entries/check/", {
  POST: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const candidate = entryFromInput(ctx, ctx.body, {
      id: "candidate",
      level: null,
      subject: null,
      teacher: null,
      classroom: null,
      day_of_week: 0,
      day_label: "Monday",
      time_slot: null,
      start_time: "08:00",
      end_time: "08:40",
      lesson_type: "regular",
      notes: "",
      created_at: new Date().toISOString(),
    });
    const messages = entryConflicts(timetableEntries(row), { ...candidate, id: "candidate" });
    const conflicts: Record<string, string[]> = {};
    if (messages.length > 0) conflicts.candidate = messages;
    return ok({ valid: messages.length === 0, conflicts });
  },
});

route("/timetables/:timetableId/entries/create/", {
  POST: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const entry = entryFromInput(ctx, ctx.body);
    const entries = timetableEntries(row);
    entries.push(entry);
    row.entries_count = entries.length;
    row.updated_at = new Date().toISOString();
    return ok(clone(entry), 201);
  },
});

route("/timetables/:timetableId/entries/:entryId/update/", {
  PATCH: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const entries = timetableEntries(row);
    const index = entries.findIndex((item) => item.id === ctx.params.entryId);
    if (index === -1) return notFound("That entry");
    const updated = entryFromInput(ctx, ctx.body, entries[index]);
    entries[index] = updated;
    row.updated_at = new Date().toISOString();
    return ok(clone(updated));
  },
});

route("/timetables/:timetableId/entries/:entryId/move/", {
  POST: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const entries = timetableEntries(row);
    const index = entries.findIndex((item) => item.id === ctx.params.entryId);
    if (index === -1) return notFound("That entry");
    const moveInput: DemoRecord = {
      day_of_week: ctx.body.day_of_week,
      time_slot: ctx.body.time_slot,
    };
    if (ctx.body.classroom !== undefined) moveInput.classroom = ctx.body.classroom;
    const moved = entryFromInput(ctx, moveInput, entries[index]);
    entries[index] = moved;
    row.updated_at = new Date().toISOString();
    return ok(clone(moved));
  },
});

route("/timetables/:timetableId/entries/:entryId/delete/", {
  DELETE: (ctx) => {
    timetableReady(ctx);
    const row = timetableOf(ctx);
    if (!row) return notFound("That timetable");
    const entries = timetableEntries(row);
    const index = entries.findIndex((item) => item.id === ctx.params.entryId);
    if (index === -1) return notFound("That entry");
    entries.splice(index, 1);
    row.entries_count = entries.length;
    row.updated_at = new Date().toISOString();
    return ok(null, 200, "Deleted.");
  },
});

/* ---------------------------------------------- uploads & integrations */

const UPLOAD_PURPOSES: { value: string; label: string }[] = [
  { value: "resource", label: "Resource" },
  { value: "library", label: "Library item" },
  { value: "past_paper", label: "Past paper" },
  { value: "assessment_file", label: "Assessment file" },
  { value: "question_file", label: "Question stimulus" },
  { value: "class_material", label: "Class material" },
  { value: "whiteboard_asset", label: "Whiteboard asset" },
];

route("/uploads/config/", {
  GET: () =>
    ok({
      // The demo has no object storage, so screens fall back to proxied uploads.
      mode: "proxy",
      presign_expiry_seconds: 900,
      session_expiry_minutes: 30,
      multipart_threshold_bytes: 8 * 1024 * 1024,
      chunk_size_bytes: 8 * 1024 * 1024,
      max_concurrency: 3,
      max_document_bytes: 25 * 1024 * 1024,
      max_image_bytes: 10 * 1024 * 1024,
      max_video_bytes: 200 * 1024 * 1024,
      purposes: UPLOAD_PURPOSES,
    }),
});

function directUploadsUnavailable(): DemoResult {
  return fail("Direct uploads are not available in demo mode.", 503);
}

route("/uploads/presign/", { POST: () => directUploadsUnavailable() });

route("/uploads/multipart/part-urls/", { POST: () => directUploadsUnavailable() });

route("/uploads/complete/", { POST: () => directUploadsUnavailable() });

route("/uploads/multipart/complete/", { POST: () => directUploadsUnavailable() });

route("/uploads/:uploadId/abort/", {
  POST: (ctx) => {
    const uploadId = ctx.params.uploadId;
    return ok({
      upload_id: uploadId,
      purpose: "resource",
      mode: "single",
      status: "aborted",
      object_key: `demo/${uploadId}`,
      original_filename: "upload",
      content_type: "application/octet-stream",
      size_bytes: 0,
      expires_at: new Date().toISOString(),
    });
  },
});

route("/integrations/widgets/:widgetId/launch/", {
  POST: (ctx) =>
    fail(
      `${capitalise(ctx.params.widgetId.replace(/-/g, " "))} is not connected in demo mode.`,
      503,
    ),
});















































