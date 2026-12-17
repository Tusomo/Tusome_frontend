
# Smart Revision — frontend

Next.js 16 (App Router, TypeScript, Turbopack) with Tailwind CSS 4 and shadcn/ui.

```bash
npm install
cp .env.example .env.local   # adjust API_BASE_URL if Django is not on :8000
npm run dev                  # http://localhost:3000
```

## Scripts

| Command | Purpose |
| ------- | ------- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (flat config, `eslint-config-next`) |
| `npm run lint:proxy` | Fails when a browser `apiFetch` path is missing from the BFF allow-list |
| `npx tsc --noEmit` | TypeScript project check |

## Structure

```
src/
├── app/
│   ├── (auth)/            login, register
│   ├── (app)/             authenticated shell: dashboard, settings
│   ├── api/auth/          BFF route handlers — the only writers of auth cookies
│   ├── layout.tsx         ThemeProvider, TooltipProvider, Toaster
│   └── page.tsx           public landing page
├── components/
│   ├── app/               header, main nav, mobile sheet, user menu
│   ├── auth/              split-screen auth shell
│   ├── console/           PageHeader, StatCard, DataTable, preview dialogs, states
│   ├── forms/             FormField, SubmitButton, FormError
│   ├── pdf/               PDFViewer, PDFPreviewDialog and the per-surface preview buttons
│   ├── ui/                shadcn/ui primitives (generated — extend via variants)
│   └── theme-*.tsx        next-themes provider and toggle
├── lib/
│   ├── api/               backend client (server-only), browser client, types
│   ├── auth/              cookie names, session helpers, BFF helpers, roles
│   ├── validation/        Zod schemas mirroring backend rules
│   └── format.ts          locale-stable date formatting
└── proxy.ts               page guard + refresh-token rotation
scripts/
└── check-proxy-paths.mjs  BFF allow-list guard (`npm run lint:proxy`)
```

## Authentication model

The browser never sees a JWT. `POST /api/auth/login` proxies to Django, then writes
`sr_access` and `sr_refresh` as `httpOnly`, `SameSite=Lax` cookies and returns only
the user object. Server components call `getCurrentUser()`, which reads the access
cookie and calls Django's `/me/`. `src/proxy.ts` refreshes expired access tokens
before `/dashboard` and `/settings` render.

Never set auth cookies from a client component; only route handlers may do that.

## shadcn/ui conventions

- Components are generated into `src/components/ui/`; do not edit their behaviour,
  extend them with `variant`/`size`/composition.
- Only semantic tokens: `bg-background`, `text-muted-foreground`, `border-border`,
  `bg-primary`, `text-destructive`. No hex colours.
- Icons come from `lucide-react` only.
- Forms use react-hook-form + `zodResolver` + `FormField`; API field errors are
  mapped with `toFieldErrors`.
- Check both light and dark themes and a 360 px viewport before shipping.

## PDF preview

Every PDF in the console opens in `PDFPreviewDialog` (`src/components/pdf/`), which
renders `PDFViewer` full screen with our own toolbar: close, previous/next page,
page counter, zoom −/+, fit width and fit page. There is deliberately no download
button and no browser PDF chrome.

- The viewer is loaded with `next/dynamic` + `ssr: false`; `pdf.js` needs `window`
  and `Worker`.
- Bytes are fetched with `credentials: "same-origin"` (the media route authenticates
  with the httpOnly cookies), sanity-checked for `application/pdf`, then handed to
  `react-pdf` as a blob URL that is revoked on close or file change.
- `pdfjs.GlobalWorkerOptions.workerSrc` is set in `pdf-viewer.tsx`, the same module
  that renders `<Document>`; Turbopack emits the worker to `/_next/static/media/`.
  Do not move it: react-pdf overwrites `workerSrc` at import time.
- `suspense={false}`, `renderTextLayer={false}` and `renderAnnotationLayer={false}`
  keep pdf.js from importing its stylesheets (the repo maps `*.css` to a Tailwind
  plugin).
- Cross-origin (R2) URLs need `GET` in the bucket CORS policy; same-origin
  `/api/media/…` streams are unaffected.
- The app can only hide its own UI: a user can still print or save the rendered
  pages from the browser.

## Where files are opened

`src/components/pdf/pdf-file-preview.tsx` is the only entry point, so every surface is
view-only — there is no Download button and no "open in a new tab" link anywhere in the
console:

| Export | Used by |
| ------ | ------- |
| `isPdfFile(mimeType, name)` | any call site that has to decide between a preview and a plain row |
| `PDFPreviewButton` | `console/resource-preview.tsx` (admin moderation + student browse), `tutor/resources/[id]`, `class-materials-dialog.tsx` (stored files), `student-assessment-view.tsx`, `assessment-detail-view.tsx`, `attempt-runner.tsx` |
| `PastPaperPreviewButton` | `student-past-papers-view.tsx` ("Read paper"), `tutor-past-papers-view.tsx` ("Read") |
| `LibraryItemPreviewButton` | `tutor/library/library-view.tsx` (PDF cards) |

- `PastPaperPreviewButton` and `LibraryItemPreviewButton` fetch the detail payload when
  the reader opens, because that is where a freshly signed URL comes from.
- Non-PDF uploads render as a plain row with a "cannot be previewed here" note; there is
  no renderer for docx/pptx/xlsx/zip.
- External link fields (a resource's external URL, a `kind === "link"` class material)
  stay normal links — they are URLs, not stored files.
- `can_download` and `download_count` remain in the API as gating and a metric only. The
  `useDownloadResource` / `useDownloadPastPaper` hooks were removed with the buttons.

## Environment

| Variable | Purpose |
| -------- | ------- |
| `API_BASE_URL` | Django API base (server-side only), default `http://127.0.0.1:8000/api/v1` |
| `NEXT_PUBLIC_API_DOCS_URL` | Optional override for the dashboard's API docs link |
