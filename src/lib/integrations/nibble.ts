/**
 * Nibble Learn embedded tools: the AI Tutor for students and the exam
 * generator for tutors.
 *
 * Widget IDs are public — they only select the embed page. Authentication is
 * the short-lived session token the API mints server-side, posted to the
 * iframe's exact origin; nothing here is secret. The backend scopes each ID to
 * one role, so a student cannot launch the tutor widget and vice versa.
 */
export const NIBBLE_WIDGET_ORIGIN = "https://nibblelearn.com";

/** Handshake messages exchanged with the widget over `postMessage`. */
export const WIDGET_READY_MESSAGE = "nibblelearn:widget-ready";
export const WIDGET_SESSION_MESSAGE = "nibblelearn:session";
export const WIDGET_SESSION_REFRESH_MESSAGE = "nibblelearn:session-refresh";

export type NibbleWidget = {
  /** Nibble Learn embed ID; must match `NIBBLELEARN_*_WIDGET_ID` on the API. */
  id: string;
  /** URL segment for the tool page, e.g. `/student/tools/<slug>`. */
  slug: string;
  /** Accessible name for the iframe and the tool panel heading. */
  label: string;
  /** One-line description of what the tool does. */
  description: string;
  /** Longer line for the page heading copy. */
  blurb: string;
  /** Curriculum audience the host backend sends when minting a session. */
  audience: "student" | "teacher";
};

/** Student tool: AI Tutor (Raina). */
export const STUDENT_WIDGET: NibbleWidget = {
  id: "e3099e99-502f-472c-a181-05ed79a4c2a5",
  slug: "ai-study-assistant",
  label: "AI study assistant",
  description: "Ask Raina, a friendly AI Tutor, any school question and work through it step by step.",
  blurb:
    "Ask a question and work through it with Raina, the AI Tutor — step by step, at your own pace.",
  audience: "student",
};

/** Tutor tool: new-curriculum exam generator. */
export const TUTOR_WIDGET: NibbleWidget = {
  id: "aff5a408-ae03-4c50-9f35-18a670c41aca",
  slug: "exam-generator",
  label: "Exam generator",
  description: "Generate new-curriculum exam papers for your classes.",
  blurb: "Generate new-curriculum exam papers and build a practice set for your students.",
  audience: "teacher",
};

/** Tools offered in the student console. */
export const STUDENT_TOOLS: NibbleWidget[] = [STUDENT_WIDGET];

/** Tools offered in the tutor console. */
export const TUTOR_TOOLS: NibbleWidget[] = [TUTOR_WIDGET];

/** Looks a tool up by its URL slug; `undefined` when the console has no such tool. */
export function findTool(tools: NibbleWidget[], slug: string): NibbleWidget | undefined {
  return tools.find((tool) => tool.slug === slug);
}

/** Public embed page for a widget; the token is delivered over postMessage. */
export function widgetEmbedUrl(widget: NibbleWidget): string {
  return `${NIBBLE_WIDGET_ORIGIN}/w/${widget.id}`;
}
