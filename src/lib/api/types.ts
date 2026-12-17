/** Shared API contract types mirroring the Django serializers. */

export type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
};

export type ApiFailure = {
  success: false;
  message: string;
  errors: Record<string, string[] | string>;
};

export type ApiEnvelope<T> = ApiSuccess<T> | ApiFailure;

export type Role = {
  slug: string;
  name: string;
};

export type User = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  initials: string;
  roles: Role[];
  role_slugs: string[];
  is_active: boolean;
  is_email_verified: boolean;
  is_staff: boolean;
  date_joined: string;
  last_login: string | null;
  created_at: string;
  updated_at: string;
  phone?: string;
  student_profile?: StudentProfile | null;
  tutor_profile?: TutorProfile | null;
};

export type UserSummary = Pick<
  User,
  | "id"
  | "email"
  | "first_name"
  | "last_name"
  | "full_name"
  | "roles"
  | "is_active"
  | "is_email_verified"
  | "date_joined"
>;

export type TokenPair = {
  access: string;
  refresh: string;
};

export type LoginResult = TokenPair & {
  user: User;
};


export type Paginated<T> = {
  count: number;
  num_pages: number;
  page: number;
  page_size: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export type RoleDetail = Role & {
  id: string;
  description: string;
  level: number;
  is_system: boolean;
};

/* ------------------------------------------------------------------ academics */

/** Class levels are rows an administrator enters; the wire format is the slug. */
export type AcademicLevel = string;

export type Level = {
  id: string;
  name: string;
  slug: string;
  description: string;
  is_active: boolean;
  order: number;
  students_count: number;
  created_at: string;
  updated_at: string;
};

export type StudentProfile = {
  id: string;
  academic_level: AcademicLevel;
  academic_level_label: string;
  subjects: { id: string; name: string; code: string }[];
  /** Plan the student picked during onboarding; null until they pick one. */
  preferred_plan: { id: string; name: string; slug: string } | null;
  onboarded_at: string | null;
  is_onboarded: boolean;
  created_at: string;
};

export type TutorApprovalStatus = "pending" | "approved" | "rejected";

export type TutorProfile = {
  id: string;
  status: TutorApprovalStatus;
  status_label: string;
  qualification: string;
  bio: string;
  review_note: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
};

export type Subject = {
  id: string;
  name: string;
  code: string;
  slug: string;
  description: string;
  is_active: boolean;
  order: number;
  topics_count: number;
  resources_count: number;
  created_at: string;
  updated_at: string;
};

export type SubjectOption = {
  id: string;
  name: string;
  code: string;
  topics: { id: string; title: string }[];
};

export type Topic = {
  id: string;
  subject: { id: string; name: string; code: string };
  title: string;
  slug: string;
  description: string;
  is_active: boolean;
  order: number;
  resources_count: number;
  /** The caller may rename or remove this topic (mirrors the API guard). */
  can_edit: boolean;
  created_at: string;
};

export type TutorSubjectAssignment = {
  id: string;
  tutor: { id: string; email: string; full_name: string };
  subject: { id: string; name: string; code: string };
  is_active: boolean;
  created_at: string;
};


/* ------------------------------------------------------------------ resources */

export type ResourceContentType = "notes" | "pdf" | "video" | "link" | "other";
export type ResourceStatus = "draft" | "pending" | "published" | "rejected";

export type ResourceOwner = {
  id: string;
  email: string;
  full_name: string;
};

export type ResourceFile = {
  id: string;
  url: string | null;
  original_name: string;
  size_bytes: number;
  size_label: string;
  mime_type: string;
  is_primary: boolean;
  created_at: string;
};

export type ResourceSummary = {
  id: string;
  title: string;
  owner: ResourceOwner;
  subject: { id: string; name: string; code: string };
  topic: { id: string; title: string };
  /** Class level the resource targets; null on rows uploaded before levels existed. */
  level: ClassLevelBrief | null;
  content_type: ResourceContentType;
  content_type_label: string;
  status: ResourceStatus;
  status_label: string;
  is_published: boolean;
  files_count: number;
  thumbnail_url: string | null;
  external_url: string;
  download_count: number;
  view_count: number;
  can_download: boolean;
  download_block_reason: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ResourceDetail = ResourceSummary & {
  description: string;
  files: ResourceFile[];
  review_note: string;
  reviewed_by: ResourceOwner | null;
  reviewed_at: string | null;
};

/** Compact resource projection used by the dashboard cards. */
export type DashboardResourceCard = {
  id: string;
  title: string;
  description: string;
  content_type: ResourceContentType;
  content_type_label: string;
  subject: { id: string; name: string; code: string };
  topic: { id: string; title: string };
  level: ClassLevelBrief | null;
  thumbnail_url: string | null;
  download_count: number;
  view_count: number;
  published_at: string | null;
  created_at: string;
  bookmarked: boolean;
  /** False when the caller needs a subscription to open the resource. */
  can_open: boolean;
};

/** Result of toggling a resource bookmark. */
export type BookmarkState = {
  resource_id: string;
  bookmarked: boolean;
};

/* -------------------------------------------------------------------- library */

export type LibraryPreviewKind =
  | "pdf"
  | "docx"
  | "text"
  | "image"
  | "audio"
  | "video"
  | "none";

export type LibraryItemSummary = {
  id: string;
  title: string;
  url: string | null;
  original_name: string;
  size_bytes: number;
  size_label: string;
  mime_type: string;
  extension: string;
  preview_kind: LibraryPreviewKind;
  preview_kind_label: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

export type LibraryItemDetail = LibraryItemSummary & {
  description: string;
};

export type LibraryStorageSummary = {
  items: number;
  archived: number;
  documents: number;
  media: number;
  images: number;
  bytes: number;
  size_label: string;
};

/* ---------------------------------------------------------------- whiteboards */

export type WhiteboardAssetFileType = "image" | "export_png" | "export_svg" | "export_json";

export type WhiteboardAsset = {
  id: string;
  file_type: WhiteboardAssetFileType;
  file_type_label: string;
  url: string | null;
  /** Storage key; scenes keep this instead of the expiring signed URL. */
  path: string;
  original_name: string;
  size_bytes: number;
  size_label: string;
  mime_type: string;
  created_at: string;
};

/** One image embedded in an Excalidraw scene (``dataURL`` may be a stored URL). */
export type WhiteboardSceneFile = {
  id?: string;
  mimeType?: string;
  dataURL?: string;
  created?: number;
};

/**
 * The serialised Excalidraw document.
 *
 * Elements stay loosely typed because the editor library owns their shape and
 * version; the API stores whatever the canvas produces so it can be reopened.
 */
export type WhiteboardScene = {
  type?: string;
  version?: number;
  source?: string;
  elements?: readonly unknown[];
  appState?: Record<string, unknown>;
  files?: Record<string, WhiteboardSceneFile>;
};

export type WhiteboardSummary = {
  id: string;
  title: string;
  description: string;
  version_number: number;
  elements_count: number;
  assets_count: number;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
};

export type WhiteboardDetail = WhiteboardSummary & {
  scene_data: WhiteboardScene;
  assets: WhiteboardAsset[];
};

/* ------------------------------------------------------------------ reporting */

export type ActivityEntry = {
  id: string;
  actor: { id: string; email: string; full_name: string } | null;
  action: string;
  action_label: string;
  message: string;
  created_at: string;
};

export type ReportActivity = {
  id: string;
  action: string;
  action_label: string;
  message: string;
  actor: string;
  created_at: string;
};

export type OverviewReport = {
  totals: {
    users: number;
    students: number;
    tutors: number;
    admins: number;
    subjects: number;
    topics: number;
    resources: number;
    published_resources: number;
    downloads: number;
    views: number;
    active_subscriptions: number;
    classes_scheduled: number;
    /** Classes whose room is open right now. */
    classes_live: number;
    class_enrollments: number;
    assessments_published: number;
    assessment_attempts: number;
  };
  pending: {
    tutor_applications: number;
    resource_reviews: number;
    pending_payments: number;
    attempts_awaiting_marking: number;
  };
  recent_7_days: { new_users: number; published_resources: number; uploads: number };
  resources_by_status: Partial<Record<ResourceStatus, number>>;
  resources_by_type: Partial<Record<ResourceContentType, number>>;
  users_by_role: Record<string, number>;
  top_subjects: {
    id: string;
    name: string;
    code: string;
    published_count: number;
    topic_count: number;
  }[];
  subscriptions: {
    by_status: Partial<Record<SubscriptionStatus, number>>;
    revenue: { collected: string; pending_amount: string; pending_count: number };
  };
  /** Rooms that are open right now, so the dashboard can show them first. */
  live_classes: DashboardClassRow[];
  recent_activity: ReportActivity[];
};


export type TutorReport = {
  totals: {
    resources: number;
    published: number;
    pending: number;
    drafts: number;
    rejected: number;
    downloads: number;
    views: number;
    uploads_last_7_days: number;
    classes_upcoming: number;
    /** Classes whose room is open right now. */
    classes_live: number;
    class_students: number;
    assessments: number;
    assessments_published: number;
    attempts_marked: number;
    submissions_awaiting_marking: number;
  };
  approval: {
    status: TutorApprovalStatus | null;
    assigned_subjects: { id: string; name: string }[];
  };
  resources_by_status: Partial<Record<ResourceStatus, number>>;
  top_resources: DashboardResourceCard[];
  /** Stays populated while a class is live, so the row never disappears mid-lesson. */
  upcoming_classes: DashboardClassRow[];
  /** The subset of classes whose room is open right now. */
  live_classes: DashboardClassRow[];
  upcoming_assessments: DashboardAssessmentRow[];
  recent_activity: ReportActivity[];
};

/** Compact assessment projection used by the dashboards. */
export type DashboardAssessmentRow = {
  id: string;
  title: string;
  kind: AssessmentKind;
  status: AssessmentWindowState;
  subject: string;
  opens_at: string;
  closes_at: string;
  pass_mark: number;
};

/** Compact class projection used by the dashboards. */
export type DashboardClassRow = {
  id: string;
  title: string;
  subject: string;
  topic: string;
  /** Level group the session is aimed at; empty for an open class. */
  level: string;
  tutor: string;
  starts_at: string;
  ends_at: string;
  status: ClassStatus;
  /** True while the room is open; these rows stay on the dashboard. */
  is_live: boolean;
  /** The viewer may open the room right now (hosts always can). */
  can_join: boolean;
  /** Zoom room state, blank when no room has been created yet. */
  meeting_status: ClassMeetingStatus;
  enrolled_count: number;
  capacity: number;
};


export type StudentReport = {
  totals: {
    published_resources: number;
    matching_resources: number;
    subjects: number;
    downloads: number;
    classes_enrolled: number;
    classes_attended: number;
    assessments_available: number;
    assessments_completed: number;
    average_assessment_score: number;
  };
  subscription: {
    plan: string | null;
    status: SubscriptionStatus | null;
    /** Separate from `status`: a suspended subscription is still `active`. */
    access_status: AccessStatus | null;
    outstanding_balance: string;
    current_period_end: string | null;
    days_remaining: number | null;
    /** Set while the current access comes from a free trial. */
    trial_end: string | null;
    trial_seconds_remaining: number | null;
    is_trial: boolean;
  };
  class_access: ClassAccess;
  assessment_access: ClassAccess;
  resource_access: ResourceAccess;
  upcoming_classes: DashboardClassRow[];
  upcoming_assessments: DashboardAssessmentRow[];
  profile: {
    academic_level: AcademicLevel | null;
    academic_level_label: string | null;
    subjects: { id: string; name: string }[];
  };
  resources_by_type: Partial<Record<ResourceContentType, number>>;
  newest_resources: DashboardResourceCard[];
  recommended_resources: DashboardResourceCard[];
  popular_resources: DashboardResourceCard[];
  recent_activity: ReportActivity[];
};

export type DashboardPayload =
  | ({ role: "admin" } & OverviewReport)
  | ({ role: "tutor" } & TutorReport)
  | ({ role: "student" } & StudentReport);

export type TutorSummary = {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  approval_status: TutorApprovalStatus;
  qualification: string;
  resources: number;
  published: number;
  downloads: number;
  joined_at: string;
  subjects: { id: string; name: string }[];
};

export type AdminUser = UserSummary & {
  primary_role?: string;
  tutor_status?: TutorApprovalStatus | null;
};

export type UserDetail = User & {
  phone: string;
  primary_role: string;
  student_profile: StudentProfile | null;
  tutor_profile: TutorProfile | null;
};



/* --------------------------------------------------------------- subscriptions */

/** Minimal identity shape returned by nested user references. */
export type PersonBrief = {
  id: string;
  email: string;
  full_name: string;
};

export type BillingPeriod =
  | "weekly"
  | "fortnightly"
  | "monthly"
  | "half_yearly"
  | "termly"
  | "yearly"
  | "custom";

export type PlanEntitlement = {
  key: string;
  label: string;
  limit_value: number | null;
  period: "month" | "total";
  is_unlimited: boolean;
};

export type PlanSummary = {
  id: string;
  name: string;
  code: string;
  slug: string;
  description: string;
  billing_period: BillingPeriod;
  duration_days: number;
  price_amount: string;
  currency: string;
  /** How many subjects the plan covers; `null` means every subject. */
  subject_limit: number | null;
  /** Server-rendered wording for `subject_limit`, e.g. "Up to 4 subjects". */
  subject_allowance_label: string;
  /** Whether the bundled entitlements grant live online classes. */
  includes_classes: boolean;
  /** Whether the gateway can collect the plan price right now. */
  gateway_available: boolean;
  /** Smallest up-front amount that starts a period, computed by the server. */
  deposit_amount: string;
  /** Remaining price after paying `deposit_amount`. */
  balance_after_deposit: string;
  /** Share of the price the deposit represents (1–99). */
  part_payment_percent: number;
  /** Days after activation before an unpaid balance pauses access. */
  balance_grace_days: number;
  trial_days: number;
  is_active: boolean;
  is_featured: boolean;
  order: number;
  subscribers_count: number;
  entitlements: PlanEntitlement[];
  created_at: string;
};

export type PlanDetail = PlanSummary & {
  created_by: string | null;
  updated_by: string | null;
  updated_at: string;
};

/** One active subject a cart may include; the package tier sets the price. */
export type BillingCatalogItem = {
  id: string;
  name: string;
  code: string;
};

/** One administrator-configured total for a cart of N subjects. */
export type BillingPackagePrice = {
  id: string;
  subject_count: number;
  price_amount: string;
  is_active: boolean;
};

/** The fixed trial contract: 48 hours, full access, once per student. */
export type BillingTrialSettings = {
  enabled: boolean;
  duration: number;
  duration_unit: "hours" | "days";
  duration_hours: number;
  duration_seconds: number;
  access_scope: "full" | "limit";
  /** Only meaningful when `access_scope` is `limit`. */
  features: TrialFeature[];
  all_subjects: boolean;
  once_per_student: boolean;
  allow_extension: boolean;
  requires_approval: boolean;
};

export type TrialFeature = "classes" | "assessments" | "resources";

/** Whether a particular student may start a trial, and why not when they may not. */
export type BillingTrialAvailability = BillingTrialSettings & {
  available: boolean;
  reason:
    | ""
    | "open_subscription"
    | "payment_in_progress"
    | "trial_already_used";
  message: string;
  already_used: boolean;
};

export type BillingCatalog = {
  currency: string;
  duration_weeks: number;
  duration_days: number;
  part_payment_enabled: boolean;
  part_payment_percent: number;
  balance_grace_days: number;
  class_limit: number | null;
  assessment_limit: number | null;
  trial: BillingTrialSettings;
  /** Package totals the console has configured; empty until an admin adds one. */
  package_prices: BillingPackagePrice[];
  updated_at: string;
  subjects: BillingCatalogItem[];
};

export type BillingQuoteSubject = {
  id: string;
  name: string;
  code: string;
  price_amount: string;
};

/** Every amount here is calculated by the server. */
export type BillingQuote = {
  subject_count: number;
  duration_weeks: number;
  duration_days: number;
  subjects: BillingQuoteSubject[];
  total_amount: string;
  currency: string;
  part_payment_allowed: boolean;
  part_payment_percent: number;
  deposit_amount: string;
  balance_after_deposit: string;
  balance_grace_days: number;
  gateway_available: boolean;
  /** A matching package tier set the total; the line amounts are its split. */
  package: {
    applies: boolean;
    subject_count: number;
    price_amount: string | null;
  };
  /** Whether this student may take a trial on this cart instead of paying now. */
  trial: BillingTrialAvailability & { eligible_subject_ids: string[] };
};

export type BillingConfigurationInput = {
  currency?: string;
  duration_weeks?: number;
  part_payment_enabled?: boolean;
  part_payment_percent?: number;
  balance_grace_days?: number;
  class_limit?: number | null;
  assessment_limit?: number | null;
  /** Upserted by `subject_count`; omitted tiers are left untouched. */
  package_prices?: {
    subject_count: number;
    price_amount: string;
    is_active: boolean;
  }[];
};

export type SubscriptionStatus =
  | "pending_payment"
  | "trial_pending"
  | "trialing"
  | "active"
  | "cancelled"
  | "expired";

/**
 * Whether a live subscription's entitlements are usable. A student who still
 * owes part of the price keeps the subscription (and its seat) while access is
 * paused; settling the balance restores it.
 */
export type AccessStatus = "active" | "suspended";

export type SubscriptionSource = "purchase" | "admin_grant" | "trial";

export type PlanChangeTiming = "immediate" | "period_end";

export type PaymentStatus = "pending" | "paid" | "rejected" | "failed";

export type PaymentPurpose = "renewal" | "plan_change" | "balance";

/** MarzPay collects mobile money only; there is no card, bank or cash path. */
export type PaymentMethod = "mobile_money";

/** Who captured the money: the payment gateway, or a legacy manual row. */
export type PaymentProvider = "manual" | "marzpay";

export type PaymentSummary = {
  id: string;
  subscription: string;
  subscription_plan: string;
  student: PersonBrief;
  purpose: PaymentPurpose;
  purpose_label: string;
  amount: string;
  amount_label: string;
  currency: string;
  method: PaymentMethod;
  method_label: string;
  provider: PaymentProvider;
  provider_label: string;
  /** The provider's own transaction id; empty until the provider answers. */
  provider_reference: string;
  /** The provider's raw status word, kept for support. */
  provider_status: string;
  is_gateway: boolean;
  /** Wallet the collection was sent to; empty for legacy manual rows. */
  phone_number: string;
  reference: string;
  receipt_number: string;
  note: string;
  failure_reason: string;
  status: PaymentStatus;
  status_label: string;
  paid_at: string | null;
  confirmed_at: string | null;
  confirmed_by: string | null;
  /** Set once the subscription side of this payment has been applied. */
  applied_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PaymentDetail = PaymentSummary & {
  subscription_status: SubscriptionStatus;
  subscription_plan_id: string;
  student_id: string;
};

/** What the client needs to finish a collection on the provider's side. */
export type GatewayInstruction = {
  payment: PaymentDetail;
  provider_reference: string;
  provider_status: string;
};

/** Compact payload returned while polling one gateway payment. */
export type PaymentStatusSnapshot = {
  id: string;
  status: PaymentStatus;
  status_label: string;
  provider: PaymentProvider;
  provider_label: string;
  provider_status: string;
  provider_reference: string;
  is_gateway: boolean;
  amount: string;
  amount_label: string;
  currency: string;
  method: PaymentMethod;
  method_label: string;
  reference: string;
  receipt_number: string;
  failure_reason: string;
  paid_at: string | null;
  created_at: string;
  subscription_status: SubscriptionStatus;
  current_period_end: string | null;
};

/** Printable proof of payment; only confirmed payments have one. */
export type PaymentReceipt = {
  receipt_number: string;
  issued_at: string | null;
  payment_id: string;
  status: PaymentStatus;
  status_label: string;
  amount: string;
  amount_label: string;
  currency: string;
  method: PaymentMethod;
  method_label: string;
  provider: PaymentProvider;
  provider_label: string;
  provider_reference: string;
  reference: string;
  paid_at: string | null;
  student: { id: string; name: string; email: string };
  plan: {
    id: string;
    name: string;
    billing_period: BillingPeriod;
    duration_days: number;
    duration_weeks?: number | null;
  };
  subscription: {
    id: string;
    status: SubscriptionStatus;
    period_start: string | null;
    period_end: string | null;
  };
  issuer: { name: string };
};

/** Outcome of an administrator reconciliation sweep. */
export type PaymentReconcileSummary = {
  checked: number;
  updated: number;
  failed: number;
  errors: number;
};

/** One subject line in a subscription, with its immutable price snapshot. */
export type SubscriptionSubjectBrief = {
  id: string;
  name: string;
  code: string;
  price_amount: string;
};

export type SubscriptionSummary = {
  id: string;
  user: PersonBrief;
  /** Legacy plan-backed rows only; new subscriptions are subject-priced. */
  plan: PlanSummary | null;
  /** Human wording for either the legacy plan or the subject cart. */
  display_name: string;
  subject_count: number;
  /** Snapshot: length of the paid period, in weeks. */
  duration_weeks: number | null;
  /** Snapshot: the package total charged once for the period. */
  price_amount: string;
  currency: string;
  effective_currency: string;
  effective_price: string;
  price_label: string;
  /** Server rule: only 2+ subjects, when enabled, allow a deposit. */
  part_payment_allowed: boolean;
  deposit_amount: string;
  balance_after_deposit: string;
  part_payment_percent: number;
  balance_grace_days: number;
  status: SubscriptionStatus;
  /** Separate from `status`: a suspended subscription is still `active`. */
  access_status: AccessStatus;
  access_status_label: string;
  source: SubscriptionSource;
  /** Subjects the plan covers; empty when the plan includes every subject. */
  subjects: SubscriptionSubjectBrief[];
  /** A plan change awaiting its payment, if any. */
  pending_plan: PlanSummary | null;
  started_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  trial_end: string | null;
  /** When the trial clock started; kept after conversion for reporting. */
  trial_started_at: string | null;
  /** When the trial became a paid period; null while it is still a trial. */
  trial_converted_at: string | null;
  is_trial: boolean;
  /** Seconds left on a running trial, for a live countdown. */
  trial_seconds_remaining: number | null;
  cancel_at_period_end: boolean;
  days_remaining: number | null;
  is_live: boolean;
  /** Still owed for the current period after a part payment. */
  outstanding_balance: string;
  balance_label: string;
  balance_due_at: string | null;
  balance_settled_at: string | null;
  access_suspended_at: string | null;
  access_suspend_reason: string;
  created_at: string;
};

export type SubscriptionDetail = SubscriptionSummary & {
  cancelled_at: string | null;
  cancel_reason: string;
  latest_payment: PaymentSummary | null;
  /** Billing record for the period, once a settlement issued one. */
  invoice: InvoiceSummary | null;
  /** Up to ten most recent payments, newest first. */
  payments: PaymentSummary[];
  plan_change_effective: PlanChangeTiming;
  plan_change_effective_label: string;
  plan_change_requested_at: string | null;
  updated_at: string;
};

export type EntitlementUsage = {
  key: string;
  label: string;
  limit_value: number | null;
  period: string;
  used: number | null;
  remaining: number | null;
};

export type ClassAccess = {
  allowed: boolean;
  reason: string;
  message: string;
  limit_value: number | null;
  used: number;
  remaining: number | null;
  /** Subjects this plan unlocks; empty when it covers every subject. */
  covered_subject_ids: string[];
  covers_all_subjects: boolean;
};

/** Part-payment state exposed alongside the caller's subscription. */
export type SubscriptionAccessState = {
  status: AccessStatus | null;
  status_label: string | null;
  suspended_at: string | null;
  suspend_reason: string;
  outstanding_balance: string;
  outstanding_balance_label: string;
  balance_due_at: string | null;
};

export type MySubscription = {
  subscription: SubscriptionDetail | null;
  /** Trial state, present while a trial is running or just converted. */
  trial: TrialSummary | null;
  /** Whether this student may start the one-time trial, and why not when not. */
  trial_availability: BillingTrialAvailability;
  entitlements: EntitlementUsage[];
  class_access: ClassAccess;
  resource_access: ResourceAccess;
  covered_subject_ids: string[];
  covers_all_subjects: boolean;
  access: SubscriptionAccessState;
  open_invoice: InvoiceSummary | null;
  pending_payment: PaymentDetail | null;
};

/** Trial status shown on the student's subscription page. */
export type TrialSummary = {
  status: TrialStatus | null;
  reference: string;
  requires_approval: boolean;
  timer_running: boolean;
  started_at: string | null;
  expires_at: string | null;
  seconds_remaining: number | null;
  converted_at: string | null;
  duration_hours: number | null;
  subject_names: string;
  allow_extension: boolean;
};

export type TrialStatus =
  | "pending_approval"
  | "active"
  | "converted"
  | "expired"
  | "cancelled";

/** One row of the console's trial ledger. */
export type TrialEnrollment = {
  id: string;
  reference: string;
  student: PersonBrief;
  status: TrialStatus;
  status_label: string;
  subscription: string | null;
  converted_subscription_id: string | null;
  subject_names: string;
  subject_count: number;
  duration_hours: number;
  access_scope: "full" | "limit";
  access_scope_label: string;
  features: TrialFeature[];
  activated_at: string | null;
  expires_at: string | null;
  original_expires_at: string | null;
  converted_at: string | null;
  seconds_remaining: number | null;
  approved_by: string | null;
  approved_at: string | null;
  approval_note: string;
  reason: string;
  created_at: string;
};

export type TrialEnrollmentDetail = TrialEnrollment & { updated_at: string };

/** Whether the caller may open resource details, previews and downloads. */
export type ResourceAccess = {
  allowed: boolean;
  reason: string;
  message: string;
  /** Subjects this plan unlocks; empty when it covers every subject. */
  covered_subject_ids: string[];
  covers_all_subjects: boolean;
};

export type InvoiceStatus = "open" | "paid" | "void";

/** The billing record behind one subscription period. */
export type InvoiceSummary = {
  id: string;
  number: string;
  subscription: string;
  subscription_plan: string;
  student: PersonBrief;
  status: InvoiceStatus;
  status_label: string;
  currency: string;
  total_amount: string;
  total_label: string;
  amount_paid: string;
  balance_amount: string;
  balance_label: string;
  is_partially_paid: boolean;
  issued_at: string;
  due_at: string | null;
  settled_at: string | null;
  created_at: string;
};

export type InvoiceDetail = InvoiceSummary & {
  note: string;
  issued_by: string | null;
  updated_at: string;
};



/* --------------------------------------------------------------------- classes */

/** Zoom is the only classroom: meetings are booked on licensed host accounts. */
export type MeetingProvider = "zoom";

export type ClassStatus = "scheduled" | "live" | "completed" | "cancelled";

export type EnrollmentStatus = "enrolled" | "attended" | "no_show" | "cancelled";

export type ClassSubjectBrief = { id: string; name: string; code: string };

export type ClassTopicBrief = { id: string; title: string };

export type ClassLevelBrief = { id: string; name: string; slug: string };

export type ClassSummary = {
  id: string;
  title: string;
  description: string;
  tutor: PersonBrief;
  subject: ClassSubjectBrief;
  topic: ClassTopicBrief | null;
  level: ClassLevelBrief | null;
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  capacity: number;
  enrolled_count: number;
  materials_count: number;
  /** Visible student notes on this class (hidden ones are excluded). */
  comments_count: number;
  seats_remaining: number;
  requires_subscription: boolean;
  /** The lesson is recorded when the server has cloud recording switched on. */
  recording_enabled: boolean;
  meeting_provider: MeetingProvider;
  status: ClassStatus;
  is_enrolled: boolean;
  enrollment_status: EnrollmentStatus | null;
  can_join: boolean;
  /** False when the class is aimed at another level group than the student's. */
  level_match: boolean;
  /** Why a Join press would be refused; `""` when it would not. */
  join_blocked_reason: ClassJoinBlockReason;
  created_at: string;
};

/**
 * Machine reason the API would refuse a Join press.
 *
 * Being off the roster is not one of them: while the classroom is open, pressing
 * Join takes a seat (walk-in admission).
 */
export type ClassJoinBlockReason = "" | "cancelled" | "ended" | "class_full" | "level_mismatch";

/**
 * Why a lesson has no recording to watch.
 *
 * `class_not_finished` is the ordinary state before the bell, `recording_disabled`
 * means nobody asked Zoom to record, and `pending` means Zoom has not delivered
 * the file yet. `not_recorded` covers a class that never had a Zoom room.
 */
export type ClassRecordingReason =
  | ""
  | "recording_disabled"
  | "class_not_finished"
  | "pending"
  | "not_recorded";

/**
 * The lesson recording as the classroom shows it.
 *
 * The video lives on Zoom, so this carries the share link and the passcode Zoom
 * set; both are only released to the tutor, an administrator or a student who had
 * a seat, and only once the lesson has ended.
 */
export type ClassRecording = {
  available: boolean;
  reason: ClassRecordingReason;
  watch_url: string;
  passcode: string;
  size_bytes: number;
  recorded_at: string | null;
  recording_enabled: boolean;
};

/** `mode: "internal"` means the platform owns the room and students need a join session. */
export type ClassMeetingMode = "host" | "internal" | "none";

export type ClassMeetingStatus = "" | "pending" | "created" | "failed" | "ended" | "cancelled";

/**
 * Safe projection of a class' Zoom room. It carries no meeting number, passcode
 * or join URL: those are credentials handed to the in-page SDK only.
 */
export type ClassMeetingState = {
  provider: MeetingProvider;
  mode: ClassMeetingMode;
  status: ClassMeetingStatus;
  /** True once a real Zoom meeting has been provisioned for the class. */
  has_room: boolean;
  /** Zoom session name; host-only, blanked for students. */
  room_name: string;
  /** Always `"private"`: the classroom is admission-gated, never a public link. */
  privacy: string;
  /** The in-page Meeting SDK call can be embedded. */
  embed_enabled: boolean;
  last_error: string;
  attempts: number;
  created_at: string | null;
  ended_at: string | null;
  last_synced_at: string | null;
};

export type ClassDetail = ClassSummary & {
  meeting: ClassMeetingState;
  join_opens_at: string;
  join_closes_at: string;
  cancel_reason: string;
  created_by: string | null;
  updated_at: string;
};

export type ClassCommentStatus = "visible" | "hidden";

/**
 * The single note a student leaves after a class. Feedback is private to the
 * programme team: the author sees only their own row, the host of the class sees
 * none, and administrators read and moderate every row from Admin → Comments.
 */
export type ClassComment = {
  id: string;
  online_class: string;
  student: PersonBrief;
  body: string;
  status: ClassCommentStatus;
  status_label: string;
  moderated_by: string | null;
  moderated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ClassCommentList = {
  class_id: string;
  /** Only administrators may hide/restore notes; a host always reads `false`. */
  can_moderate: boolean;
  /** The caller may post (or replace) their own note right now. */
  can_comment: boolean;
  count: number;
  /** The caller's own note, so the editor can be prefilled. */
  mine: ClassComment | null;
  results: ClassComment[];
};

/** One row of the admin comment queue: the class and author come inline. */
export type AdminClassComment = {
  id: string;
  online_class: {
    id: string;
    title: string;
    starts_at: string;
    status: ClassStatus;
    tutor: PersonBrief;
  };
  student: PersonBrief;
  body: string;
  status: ClassCommentStatus;
  status_label: string;
  moderated_by: string | null;
  moderated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ClassCommentCounts = {
  total: number;
  visible: number;
  hidden: number;
};

/** A finished class the caller sat but has not reviewed yet. */
export type CommentAwaitingClass = {
  id: string;
  title: string;
  subject: string;
  level: string;
  tutor: string;
  starts_at: string;
  ends_at: string;
};

/** The student's own feedback page: what they wrote, and what still awaits. */
export type MyCommentsOverview = {
  comments: AdminClassComment[];
  awaiting: CommentAwaitingClass[];
  /** Real totals; the lists above are capped per page. */
  counts: { written: number; awaiting: number };
};

/**
 * A host's join response. Students get an empty `signature` and a single-use
 * session that `/classes/join-sessions/<id>/authorize/` exchanges for the
 * participant credential; no meeting link is ever part of this payload.
 */
export type ClassMeeting = {
  id: string;
  class_id: string;
  title: string;
  meeting_provider: MeetingProvider;
  mode: ClassMeetingMode;
  meeting_status: ClassMeetingStatus;
  has_room: boolean;
  join_session_id: string | null;
  join_token: string | null;
  join_path: string | null;
  expires_at: string | null;
  /**
   * Host gets a Meeting SDK signature scoped to one Zoom meeting. Students
   * receive a participant (role 0) signature only after the join session is
   * consumed; it never carries the host's ZAK.
   */
  signature: string | null;
  /** Meeting topic retained for display; not a credential. */
  topic: string;
  /** Zoom `role`: 1 = host, 0 = participant. */
  role: number;
  /** Host-only Zoom Access Key passed to the SDK alongside the signature. */
  zak: string;
  /** Zoom SDK key (Client ID) that must accompany the signature in `join()`. */
  sdk_key: string;
  /** Zoom meeting number (`mn`) the signature is scoped to. */
  meeting_number: string;
  /** Passcode Zoom assigned to the meeting; host-only, blank for a student. */
  meeting_passcode: string;
  user_name: string;
  is_owner: boolean;
  token_expires_at: string | null;
  embed_enabled: boolean;
  starts_at: string;
  ends_at: string;
  join_opens_at: string;
  join_closes_at: string;
};

export type JoinSessionGrant = {
  class_id: string;
  title: string;
  provider: MeetingProvider;
  /** True when the browser can render the call in-page; always true for Zoom. */
  embed_enabled: boolean;
  expires_at: string;
  /** Meeting SDK signature scoped to this meeting. */
  signature: string | null;
  /** Meeting topic retained for display; not a credential. */
  topic: string;
  /** Zoom `role`: 1 = host, 0 = participant. */
  role: number;
  /** Always empty for a participant; a host's ZAK never reaches a student. */
  zak: string;
  /** Zoom SDK key (Client ID) that must accompany the signature in `join()`. */
  sdk_key: string;
  /** Zoom meeting number (`mn`) the signature is scoped to. */
  meeting_number: string;
  /** Passcode Zoom assigned to the meeting. */
  meeting_passcode: string;
  user_name: string;
  is_owner: boolean;
  token_expires_at: string | null;
};

/* --------------------------------------------------------------- zoom meetings */

export type ZoomConnectionStatus = "connected" | "expired" | "revoked" | "error";

/** One licensed Zoom host the platform books meetings on. */
export type ZoomHostAccount = {
  id: string;
  label: string;
  zoom_email: string;
  zoom_user_id: string;
  status: ZoomConnectionStatus;
  status_label: string;
  connected_at: string | null;
  last_refreshed_at: string | null;
  token_expires_at: string | null;
  /** Server-computed: the cached access token is already past its expiry. */
  token_expired: boolean;
  last_error: string;
  is_usable: boolean;
  /** Scopes Zoom actually granted for this host. */
  scopes: string[];
  /** Title of the class this host is serving right now; empty when it is free. */
  busy_with: string;
  /** The tutor this host is dedicated to; `null` means it serves the shared pool. */
  tutor: PersonBrief | null;
};

export type ZoomStatus = {
  configured: boolean;
  redirect_uri: string;
  scopes: string[];
  webhook_url: string;
  hosts: ZoomHostAccount[];
  usable_hosts: number;
};

export type ZoomAuthorization = {
  authorization_url: string;
  expires_at: string;
  redirect_uri: string;
  /** The tutor the host will be bound to once Zoom redirects back. */
  tutor: PersonBrief | null;
};

export type MeetingAttendanceStatus =
  | "pending"
  | "present"
  | "late"
  | "absent"
  | "left_early"
  | "excused";

export type MeetingAttendanceSource = "zoom" | "manual" | "system";

export type MeetingAttendanceRow = {
  id: string;
  student: PersonBrief;
  status: MeetingAttendanceStatus;
  status_label: string;
  source: MeetingAttendanceSource;
  source_label: string;
  joined_at: string | null;
  left_at: string | null;
  duration_seconds: number;
  participant_name: string;
  notes: string;
  adjusted_by: string | null;
  adjusted_at: string | null;
  updated_at: string;
};

export type MeetingAttendanceList = {
  class_id: string;
  meeting: ClassMeetingState;
  results: MeetingAttendanceRow[];
};

export type MeetingAttendanceSyncResult = MeetingAttendanceList & {
  synced: number;
  skipped: boolean;
  reason?: "no_meeting" | "zoom_no_presence";
  message?: string;
  counts: Partial<Record<MeetingAttendanceStatus, number>>;
};

export type RosterEntry = {
  enrollment_id: string;
  student: PersonBrief;
  status: EnrollmentStatus;
  joined_at: string | null;
  marked_at: string | null;
  marked_by: string | null;
  /** False when this seat was taken for another level group than the student's. */
  level_match: boolean;
};

export type ClassRoster = {
  class_id: string;
  capacity: number;
  enrolled_count: number;
  results: RosterEntry[];
};

export type AttendanceResult = ClassRoster & { updated: number };

export type ClassMaterialKind = "file" | "link";

export type ClassMaterial = {
  id: string;
  online_class: string;
  kind: ClassMaterialKind;
  kind_label: string;
  title: string;
  description: string;
  url: string;
  external_url: string;
  original_name: string;
  size_bytes: number;
  size_label: string;
  mime_type: string;
  created_by: string | null;
  created_at: string;
};

export type ClassMaterialList = {
  class_id: string;
  can_manage: boolean;
  count: number;
  results: ClassMaterial[];
};

/* --------------------------------------------------------------- notifications */

export type NotificationCategory =
  | "class"
  | "subscription"
  | "resource"
  | "assessment"
  | "account"
  | "system";

export type NotificationItem = {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  action_url: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};

export type NotificationPreferences = {
  in_app_enabled: boolean;
  email_enabled: boolean;
  class_updates: boolean;
  subscription_updates: boolean;
  resource_updates: boolean;
  assessment_updates: boolean;
  updated_at: string;
};

export type UnreadNotificationCount = { unread: number };


/* --------------------------------------------------------------- assessments */

export type AssessmentKind =
  | "quiz"
  | "assignment"
  | "practice"
  | "topic_test"
  | "continuous_assessment"
  | "exam"
  | "mock_exam"
  | "scenario_based"
  | "practical"
  | "revision";
export type AssessmentStatus = "draft" | "published" | "closed" | "archived";
export type AssessmentWindowState = AssessmentStatus | "upcoming" | "open" | "expired";
export type QuestionKind = "multiple_choice" | "true_false" | "short_answer" | "essay";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type AttemptStatus =
  | "in_progress"
  | "submitted"
  | "marking_in_progress"
  | "awaiting_review"
  | "graded"
  | "awaiting_publication"
  | "returned"
  | "returned_for_resubmission"
  | "expired";
export type SubmissionMethod = "online" | "paper" | "hybrid";
export type AnswerKind = "text" | "short" | "numeric" | "essay" | "drawing";
export type AssessmentFileKind = "brief" | "attachment";
export type PastPaperStatus = "draft" | "published";

export type AssessmentFile = {
  id: string;
  kind: AssessmentFileKind;
  kind_label: string;
  title: string;
  description: string;
  url: string;
  original_name: string;
  size_bytes: number;
  mime_type: string;
  created_at: string;
};

export type AssessmentTarget = {
  id: string;
  student: PersonBrief | null;
  academic_level: AcademicLevel | "";
  academic_level_label: string | null;
  online_class: string | null;
  online_class_title: string | null;
  due_at: string | null;
  created_at: string;
};

export type AssessmentSummary = {
  id: string;
  title: string;
  kind: AssessmentKind;
  kind_label: string;
  status: AssessmentStatus;
  status_label: string;
  subject: ClassSubjectBrief;
  topic: ClassTopicBrief | null;
  owner: PersonBrief;
  academic_level: AcademicLevel | "";
  academic_level_label: string | null;
  opens_at: string;
  closes_at: string;
  duration_minutes: number | null;
  pass_mark: number;
  max_attempts: number;
  question_count: number;
  total_marks: number;
  attempt_count: number;
  targets_count: number;
  requires_subscription: boolean;
  show_results_immediately: boolean;
  results_visible: boolean;
  results_published_at: string | null;
  window_state: AssessmentWindowState;
  my_attempts: number;
  best_percentage: number | null;
  active_attempt_id: string | null;
  can_attempt: boolean;
  published_at: string | null;
  created_at: string;
};

export type ScenarioFormat = "plain" | "markdown";

export type QuestionPart = {
  id: string;
  label: string;
  prompt: string;
  answer_kind: AnswerKind;
  answer_kind_label: string;
  marks: string;
  order: number;
  expected_answer?: string;
};

export type MarkingCriterion = {
  id: string;
  part: string | null;
  label: string;
  description: string;
  guidance: string;
  max_marks: string;
  order: number;
};

export type QuestionStimulusFile = {
  id: string;
  part: string | null;
  kind: "stimulus" | "diagram";
  kind_label: string;
  title: string;
  description: string;
  url: string;
  original_name: string;
  size_bytes: number;
  mime_type: string;
  created_at: string;
};

export type AssessmentQuestionLink = {
  question: string;
  text: string;
  scenario: string;
  scenario_format: ScenarioFormat;
  kind: QuestionKind;
  kind_label: string;
  difficulty: QuestionDifficulty;
  marks: number;
  parts_marks: number;
  order: number;
  answer_key: string;
  explanation: string;
  choices: { id: string; text: string; is_correct: boolean }[];
  parts: QuestionPart[];
  criteria: MarkingCriterion[];
  files: QuestionStimulusFile[];
};

export type AssessmentVersionSummary = {
  id: string;
  version: number;
  question_count: number;
  total_marks: string;
  note: string;
  created_by_email: string | null;
  created_at: string;
};

export type AssessmentDetail = AssessmentSummary & {
  description: string;
  instructions: string;
  shuffle_questions: boolean;
  allow_text_submission: boolean;
  allow_file_submission: boolean;
  allow_image_submission: boolean;
  allowed_file_types: string[];
  max_files: number;
  max_file_mb: number;
  paper_requires_cover_page: boolean;
  resubmission_allowed: boolean;
  max_resubmissions: number;
  closed_at: string | null;
  targets: AssessmentTarget[];
  files: AssessmentFile[];
  questions: AssessmentQuestionLink[];
  versions: AssessmentVersionSummary[];
  updated_at: string;
};

export type AssessmentAccess = {
  allowed: boolean;
  reason: string;
  message: string;
  limit_value: number | null;
  used: number;
  remaining: number | null;
};


export type StudentAssessment = {
  id: string;
  title: string;
  instructions: string;
  kind: AssessmentKind;
  kind_label: string;
  subject: ClassSubjectBrief;
  topic: ClassTopicBrief | null;
  academic_level: AcademicLevel | "";
  academic_level_label: string | null;
  opens_at: string;
  closes_at: string;
  duration_minutes: number | null;
  pass_mark: number;
  max_attempts: number;
  question_count: number;
  total_marks: number;
  requires_subscription: boolean;
  show_results_immediately: boolean;
  results_visible: boolean;
  allow_text_submission: boolean;
  allow_file_submission: boolean;
  allow_image_submission: boolean;
  allowed_file_types: string[];
  max_files: number;
  max_file_mb: number;
  paper_requires_cover_page: boolean;
  resubmission_allowed: boolean;
  files: AssessmentFile[];
  window_state: AssessmentWindowState;
  attempts_used: number;
  active_attempt_id: string | null;
  can_attempt: boolean;
  subscription: { allowed: boolean; reason: string; message: string } | null;
};

export type QuestionChoice = {
  id: string;
  text: string;
  is_correct: boolean;
  order: number;
};

export type QuestionSummary = {
  id: string;
  text: string;
  scenario: string;
  scenario_format: ScenarioFormat;
  scenario_format_label: string;
  kind: QuestionKind;
  kind_label: string;
  difficulty: QuestionDifficulty;
  difficulty_label: string;
  default_marks: number;
  total_marks: number;
  subject: ClassSubjectBrief;
  topic: ClassTopicBrief | null;
  owner: PersonBrief;
  is_active: boolean;
  choices_count: number;
  parts_count: number;
  criteria_count: number;
  usage_count: number;
  created_at: string;
};

export type QuestionDetail = QuestionSummary & {
  answer_key: string;
  explanation: string;
  choices: QuestionChoice[];
  parts: QuestionPart[];
  criteria: MarkingCriterion[];
  files: QuestionStimulusFile[];
  updated_at: string;
};

export type AttemptAssessmentBrief = {
  id: string;
  title: string;
  kind: AssessmentKind;
  kind_label: string;
  subject: ClassSubjectBrief;
  pass_mark: number;
  opens_at: string;
  closes_at: string;
  allow_file_submission: boolean;
  allow_image_submission: boolean;
  allow_text_submission: boolean;
  allowed_file_types: string[];
  max_files: number;
  max_file_mb: number;
  paper_requires_cover_page: boolean;
};

export type AttemptSummary = {
  id: string;
  assessment: AttemptAssessmentBrief;
  student: PersonBrief;
  attempt_number: number;
  status: AttemptStatus;
  status_label: string;
  started_at: string;
  expires_at: string | null;
  submitted_at: string | null;
  graded_at: string | null;
  returned_at: string | null;
  score: string;
  max_score: string;
  percentage: string;
  passed: boolean;
  graded_by: string | null;
  files_count: number;
  results_released: boolean;
};

export type AttemptFile = {
  id: string;
  kind: "answer_page" | "combined_pdf" | "attachment";
  kind_label: string;
  url: string;
  original_name: string;
  size_bytes: number;
  mime_type: string;
  page_number: number;
  rotation: number;
  width: number | null;
  height: number | null;
  caption: string;
  answer: string | null;
  created_at: string;
};


/** A sub-question as the runner sees it: the prompt, never the expected answer. */
export type StudentQuestionPart = {
  id: string;
  label: string;
  prompt: string;
  answer_kind: AnswerKind;
  marks: string | number;
};

export type StudentSavedPart = {
  part: string;
  text_answer: string;
};

export type StudentQuestion = {
  question: string;
  position: number;
  text: string;
  scenario: string;
  scenario_format: ScenarioFormat;
  kind: QuestionKind;
  marks: number;
  choices: { id: string; text: string }[];
  parts: StudentQuestionPart[];
  /** Live stimulus files with URLs the media route can serve. */
  files: QuestionStimulusFile[];
  saved_choice_ids: string[];
  saved_text: string;
  saved_parts: StudentSavedPart[];
  correct_choice_ids?: string[];
  answer_key?: string;
  explanation?: string;
  awarded_marks?: number | null;
  is_correct?: boolean | null;
  feedback?: string;
};

export type StudentAttempt = {
  id: string;
  assessment: AttemptAssessmentBrief;
  attempt_number: number;
  status: AttemptStatus;
  status_label: string;
  started_at: string;
  expires_at: string | null;
  last_saved_at: string | null;
  submitted_at: string | null;
  graded_at: string | null;
  returned_at: string | null;
  remaining_seconds: number | null;
  server_now: string;
  results_released: boolean;
  score: number | null;
  max_score: number | null;
  percentage: number | null;
  passed: boolean | null;
  feedback: string;
  questions: StudentQuestion[];
  files: AttemptFile[];
  /** Assessment brief and supporting documents, readable during the attempt. */
  documents: AssessmentFile[];
};

export type AnswerPartReview = {
  part: string;
  text_answer: string;
  awarded_marks: number | null;
  is_correct: boolean | null;
  feedback: string;
};

export type CriterionMarkReview = {
  criterion: string;
  answer_part: string | null;
  awarded_marks: number;
  comment: string;
};

export type AttemptAnswerReview = {
  id: string;
  question: {
    id: string;
    text: string;
    scenario: string;
    scenario_format: ScenarioFormat;
    kind: QuestionKind;
    marks: number;
    choices: { id: string; text: string }[];
    correct_choice_ids: string[];
    answer_key: string;
    explanation: string;
    parts: QuestionPart[];
    criteria: MarkingCriterion[];
    files: QuestionStimulusFile[];
  };
  text_answer: string;
  awarded_marks: string | null;
  is_correct: boolean | null;
  auto_graded: boolean;
  feedback: string;
  part_answers: AnswerPartReview[];
  criterion_marks: CriterionMarkReview[];
};

export type AttemptDetail = AttemptSummary & {
  answers: AttemptAnswerReview[];
  files: AttemptFile[];
  feedback: string;
  last_saved_at: string | null;
};

export type AssessmentQuestionStat = {
  question: string;
  text: string;
  marks: number;
  answered: number;
  correct: number;
  average_marks: number;
};

export type AssessmentAnalytics = {
  eligible_students: number;
  students_started: number;
  students_not_started: number;
  attempts: number;
  submitted: number;
  in_progress: number;
  awaiting_marking: number;
  marked: number;
  passed: number;
  average_percentage: number;
  highest_percentage: number;
  lowest_percentage: number;
  pass_rate: number;
  score_distribution: { band: string; count: number }[];
  question_stats: AssessmentQuestionStat[];
};

export type PastPaperFile = {
  id: string;
  url: string;
  is_primary: boolean;
  original_name: string;
  size_bytes: number;
  mime_type: string;
  created_at: string;
};

export type PastPaperSummary = {
  id: string;
  exam_title: string;
  year: number;
  paper_label: string;
  description: string;
  subject: ClassSubjectBrief;
  topic: ClassTopicBrief | null;
  owner: PersonBrief;
  status: PastPaperStatus;
  status_label: string;
  files_count: number;
  download_count: number;
  has_practice: boolean;
  published_at: string | null;
  created_at: string;
};

export type PastPaperDetail = PastPaperSummary & {
  instructions: string;
  files: PastPaperFile[];
  practice_assessment: { id: string; title: string; status: AssessmentStatus } | null;
  updated_at: string;
};

/* ------------------------------------------------------- marking centre */

export type AnnotationKind =
  | "highlight"
  | "underline"
  | "strikethrough"
  | "comment"
  | "stamp"
  | "freehand"
  | "arrow";

export type AnnotationStyle =
  | "primary"
  | "warning"
  | "success"
  | "destructive"
  | "muted";

export type AnnotationRect = { x: number; y: number; w: number; h: number };

/** Normalised 0–1 geometry; rectangles for area marks, points for strokes. */
export type AnnotationGeometry = {
  rect?: AnnotationRect;
  points?: [number, number][];
};

export type SubmissionAnnotation = {
  id: string;
  answer: string | null;
  file: string | null;
  page_number: number;
  kind: AnnotationKind;
  kind_label: string;
  style: AnnotationStyle;
  style_label: string;
  geometry: AnnotationGeometry;
  text: string;
  marks_delta: string | null;
  is_visible_to_student: boolean;
  created_at: string;
};

export type MarkingSessionStatus = "open" | "in_progress" | "completed" | "reopened";

export type MarkingSession = {
  id: string;
  marker: PersonBrief;
  status: MarkingSessionStatus;
  started_at: string;
  completed_at: string | null;
  last_activity_at: string;
  time_spent_seconds: number;
  private_notes: string;
  checklist: Record<string, boolean>;
};

export type MarkingSummary = {
  pending: number;
  unstarted: number;
  in_progress: number;
  awaiting_publication: number;
  completed_today: number;
  total: number;
};

export type MarkingQueueRow = {
  id: string;
  student: PersonBrief;
  assessment: AttemptAssessmentBrief;
  attempt_number: number;
  status: AttemptStatus;
  status_label: string;
  submission_method: SubmissionMethod;
  submission_method_label: string;
  started_at: string;
  submitted_at: string | null;
  graded_at: string | null;
  marking_started_at: string | null;
  score: string;
  max_score: string;
  percentage: string;
  page_count: number;
  annotation_count: number;
  needs_marking: boolean;
};

export type MarkingWorkspaceAttempt = {
  id: string;
  attempt_number: number;
  status: AttemptStatus;
  status_label: string;
  submission_method: SubmissionMethod;
  submission_method_label: string;
  student: PersonBrief;
  started_at: string;
  submitted_at: string | null;
  graded_at: string | null;
  marking_started_at: string | null;
  score: number;
  max_score: number;
  percentage: number;
  passed: boolean;
  feedback: string;
  paper_metadata: Record<string, unknown>;
  resubmission_count: number;
  results_released: boolean;
};

export type MarkingWorkspace = {
  attempt: MarkingWorkspaceAttempt;
  assessment: AttemptAssessmentBrief;
  answers: AttemptAnswerReview[];
  files: AttemptFile[];
  annotations: SubmissionAnnotation[];
  session: MarkingSession | null;
};

export type CriterionMarkInput = {
  criterion: string;
  awarded_marks?: number;
  comment?: string;
};

export type PartMarkInput = {
  part: string;
  awarded_marks?: number | null;
  feedback?: string;
  criteria?: CriterionMarkInput[];
};

export type AnswerMarkInput = {
  answer: string;
  awarded_marks?: number | null;
  feedback?: string;
  criteria?: CriterionMarkInput[];
  parts?: PartMarkInput[];
};

export type MarkingSaveInput = {
  answers: AnswerMarkInput[];
  feedback?: string;
  private_notes?: string;
  complete?: boolean;
};

/* ------------------------------------------------------------------ uploads */

/** Direct-upload kinds the API authorises (`apps/uploads/models.py`). */
export type UploadPurpose =
  | "resource"
  | "library"
  | "past_paper"
  | "assessment_file"
  | "question_file"
  | "class_material"
  | "whiteboard_asset";

/** `single` is one presigned PUT; `multipart` is chunked with ETags. */
export type UploadMode = "single" | "multipart";

export type UploadStatus =
  | "pending"
  | "uploading"
  | "completed"
  | "failed"
  | "expired"
  | "aborted";

/** `mode` is the deployment's capability, not the session's. */
export type UploadConfig = {
  mode: "direct" | "proxy";
  presign_expiry_seconds: number;
  session_expiry_minutes: number;
  multipart_threshold_bytes: number;
  chunk_size_bytes: number;
  max_concurrency: number;
  max_document_bytes: number;
  max_image_bytes: number;
  max_video_bytes: number;
  purposes: { value: UploadPurpose; label: string }[];
};

/** What the browser knows before it starts: name, size, type and target. */
export type UploadPresignRequest = {
  purpose: UploadPurpose;
  filename: string;
  size_bytes: number;
  content_type?: string;
  resource_id?: string | null;
  context?: Record<string, unknown>;
  multipart?: boolean;
};

/** The record a completing upload produced (assessment file, handout, …). */
export type UploadRecord = {
  kind: string;
  id: string;
  title?: string;
  url?: string | null;
};

/**
 * One presigned upload session.
 *
 * Single mode adds `upload_url`/`headers`; multipart adds `part_count`,
 * `chunk_size_bytes` and `max_concurrency`.
 */
export type UploadSessionPayload = {
  upload_id: string;
  purpose: UploadPurpose;
  mode: UploadMode;
  status: UploadStatus;
  object_key: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  expires_at: string;
  upload_url?: string;
  method?: "PUT";
  headers?: Record<string, string>;
  expires_in?: number;
  chunk_size_bytes?: number;
  part_count?: number;
  max_concurrency?: number;
  parts?: { part_number: number; etag: string }[];
  record?: UploadRecord;
};

export type UploadPartURL = {
  part_number: number;
  url: string;
};

export type UploadPartsPayload = {
  upload_id: string;
  part_count: number;
  chunk_size_bytes: number;
  expires_in: number;
  parts: UploadPartURL[];
};

export type UploadPartInput = {
  part_number: number;
  etag: string;
};

/* --------------------------------------------------------------------- reports */

export type FinancialSummary = {
  currency: string;
  collected_total: string;
  pending_total: string;
  net_total: string;
  /** Balances still owed across open invoices. */
  outstanding_total: string;
  outstanding_invoices: number;
  /** Cash in hand versus money still to collect, all from real rows. */
  money: {
    collected_total: string;
    /** Up-front money from renewal/plan-change collections. */
    deposit_collected_total: string;
    /** Money that closed an outstanding balance. */
    balance_collected_total: string;
    /** `collected_total` + `part_payments.owed_total`. */
    expected_total: string;
    part_payments: {
      students_owing: number;
      owed_total: string;
      deposits_paid_total: string;
      expected_total: string;
      paid_in_full: number;
      partially_paid: number;
    };
    /** Gateway money that has not been applied to a subscription yet. */
    unallocated: { count: number; total: string };
  };
  trials: {
    total: number;
    active: number;
    pending_approval: number;
    converted: number;
    expired: number;
    conversion_rate: number;
  };
  payments: {
    count: number;
    paid: number;
    pending: number;
    rejected: number;
    failed: number;
  };
};

/** One student still owing money, as shown on the outstanding report. */
export type PartPaymentRow = {
  invoice_number: string;
  student_id: string;
  student: string;
  email: string;
  subscription_id: string;
  subscription: string;
  subscription_status: SubscriptionStatus;
  access_status: AccessStatus;
  currency: string;
  total_amount: string;
  amount_paid: string;
  outstanding_balance: string;
  expected_total: string;
  due_at: string;
  overdue_days: number;
  issued_at: string;
};

export type PartPaymentReport = {
  currency: string;
  totals: {
    rows: number;
    students_owing: number;
    owed_total: string;
    collected_total: string;
    expected_total: string;
  };
  rows: PartPaymentRow[];
};




// ------------------------------------------------------------------ timetables
/** Monday is `0`, matching `date.weekday()` on the backend. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type SlotKind = "lesson" | "break" | "lunch";
export type LessonType = "regular" | "practical" | "double" | "remedial";
export type TimetableStatus = "draft" | "published" | "archived";
export type TimetableChangeKind = "cancelled" | "substituted" | "room_changed";

export type TimetableLevelBrief = { id: string; name: string; slug: string };
export type TimetableSubjectBrief = { id: string; name: string; code: string };
export type TimetablePerson = {
  id: string;
  full_name: string;
  email: string | null;
  initials: string;
};
export type TimetableClassroomBrief = { id: string; name: string; building: string };
export type TimetableTimeSlotBrief = {
  id: string;
  label: string;
  kind: SlotKind;
  start_time: string;
  end_time: string;
};

export type TeachingDay = {
  id: string;
  weekday: Weekday;
  label: string;
  is_active: boolean;
  order: number;
};

/** A standalone teaching term the console edits directly. */
export type Term = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  timetable_count: number;
};

export type TermBrief = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
};

export type TimeSlot = {
  id: string;
  label: string;
  kind: SlotKind;
  start_time: string;
  end_time: string;
  order: number;
  is_active: boolean;
  created_at: string;
};

export type Classroom = {
  id: string;
  name: string;
  capacity: number | null;
  building: string;
  is_active: boolean;
  created_at: string;
};

export type TimetableClassSubject = {
  id: string;
  level: TimetableLevelBrief;
  subject: TimetableSubjectBrief;
  weekly_periods: number;
  is_active: boolean;
  created_at: string;
};

export type TeachingAssignment = {
  id: string;
  level: TimetableLevelBrief;
  subject: TimetableSubjectBrief;
  teacher: TimetablePerson;
  is_active: boolean;
  created_at: string;
};

export type TimetableEntry = {
  id: string;
  level: TimetableLevelBrief;
  subject: TimetableSubjectBrief;
  teacher: TimetablePerson;
  classroom: TimetableClassroomBrief | null;
  day_of_week: Weekday;
  day_label: string;
  time_slot: TimetableTimeSlotBrief | null;
  start_time: string;
  end_time: string;
  lesson_type: LessonType;
  notes: string;
  created_at: string;
};

export type TimetableBrief = {
  id: string;
  display_name: string;
  version: number;
  status: TimetableStatus;
  published_at: string | null;
};

export type TimetableSummary = {
  id: string;
  display_name: string;
  name: string;
  term: TermBrief;
  status: TimetableStatus;
  version: number;
  entries_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type TimetableDetail = TimetableSummary & {
  notes: string;
  published_by: TimetablePerson | null;
  supersedes: TimetableBrief | null;
  changes_count: number;
  entries: TimetableEntry[];
};

export type TimetableChange = {
  id: string;
  entry: string;
  entry_level: string;
  entry_subject: string;
  date: string;
  kind: TimetableChangeKind;
  substitute_teacher: TimetablePerson | null;
  replacement_classroom: TimetableClassroomBrief | null;
  note: string;
  created_at: string;
};

/** Create / dry-run payload for a lesson. */
export type TimetableEntryInput = {
  level: string;
  subject: string;
  teacher: string;
  classroom?: string | null;
  day_of_week: Weekday;
  time_slot?: string | null;
  start_time?: string;
  end_time?: string;
  lesson_type?: LessonType;
  notes?: string;
};

/** A temporary cancellation, cover teacher or room move. */
export type TimetableChangeInput = {
  entry: string;
  date: string;
  kind: TimetableChangeKind;
  substitute_teacher?: string | null;
  replacement_classroom?: string | null;
  note?: string;
};


/** A weekly grid, as returned by the builder, preview and personal views. */
export type TimetableGridDay = {
  weekday: Weekday;
  label: string;
  short_label: string;
  order: number;
};

export type TimetableGridSlot = {
  id: string;
  label: string;
  kind: SlotKind;
  start_time: string;
  end_time: string;
  order: number;
};

export type TimetableGridVersion = {
  id: string;
  display_name: string;
  version: number;
  status: TimetableStatus;
  published_at: string | null;
  term: { id: string; name: string };
};

export type TimetableGridChange = {
  kind: TimetableChangeKind;
  label: string;
  note: string;
  substitute_teacher: TimetablePerson | null;
  replacement_classroom: { id: string; name: string } | null;
};

export type TimetableGridEntry = {
  id: string;
  day_of_week: Weekday;
  day_label: string;
  date: string | null;
  start_time: string;
  end_time: string;
  level: TimetableLevelBrief;
  subject: TimetableSubjectBrief;
  teacher: TimetablePerson;
  classroom: TimetableClassroomBrief | null;
  time_slot: { id: string; label: string; kind: SlotKind } | null;
  lesson_type: LessonType;
  lesson_type_label: string;
  notes: string;
  status: "cancelled" | "scheduled";
  change: TimetableGridChange | null;
};

export type TimetableGrid = {
  timetable: TimetableGridVersion | null;
  days: TimetableGridDay[];
  slots: TimetableGridSlot[];
  entries: TimetableGridEntry[];
  filtered_by_subscription: boolean;
  reason: string;
  generated_at: string;
};

export type TimetablePreview = TimetableGrid & {
  conflicts: Record<string, string[]>;
};

export type TimetableClassSchedule = TimetableGrid & {
  level: TimetableLevelBrief;
};

/** The student/tutor payload: one grid scoped to the caller. */
export type TimetablePersonal = TimetableGrid & {
  person: TimetablePerson;
  level?: TimetableLevelBrief | null;
};

export type TimetableDayLessons = {
  date: string;
  weekday: Weekday;
  day_label: string;
  /** False for weekends the school does not run lessons on. */
  is_school_day: boolean;
  lessons: TimetableGridEntry[];
};

export type TimetableToday = TimetableDayLessons & {
  timetable: TimetableGridVersion | null;
  reason: string;
};

export type TimetableUpcoming = {
  from: string;
  to: string;
  days: TimetableDayLessons[];
  timetable: TimetableGridVersion | null;
  reason: string;
};

/** Result of the publish-time conflict sweep. */
export type TimetableValidation = {
  valid: boolean;
  conflicts: Record<string, string[]>;
};

/** Everything the builder needs in one round-trip. */
export type TimetableOptions = {
  current_term: TermBrief | null;
  terms: TermBrief[];
  teaching_days: TeachingDay[];
  time_slots: Omit<TimeSlot, "is_active" | "created_at">[];
  classrooms: { id: string; name: string; building: string; capacity: number | null }[];
  levels: TimetableLevelBrief[];
  subjects: TimetableSubjectBrief[];
  teachers: TimetablePerson[];
  lesson_types: { value: LessonType; label: string }[];
  change_kinds: { value: TimetableChangeKind; label: string }[];
  weekdays: { value: Weekday; label: string }[];
};

/**
 * A minted Nibble Learn widget session. `session_token` is short-lived and
 * handed only to the widget iframe over `postMessage`.
 */
export type WidgetLaunch = {
  widget_id: string;
  session_token: string;
};

