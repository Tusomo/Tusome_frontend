/**
 * Typed fixtures that back demo-data mode.
 *
 * Shapes mirror `@/lib/api/types` (the Django serializers) so every screen
 * renders exactly as it does against the real API. Timestamps are generated
 * relative to "now" whenever a store is built, so dashboards always show
 * upcoming classes instead of a frozen snapshot.
 */
import type {
  ActivityEntry,
  AdminUser,
  AnswerKind,
  AssessmentDetail,
  AssessmentKind,
  AssessmentQuestionLink,
  AssessmentStatus,
  AssessmentWindowState,
  AttemptAnswerReview,
  AttemptAssessmentBrief,
  AttemptDetail,
  BillingCatalog,
  BillingTrialAvailability,
  ClassComment,
  ClassDetail,
  ClassMaterial,
  ClassStatus,
  ClassSummary,
  DashboardAssessmentRow,
  DashboardClassRow,
  DashboardPayload,
  DashboardResourceCard,
  EnrollmentStatus,
  FinancialSummary,
  InvoiceDetail,
  InvoiceSummary,
  Level,
  LibraryItemDetail,
  LibraryItemSummary,
  MarkingCriterion,
  MySubscription,
  NotificationItem,
  NotificationPreferences,
  OverviewReport,
  PartPaymentReport,
  PastPaperDetail,
  PaymentDetail,
  PaymentSummary,
  PersonBrief,
  PlanSummary,
  QuestionChoice,
  QuestionDetail,
  QuestionDifficulty,
  QuestionKind,
  QuestionPart,
  ReportActivity,
  ResourceContentType,
  ResourceDetail,
  ResourceStatus,
  ResourceSummary,
  RoleDetail,
  StudentProfile,
  StudentReport,
  Subject,
  SubjectOption,
  SubscriptionDetail,
  SubscriptionStatus,
  Topic,
  TrialEnrollment,
  TutorProfile,
  TutorReport,
  TutorSubjectAssignment,
  TutorSummary,
  User,
  UserDetail,
  WhiteboardDetail,
  WhiteboardScene,
} from "@/lib/api/types";

import { DEMO_ACCOUNTS, DEMO_DEFAULT_USER_ID, demoId } from "./config";

/** Loosely-typed row the generic router can read and write. */
export type DemoRecord = Record<string, unknown>;

export type DemoSeed = {
  collections: Record<string, DemoRecord[]>;
  singles: Record<string, DemoRecord>;
  defaultUserId: string;
};

function asRecords<T extends object>(items: T[]): DemoRecord[] {
  return items as unknown as DemoRecord[];
}

export function buildDemoSeed(): DemoSeed {
  const now = Date.now();
  /** ISO timestamp `hours` from now (negative = past). */
  const at = (hours: number) => new Date(now + hours * 3_600_000).toISOString();
  /** Calendar date `days` from today, `YYYY-MM-DD`. */
  const day = (days: number) => new Date(now + days * 86_400_000).toISOString().slice(0, 10);

  /* ------------------------------------------------------------- roles */

  const roles: RoleDetail[] = [
    { id: demoId(101), slug: "super_admin", name: "Super admin", description: "Full access to every console.", level: 100, is_system: true },
    { id: demoId(102), slug: "admin", name: "Admin", description: "Users, academics and billing.", level: 80, is_system: true },
    { id: demoId(103), slug: "tutor", name: "Tutor", description: "Publishes resources and runs classes.", level: 50, is_system: true },
    { id: demoId(104), slug: "staff", name: "Staff", description: "Read-only programme support.", level: 30, is_system: true },
    { id: demoId(105), slug: "student", name: "Student", description: "Classes, resources and assessments.", level: 10, is_system: true },
  ];
  const roleOf = (slug: string) => {
    const role = roles.find((item) => item.slug === slug) ?? roles[4];
    return { slug: role.slug, name: role.name };
  };

  /* ------------------------------------------------------------ levels */

  const LEVEL_DEFS = [
    { n: 201, name: "Senior 1", slug: "s1", order: 1 },
    { n: 202, name: "Senior 2", slug: "s2", order: 2 },
    { n: 203, name: "Senior 3", slug: "s3", order: 3 },
    { n: 204, name: "Senior 4", slug: "s4", order: 4 },
  ] as const;

  const levels: Level[] = LEVEL_DEFS.map((def) => ({
    id: demoId(def.n),
    name: def.name,
    slug: def.slug,
    description: `${def.name} class group.`,
    is_active: true,
    order: def.order,
    students_count: 1,
    created_at: at(-4200),
    updated_at: at(-4200),
  }));
  const levelBrief = (slug: string) => {
    const found = levels.find((item) => item.slug === slug) ?? levels[3];
    return { id: found.id, name: found.name, slug: found.slug };
  };

  /* ---------------------------------------------------------- subjects */

  const SUBJECT_DEFS = [
    { n: 251, name: "Mathematics", code: "MTH", slug: "mathematics", description: "Algebra, geometry, trigonometry and calculus foundations.", order: 1 },
    { n: 252, name: "Physics", code: "PHY", slug: "physics", description: "Mechanics, electricity, waves and modern physics.", order: 2 },
    { n: 253, name: "Chemistry", code: "CHE", slug: "chemistry", description: "Physical, inorganic and organic chemistry.", order: 3 },
    { n: 254, name: "Biology", code: "BIO", slug: "biology", description: "Cells, genetics, ecology and human physiology.", order: 4 },
  ] as const;

  const subjects: Subject[] = SUBJECT_DEFS.map((def) => ({
    id: demoId(def.n),
    name: def.name,
    code: def.code,
    slug: def.slug,
    description: def.description,
    is_active: true,
    order: def.order,
    topics_count: 2,
    resources_count: 0,
    created_at: at(-4200),
    updated_at: at(-4200),
  }));
  const subjectBrief = (code: string) => {
    const found = subjects.find((item) => item.code === code) ?? subjects[0];
    return { id: found.id, name: found.name, code: found.code };
  };

  const TOPIC_DEFS = [
    { n: 301, subject: "MTH", title: "Quadratic equations", slug: "quadratic-equations", description: "Factorising, completing the square and the formula." },
    { n: 302, subject: "MTH", title: "Trigonometry", slug: "trigonometry", description: "Ratios, identities and graph sketching." },
    { n: 303, subject: "PHY", title: "Newton's laws", slug: "newtons-laws", description: "Forces, inertia and momentum." },
    { n: 304, subject: "PHY", title: "Electricity", slug: "electricity", description: "Current, resistance and circuits." },
    { n: 305, subject: "CHE", title: "Organic chemistry", slug: "organic-chemistry", description: "Hydrocarbons and functional groups." },
    { n: 306, subject: "CHE", title: "Acids and bases", slug: "acids-and-bases", description: "pH, neutralisation and titration." },
    { n: 307, subject: "BIO", title: "Cell biology", slug: "cell-biology", description: "Cell structure, division and transport." },
    { n: 308, subject: "BIO", title: "Genetics", slug: "genetics", description: "Inheritance, DNA and variation." },
  ] as const;

  const topics: Topic[] = TOPIC_DEFS.map((def, index) => ({
    id: demoId(def.n),
    subject: subjectBrief(def.subject),
    title: def.title,
    slug: def.slug,
    description: def.description,
    is_active: true,
    order: (index % 2) + 1,
    resources_count: 0,
    can_edit: true,
    created_at: at(-4200),
  }));
  const topicBrief = (slug: string) => {
    const found = topics.find((item) => item.slug === slug) ?? topics[0];
    return { id: found.id, title: found.title };
  };

  const subjectOptions: SubjectOption[] = subjects.map((subject) => ({
    id: subject.id,
    name: subject.name,
    code: subject.code,
    topics: topics
      .filter((topic) => topic.subject.id === subject.id)
      .map((topic) => ({ id: topic.id, title: topic.title })),
  }));

  /* ------------------------------------------------------------- users */

  type UserSeed = {
    n: number;
    firstName: string;
    lastName: string;
    roleSlug: string;
    phone: string;
    staff?: boolean;
    joinedHoursAgo: number;
    student?: { level: string; subjectCodes: string[] };
    tutor?: {
      status: "pending" | "approved" | "rejected";
      qualification: string;
      bio: string;
    };
  };

  function makeUser(seed: UserSeed): User {
    const fullName = `${seed.firstName} ${seed.lastName}`;
    const joined = at(-seed.joinedHoursAgo);
    const reviewNote = seed.tutor?.status === "pending" ? "" : "Documents verified.";
    return {
      id: demoId(seed.n),
      email: `${seed.firstName.toLowerCase()}.${seed.lastName.toLowerCase()}@demo.test`,
      first_name: seed.firstName,
      last_name: seed.lastName,
      full_name: fullName,
      initials: `${seed.firstName[0]}${seed.lastName[0]}`.toUpperCase(),
      roles: [roleOf(seed.roleSlug)],
      role_slugs: [seed.roleSlug],
      is_active: true,
      is_email_verified: true,
      is_staff: Boolean(seed.staff),
      date_joined: joined,
      last_login: at(-6),
      created_at: joined,
      updated_at: joined,
      phone: seed.phone,
      student_profile: seed.student
        ? {
            id: demoId(seed.n + 150),
            academic_level: seed.student.level,
            academic_level_label: levelBrief(seed.student.level).name,
            subjects: seed.student.subjectCodes.map(subjectBrief),
            preferred_plan: null,
            onboarded_at: at(-seed.joinedHoursAgo + 2),
            is_onboarded: true,
            created_at: joined,
          }
        : null,
      tutor_profile: seed.tutor
        ? {
            id: demoId(seed.n + 160),
            status: seed.tutor.status,
            status_label:
              seed.tutor.status === "approved"
                ? "Approved"
                : seed.tutor.status === "pending"
                  ? "Pending review"
                  : "Rejected",
            qualification: seed.tutor.qualification,
            bio: seed.tutor.bio,
            review_note: reviewNote,
            reviewed_by: seed.tutor.status === "pending" ? null : demoId(1),
            reviewed_at: seed.tutor.status === "pending" ? null : at(-seed.joinedHoursAgo + 24),
            created_at: joined,
          }
        : null,
    };
  }

  // The three console logins use the addresses listed in DEMO_ACCOUNTS.
  const adminUser: User = {
    ...makeUser({
      n: 1,
      firstName: "Amina",
      lastName: "Nakato",
      roleSlug: "admin",
      phone: "+256 772 000 101",
      staff: true,
      joinedHoursAgo: 4800,
    }),
    email: DEMO_ACCOUNTS[2].email,
    roles: [roleOf("super_admin"), roleOf("admin")],
    role_slugs: ["super_admin", "admin"],
  };
  const tutorUser: User = {
    ...makeUser({
      n: 2,
      firstName: "David",
      lastName: "Okello",
      roleSlug: "tutor",
      phone: "+256 772 000 102",
      joinedHoursAgo: 3600,
      tutor: {
        status: "approved",
        qualification: "BSc Mathematics, Makerere University",
        bio: "Twelve years teaching A-level mathematics and physics through worked examples.",
      },
    }),
    email: DEMO_ACCOUNTS[1].email,
  };
  const studentUser: User = {
    ...makeUser({
      n: 3,
      firstName: "Sam",
      lastName: "Namara",
      roleSlug: "student",
      phone: "+256 772 000 103",
      joinedHoursAgo: 2400,
      student: { level: "s4", subjectCodes: ["MTH", "PHY"] },
    }),
    email: DEMO_ACCOUNTS[0].email,
  };
  const student2User = makeUser({
    n: 4,
    firstName: "Grace",
    lastName: "Achieng",
    roleSlug: "student",
    phone: "+256 772 000 104",
    joinedHoursAgo: 1900,
    student: { level: "s3", subjectCodes: ["CHE"] },
  });
  const tutor2User = makeUser({
    n: 5,
    firstName: "Peter",
    lastName: "Mukasa",
    roleSlug: "tutor",
    phone: "+256 772 000 105",
    joinedHoursAgo: 600,
    tutor: {
      status: "pending",
      qualification: "MSc Chemistry, Kyambogo University",
      bio: "Chemistry tutor applying to join the programme.",
    },
  });
  const tutor3User = makeUser({
    n: 6,
    firstName: "Ruth",
    lastName: "Auma",
    roleSlug: "tutor",
    phone: "+256 772 000 106",
    joinedHoursAgo: 1500,
    tutor: {
      status: "approved",
      qualification: "BSc Biology, Gulu University",
      bio: "Biology tutor who leans on diagrams and exam-style questions.",
    },
  });
  const student3User = makeUser({
    n: 7,
    firstName: "Brian",
    lastName: "Kato",
    roleSlug: "student",
    phone: "+256 772 000 107",
    joinedHoursAgo: 900,
    student: { level: "s2", subjectCodes: ["BIO"] },
  });
  const admin2User = makeUser({
    n: 8,
    firstName: "Joseph",
    lastName: "Wanyama",
    roleSlug: "admin",
    phone: "+256 772 000 108",
    staff: true,
    joinedHoursAgo: 3000,
  });

  const users: User[] = [
    adminUser,
    tutorUser,
    studentUser,
    student2User,
    tutor2User,
    tutor3User,
    student3User,
    admin2User,
  ];

  const adminUsers: AdminUser[] = users.map((user) => ({
    id: user.id,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    full_name: user.full_name,
    roles: user.roles,
    is_active: user.is_active,
    is_email_verified: user.is_email_verified,
    date_joined: user.date_joined,
    primary_role: user.role_slugs[0],
    tutor_status: user.tutor_profile?.status ?? null,
  }));

  /* -------------------------------------------------------- tutor subjects */

  const tutorSubjects: TutorSubjectAssignment[] = [
    { n: 351, tutor: tutorUser, code: "MTH" },
    { n: 352, tutor: tutorUser, code: "PHY" },
    { n: 353, tutor: tutor2User, code: "CHE" },
    { n: 354, tutor: tutor3User, code: "BIO" },
  ].map((row) => ({
    id: demoId(row.n),
    tutor: { id: row.tutor.id, email: row.tutor.email, full_name: row.tutor.full_name },
    subject: subjectBrief(row.code),
    is_active: true,
    created_at: at(-3000),
  }));

  /* --------------------------------------------------------------- billing */

  const money = (amount: number) => amount.toFixed(2);

  const PLAN_PRICES: Record<number, number> = { 1: 65000, 2: 120000, 3: 165000, 4: 215000 };

  const makePlan = (
    n: number,
    name: string,
    subjectLimit: number | null,
    extra: Partial<PlanSummary> = {},
  ): PlanSummary => {
    const price = PLAN_PRICES[subjectLimit ?? 4] ?? 215000;
    const deposit = Math.round((price * 50) / 100);
    const code = name.toUpperCase().replace(/[^A-Z]+/g, "_");
    return {
      id: demoId(n),
      name,
      code,
      slug: code.toLowerCase(),
      description: `${name} — ${subjectLimit ? `up to ${subjectLimit} subject${subjectLimit > 1 ? "s" : ""}` : "every subject"} for one 12-week term.`,
      billing_period: "termly",
      duration_days: 84,
      price_amount: money(price),
      currency: "UGX",
      subject_limit: subjectLimit,
      subject_allowance_label: subjectLimit ? `Up to ${subjectLimit} subject${subjectLimit > 1 ? "s" : ""}` : "All subjects",
      includes_classes: true,
      gateway_available: true,
      deposit_amount: money(deposit),
      balance_after_deposit: money(price - deposit),
      part_payment_percent: 50,
      balance_grace_days: 7,
      trial_days: 0,
      is_active: true,
      is_featured: false,
      order: subjectLimit ?? 4,
      subscribers_count: 0,
      entitlements: [
        { key: "classes", label: "Live classes", limit_value: null, period: "month", is_unlimited: true },
        { key: "assessments", label: "Assessments", limit_value: null, period: "month", is_unlimited: true },
        { key: "resources", label: "Resource library", limit_value: null, period: "month", is_unlimited: true },
      ],
      created_at: at(-4600),
      ...extra,
    };
  };

  const plans: PlanSummary[] = [
    makePlan(401, "Single subject", 1, { subscribers_count: 14 }),
    makePlan(402, "Two subjects", 2, { is_featured: true, subscribers_count: 23 }),
    makePlan(403, "Three subjects", 3, { subscribers_count: 9 }),
    makePlan(404, "All four subjects", 4, { subscribers_count: 6 }),
  ];

  const billingCatalog: BillingCatalog = {
    currency: "UGX",
    duration_weeks: 12,
    duration_days: 84,
    part_payment_enabled: true,
    part_payment_percent: 50,
    balance_grace_days: 7,
    class_limit: null,
    assessment_limit: null,
    trial: {
      enabled: true,
      duration: 48,
      duration_unit: "hours",
      duration_hours: 48,
      duration_seconds: 48 * 3600,
      access_scope: "full",
      features: ["classes", "assessments", "resources"],
      all_subjects: true,
      once_per_student: true,
      allow_extension: false,
      requires_approval: false,
    },
    package_prices: [1, 2, 3, 4].map((count) => ({
      id: demoId(410 + count),
      subject_count: count,
      price_amount: money(PLAN_PRICES[count]),
      is_active: true,
    })),
    updated_at: at(-240),
    subjects: subjects.map((subject) => ({ id: subject.id, name: subject.name, code: subject.code })),
  };

  /* ------------------------------------------------ invoices and payments */

  const brief = (user: User) => ({ id: user.id, email: user.email, full_name: user.full_name });
  const ugx = (amount: number) => `UGX ${amount.toLocaleString("en-US")}`;

  const SUB_SAM = demoId(451);
  const SUB_GRACE = demoId(452);
  const SUB_BRIAN = demoId(453);
  const PLAN_TWO = "Two subjects";
  const PLAN_ONE = "Single subject";

  const invoiceSkeleton = (n: number, overrides: Partial<InvoiceDetail>): InvoiceDetail => ({
    id: demoId(n),
    number: `INV-2026-${String(n - 470).padStart(4, "0")}`,
    subscription: SUB_SAM,
    subscription_plan: PLAN_TWO,
    student: brief(studentUser),
    status: "open",
    status_label: "Open",
    currency: "UGX",
    total_amount: money(120000),
    total_label: ugx(120000),
    amount_paid: money(60000),
    balance_amount: money(60000),
    balance_label: ugx(60000),
    is_partially_paid: true,
    issued_at: at(-720),
    due_at: at(72),
    settled_at: null,
    created_at: at(-720),
    note: "50% deposit received; balance due before the grace period ends.",
    issued_by: adminUser.id,
    updated_at: at(-719),
    ...overrides,
  });

  const invoices: InvoiceDetail[] = [
    invoiceSkeleton(471, {}),
    invoiceSkeleton(472, {
      number: "INV-2026-0002",
      subscription: SUB_GRACE,
      subscription_plan: PLAN_ONE,
      student: brief(student2User),
      status: "paid",
      status_label: "Paid",
      total_amount: money(65000),
      total_label: ugx(65000),
      amount_paid: money(65000),
      balance_amount: money(0),
      balance_label: ugx(0),
      is_partially_paid: false,
      issued_at: at(-400),
      due_at: at(-316),
      settled_at: at(-399),
      created_at: at(-400),
      note: "Paid in full by mobile money.",
      updated_at: at(-399),
    }),
  ];

  const paymentSkeleton = (n: number, overrides: Partial<PaymentSummary>): PaymentSummary => ({
    id: demoId(n),
    subscription: SUB_SAM,
    subscription_plan: PLAN_TWO,
    student: brief(studentUser),
    purpose: "renewal",
    purpose_label: "Renewal",
    amount: money(60000),
    amount_label: ugx(60000),
    currency: "UGX",
    method: "mobile_money",
    method_label: "Mobile money",
    provider: "marzpay",
    provider_label: "MarzPay",
    provider_reference: "MZ-8F2K91",
    provider_status: "SUCCESSFUL",
    is_gateway: true,
    phone_number: "+256 772 000 103",
    reference: "PAY-2026-0001",
    receipt_number: "RCT-2026-0001",
    note: "",
    failure_reason: "",
    status: "paid",
    status_label: "Paid",
    paid_at: at(-720),
    confirmed_at: at(-719),
    confirmed_by: null,
    applied_at: at(-719),
    created_at: at(-720),
    updated_at: at(-719),
    ...overrides,
  });

  const payments: PaymentSummary[] = [
    paymentSkeleton(481, {}),
    paymentSkeleton(482, {
      purpose: "balance",
      purpose_label: "Balance",
      provider_reference: "MZ-9L4T02",
      provider_status: "PENDING",
      reference: "PAY-2026-0002",
      receipt_number: "",
      status: "pending",
      status_label: "Pending",
      paid_at: null,
      confirmed_at: null,
      applied_at: null,
      created_at: at(-2),
      updated_at: at(-2),
    }),
    paymentSkeleton(483, {
      subscription: SUB_GRACE,
      subscription_plan: PLAN_ONE,
      student: brief(student2User),
      amount: money(65000),
      amount_label: ugx(65000),
      provider_reference: "MZ-7Q1D55",
      phone_number: "+256 772 000 104",
      reference: "PAY-2026-0003",
      receipt_number: "RCT-2026-0002",
      paid_at: at(-399),
      confirmed_at: at(-399),
      applied_at: at(-399),
      created_at: at(-400),
      updated_at: at(-399),
    }),
  ];

  /* --------------------------------------------------------- subscriptions */

  const makeSubscription = (
    n: number,
    owner: User,
    codes: string[],
    opts: {
      status: SubscriptionStatus;
      paidInFull?: boolean;
      trial?: boolean;
      startedHoursAgo: number;
    },
  ): SubscriptionDetail => {
    const isTrial = Boolean(opts.trial);
    const paidInFull = Boolean(opts.paidInFull) || isTrial;
    const total = isTrial ? 0 : (PLAN_PRICES[codes.length] ?? 0);
    const deposit = paidInFull ? total : Math.round(total / 2);
    const outstanding = total - deposit;
    const start = at(-opts.startedHoursAgo);
    const periodEnd = at(84 * 24 - opts.startedHoursAgo);
    const trialEnd = isTrial ? at(20) : null;
    const chosen = codes.map(subjectBrief);
    const isOurs = (payment: PaymentSummary) => payment.subscription === demoId(n);
    return {
      id: demoId(n),
      user: brief(owner),
      plan: null,
      display_name: chosen.map((subject) => subject.name).join(" + "),
      subject_count: codes.length,
      duration_weeks: 12,
      price_amount: money(total),
      currency: "UGX",
      effective_currency: "UGX",
      effective_price: money(total),
      price_label: ugx(total),
      part_payment_allowed: !paidInFull && codes.length >= 2,
      deposit_amount: money(deposit),
      balance_after_deposit: money(outstanding),
      part_payment_percent: 50,
      balance_grace_days: 7,
      status: opts.status,
      access_status: "active",
      access_status_label: "Active",
      source: isTrial ? "trial" : "purchase",
      subjects: chosen.map((subject) => ({
        ...subject,
        price_amount: money(codes.length ? Math.round(total / codes.length) : 0),
      })),
      pending_plan: null,
      started_at: start,
      current_period_start: start,
      current_period_end: isTrial ? null : periodEnd,
      trial_end: trialEnd,
      trial_started_at: isTrial ? at(-28) : null,
      trial_converted_at: null,
      is_trial: isTrial,
      trial_seconds_remaining: isTrial ? 72_000 : null,
      cancel_at_period_end: false,
      days_remaining: isTrial ? null : Math.max(0, Math.round(84 - opts.startedHoursAgo / 24)),
      is_live: opts.status === "active" || opts.status === "trialing",
      outstanding_balance: money(outstanding),
      balance_label: outstanding > 0 ? `${ugx(outstanding)} outstanding` : "",
      balance_due_at: outstanding > 0 ? at(72) : null,
      balance_settled_at: outstanding > 0 ? null : start,
      access_suspended_at: null,
      access_suspend_reason: "",
      created_at: start,
      cancelled_at: null,
      cancel_reason: "",
      latest_payment: payments.find(isOurs) ?? null,
      invoice: (invoices.find((invoice) => invoice.subscription === demoId(n)) as InvoiceSummary | undefined) ?? null,
      payments: payments.filter(isOurs),
      plan_change_effective: "immediate",
      plan_change_effective_label: "Immediately",
      plan_change_requested_at: null,
      updated_at: start,
    };
  };

  const subscriptions: SubscriptionDetail[] = [
    makeSubscription(451, studentUser, ["MTH", "PHY"], { status: "active", startedHoursAgo: 720 }),
    makeSubscription(452, student2User, ["CHE"], {
      status: "active",
      paidInFull: true,
      startedHoursAgo: 400,
    }),
    makeSubscription(453, student3User, ["BIO"], {
      status: "trialing",
      trial: true,
      startedHoursAgo: 28,
    }),
  ];

  const trials: TrialEnrollment[] = [
    {
      id: demoId(491),
      reference: "TRIAL-2026-0001",
      student: brief(student3User),
      status: "active",
      status_label: "Active trial",
      subscription: SUB_BRIAN,
      converted_subscription_id: null,
      subject_names: "Biology",
      subject_count: 1,
      duration_hours: 48,
      access_scope: "full",
      access_scope_label: "Full access",
      features: ["classes", "assessments", "resources"],
      activated_at: at(-28),
      expires_at: at(20),
      original_expires_at: at(20),
      converted_at: null,
      seconds_remaining: 72_000,
      approved_by: null,
      approved_at: null,
      approval_note: "",
      reason: "First-time trial started from the pricing page.",
      created_at: at(-28),
    },
  ];

  /* ------------------------------------------------------------- resources */

  const CONTENT_TYPE_LABELS: Record<string, string> = {
    notes: "Notes",
    pdf: "PDF document",
    video: "Video",
    link: "Link",
    other: "Other",
  };
  const RESOURCE_STATUS_LABELS: Record<string, string> = {
    draft: "Draft",
    pending: "Awaiting review",
    published: "Published",
    rejected: "Rejected",
  };
  const resourceOwner = (user: User) => ({ id: user.id, email: user.email, full_name: user.full_name });

  const makeResource = (
    n: number,
    options: {
      title: string;
      code: string;
      topicSlug: string;
      level: string;
      owner: User;
      contentType: ResourceContentType;
      status: ResourceStatus;
      description: string;
      views: number;
      downloads: number;
      publishedHoursAgo?: number;
      externalUrl?: string;
    },
  ): ResourceDetail => {
    const created = at(-(options.publishedHoursAgo ?? 320));
    const published = options.status === "published";
    const hasFile = options.contentType === "pdf" || options.contentType === "notes";
    return {
      id: demoId(n),
      title: options.title,
      owner: resourceOwner(options.owner),
      subject: subjectBrief(options.code),
      topic: topicBrief(options.topicSlug),
      level: levelBrief(options.level),
      content_type: options.contentType,
      content_type_label: CONTENT_TYPE_LABELS[options.contentType] ?? "Other",
      status: options.status,
      status_label: RESOURCE_STATUS_LABELS[options.status] ?? "Draft",
      is_published: published,
      files_count: hasFile ? 1 : 0,
      thumbnail_url: null,
      external_url: options.externalUrl ?? "",
      download_count: options.downloads,
      view_count: options.views,
      can_download: published,
      download_block_reason: published ? "" : "Only published resources can be downloaded.",
      published_at: published ? created : null,
      created_at: created,
      updated_at: created,
      description: options.description,
      files: hasFile
        ? [
            {
              id: demoId(n + 40),
              url: `/media/resources/${demoId(n)}/notes.pdf`,
              original_name: `${options.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`,
              size_bytes: 486_400,
              size_label: "475 KB",
              mime_type: "application/pdf",
              is_primary: true,
              created_at: created,
            },
          ]
        : [],
      review_note: published ? "Approved for students." : "",
      reviewed_by: published ? resourceOwner(adminUser) : null,
      reviewed_at: published ? created : null,
    };
  };

  const resources: ResourceDetail[] = [
    makeResource(501, {
      title: "Quadratics — worked examples",
      code: "MTH",
      topicSlug: "quadratic-equations",
      level: "s4",
      owner: tutorUser,
      contentType: "pdf",
      status: "published",
      description: "Twelve fully worked quadratic equations, from factorising to the formula.",
      views: 164,
      downloads: 58,
      publishedHoursAgo: 300,
    }),
    makeResource(502, {
      title: "Newton's laws summary notes",
      code: "PHY",
      topicSlug: "newtons-laws",
      level: "s3",
      owner: tutorUser,
      contentType: "notes",
      status: "published",
      description: "One-page revision sheet covering the three laws with everyday examples.",
      views: 121,
      downloads: 44,
      publishedHoursAgo: 220,
    }),
    makeResource(503, {
      title: "Organic chemistry reaction map",
      code: "CHE",
      topicSlug: "organic-chemistry",
      level: "s4",
      owner: tutor2User,
      contentType: "pdf",
      status: "pending",
      description: "Reaction pathways between alkanes, alkenes, alcohols and acids.",
      views: 4,
      downloads: 0,
      publishedHoursAgo: 26,
    }),
    makeResource(504, {
      title: "Cell structure diagrams",
      code: "BIO",
      topicSlug: "cell-biology",
      level: "s2",
      owner: tutor3User,
      contentType: "pdf",
      status: "published",
      description: "Labelled plant and animal cell diagrams with a glossary.",
      views: 88,
      downloads: 31,
      publishedHoursAgo: 400,
    }),
    makeResource(505, {
      title: "Trigonometry identities drill",
      code: "MTH",
      topicSlug: "trigonometry",
      level: "s4",
      owner: tutorUser,
      contentType: "pdf",
      status: "draft",
      description: "Thirty identities to prove, ordered from warm-up to exam standard.",
      views: 0,
      downloads: 0,
      publishedHoursAgo: 10,
    }),
    makeResource(506, {
      title: "Electricity past paper walkthrough",
      code: "PHY",
      topicSlug: "electricity",
      level: "s4",
      owner: tutorUser,
      contentType: "video",
      status: "published",
      description: "A recorded walkthrough of the 2024 circuits question.",
      views: 203,
      downloads: 12,
      publishedHoursAgo: 600,
      externalUrl: "https://video.example.com/watch/electricity-walkthrough",
    }),
  ];

  /* --------------------------------------------------------------- library */

  const makeLibraryItem = (
    n: number,
    title: string,
    fileName: string,
    sizeBytes: number,
    sizeLabel: string,
    mime: string,
    extension: string,
    previewKind: LibraryItemSummary["preview_kind"],
    previewLabel: string,
    archived: boolean,
    hoursAgo: number,
    description: string,
  ): LibraryItemDetail => ({
    id: demoId(n),
    title,
    url: `/media/library/${fileName}`,
    original_name: fileName,
    size_bytes: sizeBytes,
    size_label: sizeLabel,
    mime_type: mime,
    extension,
    preview_kind: previewKind,
    preview_kind_label: previewLabel,
    is_archived: archived,
    created_at: at(-hoursAgo),
    updated_at: at(-hoursAgo),
    description,
  });

  const libraryItems: LibraryItemDetail[] = [
    makeLibraryItem(
      551,
      "Kampala mock 2025 — Mathematics marking guide",
      "math-mock-2025-guide.pdf",
      2_411_700,
      "2.3 MB",
      "application/pdf",
      "pdf",
      "pdf",
      "PDF document",
      false,
      500,
      "Official marking guide for the 2025 Kampala mock mathematics paper.",
    ),
    makeLibraryItem(
      552,
      "Physics formula sheet",
      "physics-formula-sheet.pdf",
      348_160,
      "340 KB",
      "application/pdf",
      "pdf",
      "pdf",
      "PDF document",
      false,
      260,
      "Every formula students need for the senior four physics paper.",
    ),
    makeLibraryItem(
      553,
      "Chemistry practical safety briefing",
      "chemistry-safety.txt",
      18_432,
      "18 KB",
      "text/plain",
      "txt",
      "text",
      "Plain text",
      true,
      900,
      "The safety briefing every practical group reads before entering the lab.",
    ),
  ];

  /* ------------------------------------------------------------ whiteboards */

  const emptyScene: WhiteboardScene = {
    type: "excalidraw",
    version: 2,
    source: "smart-revision-demo",
    elements: [],
    appState: {},
    files: {},
  };

  const whiteboards: WhiteboardDetail[] = [
    {
      id: demoId(571),
      title: "Free-body diagrams",
      description: "Worked free-body diagrams for blocks on slopes.",
      version_number: 4,
      elements_count: 12,
      assets_count: 0,
      thumbnail_url: null,
      created_at: at(-360),
      updated_at: at(-48),
      scene_data: emptyScene,
      assets: [],
    },
    {
      id: demoId(572),
      title: "Titration curve sketch",
      description: "Sketch of a strong acid–strong base titration curve.",
      version_number: 2,
      elements_count: 7,
      assets_count: 0,
      thumbnail_url: null,
      created_at: at(-120),
      updated_at: at(-96),
      scene_data: emptyScene,
      assets: [],
    },
  ];

  /* --------------------------------------------------------- notifications */

  // `audience` is a demo-only routing hint stripped by the router before replying.
  type DemoNotification = NotificationItem & { audience: string };

  const makeNotification = (
    n: number,
    audience: string,
    category: NotificationItem["category"],
    title: string,
    message: string,
    actionUrl: string,
    hoursAgo: number,
    read = false,
  ): DemoNotification => ({
    id: demoId(n),
    audience,
    category,
    title,
    message,
    action_url: actionUrl,
    is_read: read,
    read_at: read ? at(-hoursAgo + 1) : null,
    created_at: at(-hoursAgo),
  });

  const notifications: DemoNotification[] = [
    makeNotification(951, "student", "class", "Live now: Newton's Laws problem clinic", "Your physics class has started. Join from the class page.", "/student/classes", 0.5),
    makeNotification(952, "student", "assessment", "Algebra unit quiz is open", "You have 48 hours to submit the algebra unit quiz.", "/student/assessments", 6),
    makeNotification(953, "student", "subscription", "Balance due in 3 days", "UGX 60,000 is still outstanding on your term subscription.", "/student/subscription", 12),
    makeNotification(954, "student", "resource", "New resource in Mathematics", "Quadratics — worked examples was published for Senior 4.", "/student/resources", 26, true),
    makeNotification(955, "tutor", "assessment", "One submission awaits marking", "Grace Achieng submitted the algebra unit quiz.", "/tutor/marking", 3),
    makeNotification(956, "tutor", "class", "Your class starts in 2 hours", "Quadratic equations — completing the square.", "/tutor/classes", 2),
    makeNotification(957, "tutor", "resource", "Resource awaiting review", "Organic chemistry reaction map needs an administrator's review.", "/admin/resources", 26),
    makeNotification(958, "admin", "account", "Tutor application to review", "Peter Mukasa applied to teach Chemistry.", "/admin/users", 30),
    makeNotification(959, "admin", "subscription", "Pending mobile-money payment", "Sam Namara's balance payment is still pending.", "/admin/payments", 2),
    makeNotification(960, "admin", "resource", "Resource awaiting review", "Organic chemistry reaction map was submitted by Peter Mukasa.", "/admin/resources", 26),
  ];

  const notificationPreferences: NotificationPreferences = {
    in_app_enabled: true,
    email_enabled: true,
    class_updates: true,
    subscription_updates: true,
    resource_updates: true,
    assessment_updates: true,
    updated_at: at(-1440),
  };

  /* -------------------------------------------------------------- activity */

  const activity: ActivityEntry[] = [
    { id: demoId(1001), actor: resourceOwner(tutorUser), action: "resource.published", action_label: "Published resource", message: "Published “Quadratics — worked examples”.", created_at: at(-300) },
    { id: demoId(1002), actor: resourceOwner(tutor2User), action: "resource.submitted", action_label: "Submitted resource", message: "Submitted “Organic chemistry reaction map” for review.", created_at: at(-26) },
    { id: demoId(1003), actor: resourceOwner(adminUser), action: "user.approved_tutor", action_label: "Approved tutor", message: "Approved David Okello as a tutor.", created_at: at(-3400) },
    { id: demoId(1004), actor: resourceOwner(studentUser), action: "assessment.submitted", action_label: "Submitted assessment", message: "Submitted the algebra unit quiz.", created_at: at(-19.6) },
    { id: demoId(1005), actor: resourceOwner(tutorUser), action: "class.created", action_label: "Scheduled class", message: "Scheduled “Quadratic equations — completing the square”.", created_at: at(-40) },
    { id: demoId(1006), actor: resourceOwner(studentUser), action: "subscription.created", action_label: "Started subscription", message: "Subscribed to Mathematics + Physics (part payment).", created_at: at(-720) },
    { id: demoId(1007), actor: resourceOwner(adminUser), action: "payment.confirmed", action_label: "Confirmed payment", message: "Confirmed a UGX 60,000 deposit from Sam Namara.", created_at: at(-719) },
    { id: demoId(1008), actor: resourceOwner(student3User), action: "trial.started", action_label: "Started trial", message: "Started a 48-hour trial for Biology.", created_at: at(-28) },
  ];

  /* --------------------------------------------------------------- classes */

  const makeClass = (
    n: number,
    options: {
      title: string;
      description: string;
      tutor: User;
      code: string;
      topicSlug: string;
      level: string;
      startHours: number;
      durationMinutes: number;
      capacity: number;
      status: ClassStatus;
      materials: number;
      comments: number;
      enrolledCount: number;
      recording?: boolean;
      cancelReason?: string;
      studentEnrolled?: boolean;
    },
  ): ClassDetail => {
    const startsAt = at(options.startHours);
    const endsAt = at(options.startHours + options.durationMinutes / 60);
    const created = at(options.startHours - 72);
    const live = options.status === "live";
    const scheduled = options.status === "scheduled";
    const hasRoom = live || scheduled;
    return {
      id: demoId(n),
      title: options.title,
      description: options.description,
      tutor: brief(options.tutor),
      subject: subjectBrief(options.code),
      topic: topicBrief(options.topicSlug),
      level: levelBrief(options.level),
      starts_at: startsAt,
      ends_at: endsAt,
      duration_minutes: options.durationMinutes,
      capacity: options.capacity,
      enrolled_count: options.enrolledCount,
      materials_count: options.materials,
      comments_count: options.comments,
      seats_remaining: Math.max(0, options.capacity - options.enrolledCount),
      requires_subscription: true,
      recording_enabled: Boolean(options.recording),
      meeting_provider: "zoom",
      status: options.status,
      is_enrolled: Boolean(options.studentEnrolled),
      enrollment_status: options.studentEnrolled ? "enrolled" : null,
      can_join: live && Boolean(options.studentEnrolled),
      level_match: true,
      join_blocked_reason:
        options.status === "cancelled"
          ? "cancelled"
          : options.status === "completed"
            ? "ended"
            : "",
      created_at: created,
      meeting: {
        provider: "zoom",
        mode: hasRoom ? "internal" : "none",
        status: live ? "created" : scheduled ? "created" : options.status === "cancelled" ? "cancelled" : "ended",
        has_room: hasRoom,
        room_name: hasRoom ? `sr-demo-room-${n}` : "",
        privacy: "private",
        embed_enabled: true,
        last_error: "",
        attempts: hasRoom ? 1 : 0,
        created_at: hasRoom ? created : null,
        ended_at: options.status === "completed" ? endsAt : null,
        last_synced_at: hasRoom ? at(options.startHours - 1) : null,
      },
      join_opens_at: at(options.startHours - 0.25),
      join_closes_at: at(options.startHours + options.durationMinutes / 60 + 0.25),
      cancel_reason: options.cancelReason ?? "",
      created_by: options.tutor.id,
      updated_at: created,
    };
  };

  const classes: ClassDetail[] = [
    makeClass(601, {
      title: "Newton's Laws problem clinic",
      description: "Bring your hardest force problems; we work through them together.",
      tutor: tutorUser,
      code: "PHY",
      topicSlug: "newtons-laws",
      level: "s3",
      startHours: -0.5,
      durationMinutes: 60,
      capacity: 25,
      status: "live",
      materials: 1,
      comments: 0,
      enrolledCount: 2,
      recording: true,
      studentEnrolled: true,
    }),
    makeClass(602, {
      title: "Quadratic equations — completing the square",
      description: "Step-by-step lesson with three exam-style questions at the end.",
      tutor: tutorUser,
      code: "MTH",
      topicSlug: "quadratic-equations",
      level: "s4",
      startHours: 2,
      durationMinutes: 60,
      capacity: 30,
      status: "scheduled",
      materials: 2,
      comments: 0,
      enrolledCount: 1,
      recording: true,
      studentEnrolled: true,
    }),
    makeClass(603, {
      title: "Organic chemistry reaction mapping",
      description: "Alkanes, alkenes, alcohols and acids on one reaction map.",
      tutor: tutor2User,
      code: "CHE",
      topicSlug: "organic-chemistry",
      level: "s4",
      startHours: 26,
      durationMinutes: 45,
      capacity: 20,
      status: "scheduled",
      materials: 1,
      comments: 0,
      enrolledCount: 1,
      studentEnrolled: false,
    }),
    makeClass(604, {
      title: "Cell division revision",
      description: "Mitosis, meiosis and the cell cycle, recapped for the mock.",
      tutor: tutor3User,
      code: "BIO",
      topicSlug: "cell-biology",
      level: "s2",
      startHours: -50,
      durationMinutes: 60,
      capacity: 30,
      status: "completed",
      materials: 1,
      comments: 2,
      enrolledCount: 2,
      recording: true,
      studentEnrolled: true,
    }),
    makeClass(605, {
      title: "Trigonometry identities workshop",
      description: "Proving identities without panic.",
      tutor: tutorUser,
      code: "MTH",
      topicSlug: "trigonometry",
      level: "s4",
      startHours: 74,
      durationMinutes: 60,
      capacity: 30,
      status: "scheduled",
      materials: 0,
      comments: 0,
      enrolledCount: 1,
      studentEnrolled: true,
    }),
    makeClass(606, {
      title: "Acids and bases titration demo",
      description: "A live titration demonstration with pH curve plotting.",
      tutor: tutor2User,
      code: "CHE",
      topicSlug: "acids-and-bases",
      level: "s3",
      startHours: -100,
      durationMinutes: 45,
      capacity: 20,
      status: "cancelled",
      materials: 0,
      comments: 0,
      enrolledCount: 0,
      cancelReason: "The tutor was unwell; the session was rescheduled.",
      studentEnrolled: false,
    }),
  ];

  type DemoEnrollment = {
    id: string;
    online_class: string;
    student: PersonBrief;
    status: EnrollmentStatus;
    joined_at: string | null;
    marked_at: string | null;
    marked_by: string | null;
    level_match: boolean;
  };

  const makeEnrollment = (
    n: number,
    classNumber: number,
    student: User,
    status: EnrollmentStatus = "enrolled",
    joinedHoursAgo = 20,
  ): DemoEnrollment => ({
    id: demoId(n),
    online_class: demoId(classNumber),
    student: brief(student),
    status,
    joined_at: at(-joinedHoursAgo),
    marked_at: status === "attended" ? at(-48) : null,
    marked_by: status === "attended" ? tutorUser.id : null,
    level_match: true,
  });

  const enrollments: DemoEnrollment[] = [
    makeEnrollment(621, 601, studentUser),
    makeEnrollment(622, 601, student2User),
    makeEnrollment(623, 602, studentUser),
    makeEnrollment(624, 604, studentUser, "attended"),
    makeEnrollment(625, 604, student3User, "attended"),
    makeEnrollment(626, 605, studentUser),
    makeEnrollment(627, 603, student3User),
  ];

  const classMaterials: ClassMaterial[] = [
    {
      id: demoId(631),
      online_class: demoId(601),
      kind: "file",
      kind_label: "File",
      title: "Force diagrams worksheet",
      description: "Print this before the clinic.",
      url: "/media/classes/force-diagrams.pdf",
      external_url: "",
      original_name: "force-diagrams.pdf",
      size_bytes: 214_016,
      size_label: "209 KB",
      mime_type: "application/pdf",
      created_by: tutorUser.id,
      created_at: at(-30),
    },
    {
      id: demoId(632),
      online_class: demoId(602),
      kind: "file",
      kind_label: "File",
      title: "Completing the square handout",
      description: "Worked handout used during the lesson.",
      url: "/media/classes/completing-the-square.pdf",
      external_url: "",
      original_name: "completing-the-square.pdf",
      size_bytes: 318_464,
      size_label: "311 KB",
      mime_type: "application/pdf",
      created_by: tutorUser.id,
      created_at: at(-40),
    },
    {
      id: demoId(633),
      online_class: demoId(602),
      kind: "link",
      kind_label: "Link",
      title: "Practice set on the formula",
      description: "Optional extra practice.",
      url: "",
      external_url: "https://practice.example.com/quadratics/formula",
      original_name: "",
      size_bytes: 0,
      size_label: "",
      mime_type: "",
      created_by: tutorUser.id,
      created_at: at(-38),
    },
    {
      id: demoId(634),
      online_class: demoId(603),
      kind: "file",
      kind_label: "File",
      title: "Reaction map (blank)",
      description: "Fill this in as we go.",
      url: "/media/classes/reaction-map-blank.pdf",
      external_url: "",
      original_name: "reaction-map-blank.pdf",
      size_bytes: 186_368,
      size_label: "182 KB",
      mime_type: "application/pdf",
      created_by: tutor2User.id,
      created_at: at(-20),
    },
    {
      id: demoId(635),
      online_class: demoId(604),
      kind: "link",
      kind_label: "Link",
      title: "Cell cycle animation",
      description: "A short animation of mitosis.",
      url: "",
      external_url: "https://video.example.com/watch/cell-cycle",
      original_name: "",
      size_bytes: 0,
      size_label: "",
      mime_type: "",
      created_by: tutor3User.id,
      created_at: at(-52),
    },
  ];

  const classComments: ClassComment[] = [
    {
      id: demoId(641),
      online_class: demoId(604),
      student: brief(studentUser),
      body: "The meiosis diagram made the whole topic click — thank you.",
      status: "visible",
      status_label: "Visible",
      moderated_by: null,
      moderated_at: null,
      created_at: at(-46),
      updated_at: at(-46),
    },
    {
      id: demoId(642),
      online_class: demoId(604),
      student: brief(student3User),
      body: "Could we spend a little longer on crossing over next time?",
      status: "visible",
      status_label: "Visible",
      moderated_by: null,
      moderated_at: null,
      created_at: at(-44),
      updated_at: at(-44),
    },
  ];

  /* ------------------------------------------------------------- questions */

  const QUESTION_KIND_LABELS: Record<QuestionKind, string> = {
    multiple_choice: "Multiple choice",
    true_false: "True / false",
    short_answer: "Short answer",
    essay: "Essay",
  };
  const DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
    easy: "Easy",
    medium: "Medium",
    hard: "Hard",
  };
  const ANSWER_KIND_LABELS: Record<AnswerKind, string> = {
    text: "Text",
    short: "Short answer",
    numeric: "Numeric",
    essay: "Essay",
    drawing: "Drawing",
  };

  let choiceCounter = 0;
  let partCounter = 0;
  let criterionCounter = 0;

  const makeQuestion = (
    n: number,
    options: {
      text: string;
      kind: QuestionKind;
      difficulty: QuestionDifficulty;
      code: string;
      topicSlug: string;
      owner: User;
      marks: number;
      scenario?: string;
      explanation: string;
      answerKey?: string;
      choices?: { text: string; correct?: boolean }[];
      parts?: { label: string; prompt: string; answerKind: AnswerKind; marks: number }[];
    },
  ): QuestionDetail => {
    const created = at(-800 + n);
    const choices: QuestionChoice[] = (options.choices ?? []).map((choice, index) => ({
      id: demoId(700 + ++choiceCounter),
      text: choice.text,
      is_correct: Boolean(choice.correct),
      order: index + 1,
    }));
    const parts: QuestionPart[] = (options.parts ?? []).map((part, index) => {
      partCounter += 1;
      return {
        id: demoId(760 + partCounter),
        label: part.label,
        prompt: part.prompt,
        answer_kind: part.answerKind,
        answer_kind_label: ANSWER_KIND_LABELS[part.answerKind],
        marks: money(part.marks),
        order: index + 1,
      };
    });
    const criteria: MarkingCriterion[] = parts.map((part, index) => ({
      id: demoId(820 + ++criterionCounter),
      part: part.id,
      label: `Part ${part.label}`,
      description: `Award ${part.marks} mark(s) for a correct response to part ${part.label}.`,
      guidance: part.prompt,
      max_marks: part.marks,
      order: index + 1,
    }));
    const totalMarks = options.parts?.length
      ? options.parts.reduce((sum, part) => sum + part.marks, 0)
      : options.marks;
    return {
      id: demoId(n),
      text: options.text,
      scenario: options.scenario ?? "",
      scenario_format: "plain",
      scenario_format_label: "Plain text",
      kind: options.kind,
      kind_label: QUESTION_KIND_LABELS[options.kind],
      difficulty: options.difficulty,
      difficulty_label: DIFFICULTY_LABELS[options.difficulty],
      default_marks: options.marks,
      total_marks: totalMarks,
      subject: subjectBrief(options.code),
      topic: topicBrief(options.topicSlug),
      owner: brief(options.owner),
      is_active: true,
      choices_count: choices.length,
      parts_count: parts.length,
      criteria_count: criteria.length,
      usage_count: 1,
      created_at: created,
      answer_key: options.answerKey ?? "",
      explanation: options.explanation,
      choices,
      parts,
      criteria,
      files: [],
      updated_at: created,
    };
  };

  const questions: QuestionDetail[] = [
    makeQuestion(1001, {
      text: "Solve x² − 5x + 6 = 0.",
      kind: "multiple_choice",
      difficulty: "easy",
      code: "MTH",
      topicSlug: "quadratic-equations",
      owner: tutorUser,
      marks: 2,
      explanation: "Factorise to (x − 2)(x − 3) = 0, so x = 2 or x = 3.",
      choices: [
        { text: "x = 2 or x = 3", correct: true },
        { text: "x = −2 or x = −3" },
        { text: "x = 1 or x = 6" },
        { text: "x = −1 or x = −6" },
      ],
    }),
    makeQuestion(1002, {
      text: "State Newton's second law and use it to find the acceleration of a 4 kg mass acted on by a 12 N resultant force.",
      kind: "short_answer",
      difficulty: "medium",
      code: "PHY",
      topicSlug: "newtons-laws",
      owner: tutorUser,
      marks: 4,
      explanation: "F = ma, so a = F / m = 12 / 4 = 3 m/s².",
      answerKey: "F = ma; a = 3 m/s²",
      parts: [
        { label: "a", prompt: "State Newton's second law.", answerKind: "short", marks: 2 },
        { label: "b", prompt: "Calculate the acceleration.", answerKind: "numeric", marks: 2 },
      ],
    }),
    makeQuestion(1003, {
      text: "Which organelle is the site of protein synthesis?",
      kind: "multiple_choice",
      difficulty: "easy",
      code: "BIO",
      topicSlug: "cell-biology",
      owner: tutor3User,
      marks: 1,
      explanation: "Ribosomes translate messenger RNA into proteins.",
      choices: [
        { text: "Ribosome", correct: true },
        { text: "Mitochondrion" },
        { text: "Golgi apparatus" },
        { text: "Lysosome" },
      ],
    }),
    makeQuestion(1004, {
      text: "Prove that sin²θ + cos²θ = 1 using a right-angled triangle.",
      kind: "short_answer",
      difficulty: "hard",
      code: "MTH",
      topicSlug: "trigonometry",
      owner: tutorUser,
      marks: 5,
      explanation: "Apply Pythagoras to the sides of a right-angled triangle and substitute the ratios.",
      answerKey: "a² + b² = c², with sinθ = a/c and cosθ = b/c.",
      parts: [
        { label: "a", prompt: "Draw and label the triangle.", answerKind: "drawing", marks: 2 },
        { label: "b", prompt: "Complete the proof.", answerKind: "essay", marks: 3 },
      ],
    }),
  ];

  /* ----------------------------------------------------------- assessments */

  const ASSESSMENT_KIND_LABELS: Record<AssessmentKind, string> = {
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
  const ASSESSMENT_STATUS_LABELS: Record<AssessmentStatus, string> = {
    draft: "Draft",
    published: "Published",
    closed: "Closed",
    archived: "Archived",
  };

  const questionLink = (question: QuestionDetail, order: number): AssessmentQuestionLink => ({
    question: question.id,
    text: question.text,
    scenario: question.scenario,
    scenario_format: question.scenario_format,
    kind: question.kind,
    kind_label: question.kind_label,
    difficulty: question.difficulty,
    marks: question.total_marks,
    parts_marks: question.parts.reduce((sum, part) => sum + Number(part.marks), 0),
    order,
    answer_key: question.answer_key,
    explanation: question.explanation,
    choices: question.choices.map((choice) => ({
      id: choice.id,
      text: choice.text,
      is_correct: choice.is_correct,
    })),
    parts: question.parts,
    criteria: question.criteria,
    files: question.files,
  });

  const makeAssessment = (
    n: number,
    options: {
      title: string;
      kind: AssessmentKind;
      status: AssessmentStatus;
      code: string;
      topicSlug: string;
      level: string;
      owner: User;
      opensInHours: number;
      closesInHours: number;
      durationMinutes: number;
      passMark: number;
      maxAttempts: number;
      questionIds: number[];
      description: string;
      instructions: string;
    },
  ): AssessmentDetail => {
    const opensAt = at(options.opensInHours);
    const closesAt = at(options.closesInHours);
    const created = at(options.opensInHours - 48);
    const linked = options.questionIds
      .map((id) => questions.find((question) => question.id === demoId(id)))
      .filter((question): question is QuestionDetail => Boolean(question))
      .map(questionLink);
    const totalMarks = linked.reduce((sum, link) => sum + link.marks, 0);
    const windowState: AssessmentWindowState =
      options.status !== "published"
        ? options.status
        : options.opensInHours > 0
          ? "upcoming"
          : options.closesInHours < 0
            ? "expired"
            : "open";
    const level = levelBrief(options.level);
    return {
      id: demoId(n),
      title: options.title,
      kind: options.kind,
      kind_label: ASSESSMENT_KIND_LABELS[options.kind],
      status: options.status,
      status_label: ASSESSMENT_STATUS_LABELS[options.status],
      subject: subjectBrief(options.code),
      topic: topicBrief(options.topicSlug),
      owner: brief(options.owner),
      academic_level: level.slug,
      academic_level_label: level.name,
      opens_at: opensAt,
      closes_at: closesAt,
      duration_minutes: options.durationMinutes,
      pass_mark: options.passMark,
      max_attempts: options.maxAttempts,
      question_count: linked.length,
      total_marks: totalMarks,
      attempt_count: 1,
      targets_count: 1,
      requires_subscription: true,
      show_results_immediately: options.kind === "quiz" || options.kind === "practice",
      results_visible: true,
      results_published_at: options.status === "published" ? created : null,
      window_state: windowState,
      my_attempts: 0,
      best_percentage: null,
      active_attempt_id: null,
      can_attempt: windowState === "open",
      published_at: options.status === "published" ? created : null,
      created_at: created,
      description: options.description,
      instructions: options.instructions,
      shuffle_questions: false,
      allow_text_submission: true,
      allow_file_submission: options.kind !== "quiz",
      allow_image_submission: options.kind !== "quiz",
      allowed_file_types: ["pdf", "jpg", "png"],
      max_files: 5,
      max_file_mb: 20,
      paper_requires_cover_page: false,
      resubmission_allowed: false,
      max_resubmissions: 0,
      closed_at: options.status === "closed" ? closesAt : null,
      targets: [
        {
          id: demoId(n + 5),
          student: null,
          academic_level: level.slug,
          academic_level_label: level.name,
          online_class: null,
          online_class_title: null,
          due_at: closesAt,
          created_at: created,
        },
      ],
      files: [],
      questions: linked,
      versions: [
        {
          id: demoId(n + 9),
          version: 1,
          question_count: linked.length,
          total_marks: money(totalMarks),
          note: "Initial version",
          created_by_email: options.owner.email,
          created_at: created,
        },
      ],
      updated_at: created,
    };
  };

  const assessments: AssessmentDetail[] = [
    makeAssessment(1101, {
      title: "Algebra and trigonometry check-in",
      kind: "quiz",
      status: "published",
      code: "MTH",
      topicSlug: "quadratic-equations",
      level: "s4",
      owner: tutorUser,
      opensInHours: -24,
      closesInHours: 24,
      durationMinutes: 30,
      passMark: 50,
      maxAttempts: 2,
      questionIds: [1001, 1004],
      description: "A short check-in quiz covering quadratics and the Pythagorean identity.",
      instructions: "Answer every question. You have 30 minutes and two attempts; the best score counts.",
    }),
    makeAssessment(1102, {
      title: "Newton's laws assignment",
      kind: "assignment",
      status: "published",
      code: "PHY",
      topicSlug: "newtons-laws",
      level: "s3",
      owner: tutorUser,
      opensInHours: -48,
      closesInHours: 72,
      durationMinutes: 60,
      passMark: 50,
      maxAttempts: 1,
      questionIds: [1002],
      description: "Apply Newton's second law to a worked problem and upload your working.",
      instructions: "Show all working. Upload a photo or PDF of your handwritten solution.",
    }),
    makeAssessment(1103, {
      title: "Cell biology topic test",
      kind: "topic_test",
      status: "draft",
      code: "BIO",
      topicSlug: "cell-biology",
      level: "s2",
      owner: tutor3User,
      opensInHours: 50,
      closesInHours: 120,
      durationMinutes: 30,
      passMark: 60,
      maxAttempts: 2,
      questionIds: [1003],
      description: "A short topic test on cell organelles, still being finalised.",
      instructions: "Not yet published.",
    }),
    makeAssessment(1104, {
      title: "Mid-term mock paper 1",
      kind: "mock_exam",
      status: "closed",
      code: "MTH",
      topicSlug: "trigonometry",
      level: "s4",
      owner: tutorUser,
      opensInHours: -240,
      closesInHours: -190,
      durationMinutes: 120,
      passMark: 50,
      maxAttempts: 1,
      questionIds: [1001, 1004],
      description: "A two-hour mock paper sat under exam conditions.",
      instructions: "Answer all questions. The paper is now closed.",
    }),
  ];

  /* -------------------------------------------------------------- attempts */

  const attemptBrief = (assessment: AssessmentDetail): AttemptAssessmentBrief => ({
    id: assessment.id,
    title: assessment.title,
    kind: assessment.kind,
    kind_label: assessment.kind_label,
    subject: assessment.subject,
    pass_mark: assessment.pass_mark,
    opens_at: assessment.opens_at,
    closes_at: assessment.closes_at,
    allow_file_submission: assessment.allow_file_submission,
    allow_image_submission: assessment.allow_image_submission,
    allow_text_submission: assessment.allow_text_submission,
    allowed_file_types: assessment.allowed_file_types,
    max_files: assessment.max_files,
    max_file_mb: assessment.max_file_mb,
    paper_requires_cover_page: assessment.paper_requires_cover_page,
  });

  const answerReview = (
    question: QuestionDetail,
    text: string,
    awarded: number | null,
    correct: boolean | null,
    feedback: string,
  ): AttemptAnswerReview => ({
    id: demoId(1200 + Number(question.id.slice(-4)) % 100),
    question: {
      id: question.id,
      text: question.text,
      scenario: question.scenario,
      scenario_format: question.scenario_format,
      kind: question.kind,
      marks: question.total_marks,
      choices: question.choices.map((choice) => ({ id: choice.id, text: choice.text })),
      correct_choice_ids: question.choices.filter((choice) => choice.is_correct).map((choice) => choice.id),
      answer_key: question.answer_key,
      explanation: question.explanation,
      parts: question.parts,
      criteria: question.criteria,
      files: question.files,
    },
    text_answer: text,
    awarded_marks: awarded === null ? null : money(awarded),
    is_correct: correct,
    auto_graded: question.kind === "multiple_choice" || question.kind === "true_false",
    feedback,
    part_answers: [],
    criterion_marks: [],
  });

  const quiz = assessments[0];
  const mock = assessments[3];
  const q1001 = questions[0];
  const q1004 = questions[3];
  const qCorrect = q1001.choices.find((choice) => choice.is_correct);
  const qWrong = q1001.choices.find((choice) => !choice.is_correct);

  const attempts: AttemptDetail[] = [
    {
      id: demoId(1151),
      assessment: attemptBrief(mock),
      student: brief(studentUser),
      attempt_number: 1,
      status: "returned",
      status_label: "Returned",
      started_at: at(-238),
      expires_at: at(-236),
      submitted_at: at(-236),
      graded_at: at(-200),
      returned_at: at(-198),
      score: money(2),
      max_score: money(7),
      percentage: "28.57",
      passed: false,
      graded_by: tutorUser.id,
      files_count: 0,
      results_released: true,
      answers: [
        answerReview(q1001, qWrong?.text ?? "", 0, false, "Check the signs when factorising."),
        answerReview(q1004, "I drew the triangle but ran out of time on the proof.", 2, false, "Good diagram; finish the algebra next time."),
      ],
      files: [],
      feedback: "Solid start on the diagram. Practise factorising with negative coefficients.",
      last_saved_at: at(-237),
    },
    {
      id: demoId(1152),
      assessment: attemptBrief(quiz),
      student: brief(studentUser),
      attempt_number: 1,
      status: "graded",
      status_label: "Graded",
      started_at: at(-20),
      expires_at: at(-19.5),
      submitted_at: at(-19.5),
      graded_at: at(-19.4),
      returned_at: at(-19.4),
      score: money(2),
      max_score: money(7),
      percentage: "28.57",
      passed: false,
      graded_by: null,
      files_count: 0,
      results_released: true,
      answers: [
        answerReview(q1001, qCorrect?.text ?? "", 2, true, "Correct — well factorised."),
        answerReview(q1004, "sin θ = opposite / hypotenuse and cos θ = adjacent / hypotenuse, so the squares add to 1.", 0, false, "The reasoning needs the Pythagoras step written out."),
      ],
      files: [],
      feedback: "Auto-graded on submission.",
      last_saved_at: at(-20),
    },
    {
      id: demoId(1153),
      assessment: attemptBrief(quiz),
      student: brief(studentUser),
      attempt_number: 2,
      status: "submitted",
      status_label: "Submitted",
      started_at: at(-6),
      expires_at: at(-5.5),
      submitted_at: at(-5.5),
      graded_at: null,
      returned_at: null,
      score: money(2),
      max_score: money(7),
      percentage: "28.57",
      passed: false,
      graded_by: null,
      files_count: 1,
      results_released: false,
      answers: [
        answerReview(q1001, qCorrect?.text ?? "", 2, true, "Auto-marked correct on submission."),
        answerReview(
          q1004,
          "I drew a triangle and labelled the sides, but did not finish the proof.",
          0,
          false,
          "",
        ),
      ],
      files: [],
      feedback: "",
      last_saved_at: at(-5.5),
    },
  ];

  /* ----------------------------------------------------------- past papers */

  const pastPapers: PastPaperDetail[] = [
    {
      id: demoId(1301),
      exam_title: "Kampala mock 2025 — Mathematics",
      year: 2025,
      paper_label: "Paper 1",
      description: "A full mock paper with the original examiner's marking guide.",
      subject: subjectBrief("MTH"),
      topic: topicBrief("quadratic-equations"),
      owner: brief(tutorUser),
      status: "published",
      status_label: "Published",
      files_count: 1,
      download_count: 21,
      has_practice: true,
      published_at: at(-480),
      created_at: at(-500),
      instructions: "Answer all six questions. Working must be shown for full credit.",
      files: [
        {
          id: demoId(1311),
          url: "/media/past-papers/math-mock-2025.pdf",
          is_primary: true,
          original_name: "math-mock-2025.pdf",
          size_bytes: 1_884_160,
          mime_type: "application/pdf",
          created_at: at(-500),
        },
      ],
      practice_assessment: {
        id: demoId(1101),
        title: "Algebra and trigonometry check-in",
        status: "published",
      },
      updated_at: at(-480),
    },
    {
      id: demoId(1302),
      exam_title: "UACE 2024 — Physics",
      year: 2024,
      paper_label: "Paper 2",
      description: "Mechanics and electricity questions from the 2024 paper.",
      subject: subjectBrief("PHY"),
      topic: topicBrief("newtons-laws"),
      owner: brief(tutorUser),
      status: "draft",
      status_label: "Draft",
      files_count: 1,
      download_count: 0,
      has_practice: false,
      published_at: null,
      created_at: at(-70),
      instructions: "Draft upload; the practice set has not been attached yet.",
      files: [
        {
          id: demoId(1312),
          url: "/media/past-papers/physics-2024-paper-2.pdf",
          is_primary: true,
          original_name: "physics-2024-paper-2.pdf",
          size_bytes: 2_015_232,
          mime_type: "application/pdf",
          created_at: at(-70),
        },
      ],
      practice_assessment: null,
      updated_at: at(-70),
    },
  ];

  /* ------------------------------------------------------------ dashboards */

  const classRow = (cls: ClassDetail): DashboardClassRow => ({
    id: cls.id,
    title: cls.title,
    subject: cls.subject.name,
    topic: cls.topic?.title ?? "",
    level: cls.level?.name ?? "",
    tutor: cls.tutor.full_name,
    starts_at: cls.starts_at,
    ends_at: cls.ends_at,
    status: cls.status,
    is_live: cls.status === "live",
    can_join: cls.can_join,
    meeting_status: cls.meeting.status,
    enrolled_count: cls.enrolled_count,
    capacity: cls.capacity,
  });

  const assessmentRow = (assessment: AssessmentDetail): DashboardAssessmentRow => ({
    id: assessment.id,
    title: assessment.title,
    kind: assessment.kind,
    status: assessment.window_state,
    subject: assessment.subject.name,
    opens_at: assessment.opens_at,
    closes_at: assessment.closes_at,
    pass_mark: assessment.pass_mark,
  });

  const resourceCard = (
    resource: ResourceDetail,
    bookmarked = false,
    canOpen = true,
  ): DashboardResourceCard => ({
    id: resource.id,
    title: resource.title,
    description: resource.description,
    content_type: resource.content_type,
    content_type_label: resource.content_type_label,
    subject: resource.subject,
    topic: resource.topic,
    level: resource.level,
    thumbnail_url: resource.thumbnail_url,
    download_count: resource.download_count,
    view_count: resource.view_count,
    published_at: resource.published_at,
    created_at: resource.created_at,
    bookmarked,
    can_open: canOpen,
  });

  const reportActivity: ReportActivity[] = activity.map((entry) => ({
    id: entry.id,
    action: entry.action,
    action_label: entry.action_label,
    message: entry.message,
    actor: entry.actor?.full_name ?? "System",
    created_at: entry.created_at,
  }));

  const publishedResources = resources.filter((resource) => resource.is_published);
  const scheduledClasses = classes
    .filter((cls) => cls.status === "scheduled" || cls.status === "live")
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  const studentClasses = scheduledClasses.filter((cls) => cls.is_enrolled);

  const studentReport: StudentReport = {
    totals: {
      published_resources: publishedResources.length,
      matching_resources: publishedResources.length,
      subjects: 2,
      downloads: 58,
      classes_enrolled: enrollments.filter((row) => row.student.id === studentUser.id).length,
      classes_attended: enrollments.filter(
        (row) => row.student.id === studentUser.id && row.status === "attended",
      ).length,
      assessments_available: assessments.filter((item) => item.window_state === "open").length,
      assessments_completed: attempts.filter((attempt) => attempt.student.id === studentUser.id)
        .length,
      average_assessment_score: 29,
    },
    subscription: {
      plan: PLAN_TWO,
      status: "active",
      access_status: "active",
      outstanding_balance: "60000.00",
      current_period_end: subscriptions[0].current_period_end,
      days_remaining: subscriptions[0].days_remaining,
      trial_end: null,
      trial_seconds_remaining: null,
      is_trial: false,
    },
    class_access: {
      allowed: true,
      reason: "",
      message: "Your subscription covers live classes.",
      limit_value: null,
      used: 0,
      remaining: null,
      covered_subject_ids: [subjectBrief("MTH").id, subjectBrief("PHY").id],
      covers_all_subjects: false,
    },
    assessment_access: {
      allowed: true,
      reason: "",
      message: "Your subscription covers assessments.",
      limit_value: null,
      used: 0,
      remaining: null,
      covered_subject_ids: [subjectBrief("MTH").id, subjectBrief("PHY").id],
      covers_all_subjects: false,
    },
    resource_access: {
      allowed: true,
      reason: "",
      message: "Your subscription covers the resource library.",
      covered_subject_ids: [subjectBrief("MTH").id, subjectBrief("PHY").id],
      covers_all_subjects: false,
    },
    upcoming_classes: studentClasses.map(classRow),
    upcoming_assessments: assessments
      .filter((item) => item.window_state === "open" || item.window_state === "upcoming")
      .map(assessmentRow),
    profile: {
      academic_level: "s4",
      academic_level_label: "Senior 4",
      subjects: [
        { id: subjectBrief("MTH").id, name: subjectBrief("MTH").name },
        { id: subjectBrief("PHY").id, name: subjectBrief("PHY").name },
      ],
    },
    resources_by_type: { pdf: 3, notes: 1, video: 1 },
    newest_resources: publishedResources.map((resource) => resourceCard(resource)),
    recommended_resources: publishedResources
      .filter((resource) => resource.subject.code === "MTH" || resource.subject.code === "PHY")
      .map((resource) => resourceCard(resource)),
    popular_resources: [...publishedResources]
      .sort((a, b) => b.download_count - a.download_count)
      .slice(0, 3)
      .map((resource) => resourceCard(resource)),
    recent_activity: reportActivity.slice(0, 6),
  };

  const tutorOwnResources = resources.filter((resource) => resource.owner.id === tutorUser.id);
  const tutorOwnClasses = scheduledClasses.filter((cls) => cls.tutor.id === tutorUser.id);
  const tutorOwnAssessments = assessments.filter(
    (assessment) => assessment.owner.id === tutorUser.id,
  );

  const tutorReport: TutorReport = {
    totals: {
      resources: tutorOwnResources.length,
      published: tutorOwnResources.filter((item) => item.status === "published").length,
      pending: tutorOwnResources.filter((item) => item.status === "pending").length,
      drafts: tutorOwnResources.filter((item) => item.status === "draft").length,
      rejected: tutorOwnResources.filter((item) => item.status === "rejected").length,
      downloads: tutorOwnResources.reduce((sum, item) => sum + item.download_count, 0),
      views: tutorOwnResources.reduce((sum, item) => sum + item.view_count, 0),
      uploads_last_7_days: 1,
      classes_upcoming: tutorOwnClasses.length,
      classes_live: tutorOwnClasses.filter((cls) => cls.status === "live").length,
      class_students: tutorOwnClasses.reduce((sum, cls) => sum + cls.enrolled_count, 0),
      assessments: tutorOwnAssessments.length,
      assessments_published: tutorOwnAssessments.filter((item) => item.status === "published")
        .length,
      attempts_marked: attempts.filter((attempt) => attempt.graded_by === tutorUser.id).length,
      submissions_awaiting_marking: attempts.filter(
        (attempt) => attempt.status === "submitted" && attempt.graded_by === null,
      ).length,
    },
    approval: {
      status: "approved",
      assigned_subjects: [
        { id: subjectBrief("MTH").id, name: subjectBrief("MTH").name },
        { id: subjectBrief("PHY").id, name: subjectBrief("PHY").name },
      ],
    },
    resources_by_status: {
      published: tutorOwnResources.filter((item) => item.status === "published").length,
      draft: tutorOwnResources.filter((item) => item.status === "draft").length,
    },
    top_resources: [...tutorOwnResources]
      .filter((item) => item.is_published)
      .sort((a, b) => b.download_count - a.download_count)
      .slice(0, 3)
      .map((item) => resourceCard(item)),
    upcoming_classes: tutorOwnClasses.map(classRow),
    live_classes: tutorOwnClasses.filter((cls) => cls.status === "live").map(classRow),
    upcoming_assessments: tutorOwnAssessments
      .filter((item) => item.status === "published")
      .map(assessmentRow),
    recent_activity: reportActivity.slice(0, 6),
  };

  const countBy = <T,>(items: T[], pick: (item: T) => string) =>
    items.reduce<Record<string, number>>((acc, item) => {
      const key = pick(item);
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});

  const adminOverview: OverviewReport = {
    totals: {
      users: users.length,
      students: users.filter((user) => user.role_slugs.includes("student")).length,
      tutors: users.filter((user) => user.role_slugs.includes("tutor")).length,
      admins: users.filter((user) => user.role_slugs.includes("admin")).length,
      subjects: subjects.length,
      topics: topics.length,
      resources: resources.length,
      published_resources: publishedResources.length,
      downloads: resources.reduce((sum, item) => sum + item.download_count, 0),
      views: resources.reduce((sum, item) => sum + item.view_count, 0),
      active_subscriptions: subscriptions.filter((item) => item.is_live).length,
      classes_scheduled: scheduledClasses.length,
      classes_live: classes.filter((cls) => cls.status === "live").length,
      class_enrollments: enrollments.length,
      assessments_published: assessments.filter((item) => item.status === "published").length,
      assessment_attempts: attempts.length,
    },
    pending: {
      tutor_applications: users.filter((user) => user.tutor_profile?.status === "pending").length,
      resource_reviews: resources.filter((item) => item.status === "pending").length,
      pending_payments: payments.filter((item) => item.status === "pending").length,
      attempts_awaiting_marking: attempts.filter((attempt) => attempt.status === "submitted")
        .length,
    },
    recent_7_days: { new_users: 1, published_resources: 1, uploads: 3 },
    resources_by_status: countBy(resources, (item) => item.status),
    resources_by_type: countBy(resources, (item) => item.content_type),
    users_by_role: countBy(users, (user) => user.role_slugs[0] ?? "student"),
    top_subjects: subjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      code: subject.code,
      published_count: publishedResources.filter((item) => item.subject.code === subject.code)
        .length,
      topic_count: topics.filter((topic) => topic.subject.code === subject.code).length,
    })),
    subscriptions: {
      by_status: {
        active: subscriptions.filter((item) => item.status === "active").length,
        trialing: subscriptions.filter((item) => item.status === "trialing").length,
      },
      revenue: {
        collected: money(125000),
        pending_amount: money(60000),
        pending_count: 1,
      },
    },
    live_classes: classes.filter((cls) => cls.status === "live").map(classRow),
    recent_activity: reportActivity,
  };

  /* ------------------------------------------------- billing reports */

  const invoiceSummaryOf = (invoice: InvoiceDetail): InvoiceSummary => {
    const { note: _note, issued_by: _issuedBy, updated_at: _updatedAt, ...summary } = invoice;
    return summary;
  };

  const samSubscription =
    subscriptions.find((item) => item.user.id === studentUser.id) ?? subscriptions[0];
  const samInvoice = invoices.find((item) => item.status === "open") ?? null;
  const samPendingPayment = payments.find((item) => item.status === "pending") ?? null;

  const paymentDetail = (payment: PaymentSummary): PaymentDetail => ({
    ...payment,
    subscription_status: samSubscription.status,
    subscription_plan_id: plans[1].id,
    student_id: payment.student.id,
  });

  const paidPayments = payments.filter((item) => item.status === "paid");
  const pendingPayments = payments.filter((item) => item.status === "pending");
  const collectedTotal = paidPayments.reduce((sum, item) => sum + Number(item.amount), 0);
  const pendingTotal = pendingPayments.reduce((sum, item) => sum + Number(item.amount), 0);
  const outstandingTotal = invoices.reduce((sum, item) => sum + Number(item.balance_amount), 0);
  const outstandingInvoices = invoices.filter((item) => Number(item.balance_amount) > 0).length;

  const financialSummary: FinancialSummary = {
    currency: "UGX",
    collected_total: money(collectedTotal),
    pending_total: money(pendingTotal),
    net_total: money(collectedTotal),
    outstanding_total: money(outstandingTotal),
    outstanding_invoices: outstandingInvoices,
    money: {
      collected_total: money(collectedTotal),
      deposit_collected_total: money(collectedTotal),
      balance_collected_total: money(0),
      expected_total: money(collectedTotal + outstandingTotal),
      part_payments: {
        students_owing: 1,
        owed_total: money(outstandingTotal),
        deposits_paid_total: money(collectedTotal),
        expected_total: money(collectedTotal + outstandingTotal),
        paid_in_full: invoices.filter((item) => item.status === "paid").length,
        partially_paid: invoices.filter((item) => item.is_partially_paid).length,
      },
      unallocated: { count: 0, total: money(0) },
    },
    trials: {
      total: trials.length,
      active: trials.filter((item) => item.status === "active").length,
      pending_approval: trials.filter((item) => item.status === "pending_approval").length,
      converted: trials.filter((item) => item.status === "converted").length,
      expired: trials.filter((item) => item.status === "expired").length,
      conversion_rate: 0,
    },
    payments: {
      count: payments.length,
      paid: paidPayments.length,
      pending: pendingPayments.length,
      rejected: payments.filter((item) => item.status === "rejected").length,
      failed: payments.filter((item) => item.status === "failed").length,
    },
  };

  const partPaymentReport: PartPaymentReport = {
    currency: "UGX",
    totals: {
      rows: samInvoice ? 1 : 0,
      students_owing: samInvoice ? 1 : 0,
      owed_total: money(outstandingTotal),
      collected_total: money(collectedTotal),
      expected_total: money(collectedTotal + outstandingTotal),
    },
    rows: samInvoice
      ? [
          {
            invoice_number: samInvoice.number,
            student_id: studentUser.id,
            student: studentUser.full_name,
            email: studentUser.email,
            subscription_id: samSubscription.id,
            subscription: samSubscription.display_name,
            subscription_status: samSubscription.status,
            access_status: samSubscription.access_status,
            currency: "UGX",
            total_amount: samInvoice.total_amount,
            amount_paid: samInvoice.amount_paid,
            outstanding_balance: samInvoice.balance_amount,
            expected_total: samInvoice.total_amount,
            due_at: samInvoice.due_at ?? at(72),
            overdue_days: 0,
            issued_at: samInvoice.issued_at,
          },
        ]
      : [],
  };

  /* ------------------------------------------------------ my subscription */

  const coveredSubjectIds = [subjectBrief("MTH").id, subjectBrief("PHY").id];

  const trialAvailability: BillingTrialAvailability = {
    ...billingCatalog.trial,
    available: false,
    reason: "open_subscription",
    message: "You already have an active subscription, so the one-time trial is not available.",
    already_used: false,
  };

  const studentEnrollments = enrollments.filter((row) => row.student.id === studentUser.id);

  const mySubscription: MySubscription = {
    subscription: samSubscription,
    trial: null,
    trial_availability: trialAvailability,
    entitlements: [
      {
        key: "classes",
        label: "Live classes",
        limit_value: null,
        period: "month",
        used: studentEnrollments.length,
        remaining: null,
      },
      {
        key: "assessments",
        label: "Assessments",
        limit_value: null,
        period: "month",
        used: attempts.filter((attempt) => attempt.student.id === studentUser.id).length,
        remaining: null,
      },
      {
        key: "resources",
        label: "Resource library",
        limit_value: null,
        period: "month",
        used: 3,
        remaining: null,
      },
    ],
    class_access: studentReport.class_access,
    resource_access: studentReport.resource_access,
    covered_subject_ids: coveredSubjectIds,
    covers_all_subjects: false,
    access: {
      status: samSubscription.access_status,
      status_label: samSubscription.access_status_label,
      suspended_at: samSubscription.access_suspended_at,
      suspend_reason: samSubscription.access_suspend_reason,
      outstanding_balance: samSubscription.outstanding_balance,
      outstanding_balance_label: samSubscription.balance_label,
      balance_due_at: samSubscription.balance_due_at,
    },
    open_invoice: samInvoice ? invoiceSummaryOf(samInvoice) : null,
    pending_payment: samPendingPayment ? paymentDetail(samPendingPayment) : null,
  };

  /* ------------------------------------------------ tutors and user detail */

  const tutorDirectory: TutorSummary[] = users
    .filter((user) => user.tutor_profile)
    .map((user) => {
      const own = resources.filter((resource) => resource.owner.id === user.id);
      const assignments = tutorSubjects.filter((row) => row.tutor.id === user.id);
      const profile = user.tutor_profile;
      return {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        is_active: user.is_active,
        approval_status: profile?.status ?? "pending",
        qualification: profile?.qualification ?? "",
        resources: own.length,
        published: own.filter((resource) => resource.is_published).length,
        downloads: own.reduce((sum, resource) => sum + resource.download_count, 0),
        joined_at: user.date_joined,
        subjects: assignments.map((row) => ({ id: row.subject.id, name: row.subject.name })),
      };
    });

  const userDetails: UserDetail[] = users.map((user) => ({
    ...user,
    phone: user.phone ?? "",
    primary_role: user.role_slugs[0] ?? "student",
    student_profile: user.student_profile ?? null,
    tutor_profile: user.tutor_profile ?? null,
  }));

  const studentProfileOf = (user: User): StudentProfile | null => user.student_profile ?? null;

  const dashboards: Record<string, DashboardPayload> = {
    admin: { role: "admin", ...adminOverview },
    tutor: { role: "tutor", ...tutorReport },
    student: { role: "student", ...studentReport },
  };

  const studentProfile: StudentProfile = studentProfileOf(studentUser) ?? {
    id: demoId(1401),
    academic_level: "s4",
    academic_level_label: "Senior 4",
    subjects: [
      { id: subjectBrief("MTH").id, name: subjectBrief("MTH").name, code: "MTH" },
      { id: subjectBrief("PHY").id, name: subjectBrief("PHY").name, code: "PHY" },
    ],
    preferred_plan: { id: plans[1].id, name: plans[1].name, slug: plans[1].slug },
    onboarded_at: at(-2300),
    is_onboarded: true,
    created_at: at(-2400),
  };

  const tutorProfile: TutorProfile = tutorUser.tutor_profile ?? {
    id: demoId(1402),
    status: "approved",
    status_label: "Approved",
    qualification: "BSc Mathematics, Makerere University",
    bio: "Twelve years teaching A-level mathematics and physics through worked examples.",
    review_note: "Approved after interview.",
    reviewed_by: adminUser.id,
    reviewed_at: at(-3500),
    created_at: at(-3600),
  };

  return {
    collections: {
      roles: asRecords(roles),
      levels: asRecords(levels),
      subjects: asRecords(subjects),
      subjectOptions: asRecords(subjectOptions),
      topics: asRecords(topics),
      users: asRecords(userDetails),
      adminUsers: asRecords(adminUsers),
      tutorSubjects: asRecords(tutorSubjects),
      plans: asRecords(plans),
      invoices: asRecords(invoices),
      payments: asRecords(payments),
      subscriptions: asRecords(subscriptions),
      trials: asRecords(trials),
      resources: asRecords(resources),
      libraryItems: asRecords(libraryItems),
      whiteboards: asRecords(whiteboards),
      notifications: asRecords(notifications),
      activity: asRecords(activity),
      classes: asRecords(classes),
      enrollments: asRecords(enrollments),
      classMaterials: asRecords(classMaterials),
      classComments: asRecords(classComments),
      questions: asRecords(questions),
      assessments: asRecords(assessments),
      attempts: asRecords(attempts),
      pastPapers: asRecords(pastPapers),
      tutorDirectory: asRecords(tutorDirectory),
    },
    singles: {
      dashboardAdmin: dashboards.admin as unknown as DemoRecord,
      dashboardTutor: dashboards.tutor as unknown as DemoRecord,
      dashboardStudent: dashboards.student as unknown as DemoRecord,
      overview: adminOverview as unknown as DemoRecord,
      financialSummary: financialSummary as unknown as DemoRecord,
      partPaymentReport: partPaymentReport as unknown as DemoRecord,
      mySubscription: mySubscription as unknown as DemoRecord,
      billingCatalog: billingCatalog as unknown as DemoRecord,
      notificationPreferences: notificationPreferences as unknown as DemoRecord,
      studentProfile: studentProfile as unknown as DemoRecord,
      tutorProfile: tutorProfile as unknown as DemoRecord,
    },
    defaultUserId: DEMO_DEFAULT_USER_ID,
  };
}
