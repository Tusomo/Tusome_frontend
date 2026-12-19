---
name: tusome-design
description: Mandatory UI/UX design rules for Tusome dashboards, consoles, and landing pages. Enforce on every component, page, icon, loading state, and theme change.
---

# Tusome Design System & Strict UI Rules

Follow these rules on every screen, component, and refactor across Tusome without exception.

## 1. Surface & Color Discipline (W3Schools Pathfinder Style for Dashboards)
- **Never use green as a full-bleed background** on dashboards, sidebars, hero banners, or console pages.
- **Dashboard Surfaces**:
  - Light mode: Neutral white cards (`#FFFFFF`) on a calm neutral canvas (`#F8FAFC`), crisp slate borders (`#E2E8F0`), and neutral white sidebar (`#FFFFFF`) with a subtle right divider.
  - Dark mode: Clean W3Schools-inspired slate surfaces (`#1D2A35` canvas, `#253442` cards, `#15202B` sidebar, `#334155` borders).
- **Accent Restraint**: Preserve Tusome **emerald green (`#15B54D` / `#13502D`)** and **warm yellow (`#FFD926`)** strictly for intentional accents: primary action buttons, active navigation indicators, progress rings/bars, and subtle highlight borders.

## 2. Typography
- Use the handwritten display font **`Neucha`** (`font-display`) for greetings, page titles, section headings, and featured metric numerals — keeping the landing page's warm personality consistent inside the dashboards.
- Use **`Geist`** (`font-sans`) for navigation, body copy, labels, badges, inputs, and tabular data (`tabular-nums`).

## 3. Icons — Clean, Independent, Zero Background Boxes
- **Never place background color tiles or tinted boxes behind icons** (no `bg-primary/10`, `bg-sr-purple/10`, `bg-brand-gold/20`, or rounded-square icon chips).
- Icons must stand independently with clean, dark, high-contrast strokes (`text-foreground` / `#1E293B` in light mode, `#E2E8F0` in dark mode; `strokeWidth={1.75}`), matching W3Schools' crisp iconography.
- **BANNED ICON — NEVER USE `Sparkles`**: Never import or render `Sparkles` from `lucide-react` (or any 4-point sparkle/star-burst "AI" icon) anywhere in the codebase. Use literal domain icons (`BookOpen`, `Compass`, `Clock`, `Award`, `ClipboardList`, `SlidersHorizontal`, etc.) instead.

## 4. Banners & Status Badges — W3Schools Clean Standard (No Dots, No Solid Neon Pills)
- **DECLINED GLOBALLY — NO DOTS IN STATUS BADGES/BANNERS**: Never include a leading circular status dot (`<span className="size-1.5 rounded-full bg-current" />` or similar) inside any status badge, pill, or banner (e.g., never render `[ ● Paid in full ]` or `[ ● Active ]`).
- **DECLINED GLOBALLY — NO SOLID BRIGHT-GREEN STATUS PILLS**: Never style status badges as solid saturated green pills (`bg-primary text-primary-foreground rounded-full`). Follow W3Schools Pathfinder's restrained `rounded-md` badge style: subtle tinted fill + crisp legible text + hairline border (e.g., `border-[#15B54D]/30 bg-[#15B54D]/12 text-[#13502D] dark:border-[#15B54D]/40 dark:bg-[#15B54D]/15 dark:text-[#4ADE80]`).
- **Page Banners**: Use crisp neutral W3Schools-style card headers (`PageHeader` and `StudentPageHero`: `rounded-xl border border-border bg-card`, `Neucha` display title, clean description, and an optional right-side action block separated by a vertical divider `sm:border-l sm:border-border sm:pl-6`). Avoid heavy colored banners or decorative bars/dots inside page headers.

## 5. Zero Emojis
- **Never use emojis** anywhere in UI copy, headings, labels, toast messages, badges, or placeholders.

## 6. Loading States
- **App-level & route transitions**: Display the centered **Tusome graduation cap logo loader** (`AppLogoLoader` in `src/components/app/app-logo-loader.tsx`).
- **Dashboard & section data loading**: Render structured **skeleton loading states** (`DashboardSkeleton` in `src/components/console/query-state.tsx`) that mirror the exact card grid and header geometry of the loaded view so content streams in without layout shift.

## 7. Systems Analysis & UX Principles
- **Information Hierarchy**: Present a calm top greeting + compact inline stat summary, followed by primary learning/action modules, then supporting schedules and feeds.
- **Consistency & Affordance**: Every clickable card, link, and control has a clear hover border/elevation cue, keyboard focus ring, and honest empty/loading state — never fabricated numbers or decorative noise.
- **Clarity Over Decoration**: Avoid ambient blur blobs, decorative concentric circles, and gradient color washes inside console cards.
