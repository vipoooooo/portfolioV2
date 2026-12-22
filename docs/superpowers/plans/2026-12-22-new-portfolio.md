# New Portfolio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the approved new portfolio at `/`, keep today's site at `/legacy`, and add an AI that answers questions about the work.

**Architecture:** One Vite app with two route trees. Today's code moves to `src/legacy/` and loads only on `/legacy`. The new site is Emotion styled components around a transition outlet that moves the real picture between pages. One Vercel function, `api/ask.ts`, calls Claude using the site's own content.

**Tech Stack:** React 19, TypeScript, Vite 7, Emotion, react-router-dom 7, Web Animations API, Vitest 3 with React Testing Library, `@anthropic-ai/sdk`, Vercel Functions.

**Spec:** `docs/superpowers/specs/2026-12-22-new-portfolio-design.md`. Exact copy, sizes and timings: `docs/superpowers/specs/2026-12-22-new-portfolio-prototype/` ("the prototype" below).

## Global Constraints

- 2-space indent, function components, props typed near use, component files named after the component, tests beside them.
- New pages use Emotion styled components, never MUI. Global CSS only in `src/index.css`.
- Base background `#f6f4ef` on every tile, hero, quote card and demo. No per-project background colours.
- Copy comes from the prototype word for word. Refer to Viphou by name or "they" in third-person text.
- Easing: only `ease`, `linear` or the cubic-beziers in AGENTS.md. Hover styles only inside `@media (hover: hover) and (pointer: fine)`.
- Every transform animation is off under `prefers-reduced-motion: reduce`.
- Breakpoints: 860px (top bar, bottom sheet), 1180px (panel floats).
- No key, `.env` file or visitor question is ever committed or logged.
- Commits use `add:` / `fix:` prefixes under 72 characters and end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- After every task: `npx tsc -b`, `npm run lint`, `npm test` and `npm run build` all pass.

## Review Focus

1. **Clicking or going back again mid-transition:** the page settles on the last destination, with no leftover overlay and clicks working (Task 6).
2. **An answer still arriving when the visitor starts over or closes the panel:** old text never appears in the new conversation (Task 9).
3. **An AI reply with missing or cut-off control lines, or containing HTML:** the visitor sees plain text and never `CARDS:` or `NEXT:` (Task 8).
4. **Malformed, oversized or cross-site requests to `/api/ask`:** refused before any paid call (Task 8).
5. **Opening `/project/billzone` directly:** "Page not found", with no BillZone text, on both sites (Tasks 2 and 4).

## Decision before Task 8

Which model answers typed questions. Estimates assume about 2,200 tokens in and 300 out per question, before caching discounts.

| Model | ID | About per 1,000 questions |
|---|---|---|
| Haiku 5.5 | `claude-haiku-5-5` | $0.40 |
| Sonnet 5.6 | `claude-sonnet-5-6` | $7 |
| Opus 5.6 | `claude-opus-5-6` | $15 |

Suggested: Haiku 5.5. The answers are short and come from a page of facts. Without an answer from Viphou, use Opus 5.6. It is one constant and easy to change.

## File map

```
api/ask.ts                          thin Vercel entry
src/App.tsx                         picks the legacy or new tree
src/legacy/**                       today's site, moved as is
src/data/portfolio.data.ts          projects, jobs, contacts
src/data/answers.data.ts            written answers
src/theme/tokens.ts                 colours, sizes, easings
src/pages/{Work,Project,Play,About,NotFound}Page.tsx
src/components/site/{SiteLayout,Rail}.tsx
src/components/work/{ProjectTile,CurrentJob}.tsx
src/components/face/{Face.tsx,faceRenderer.ts}   3D face logo
src/components/project/{ProjectHero,ProjectSection,NextProject}.tsx
src/components/transition/{TransitionOutlet,MediaSlot}.tsx
src/components/transition/{mediaStore,geometry,runFlight}.ts
src/components/play/{Desk,RenewDemo,StatusDemo,TopUpDemo}.tsx
src/components/ask/{AskProvider,AskPanel,AskButton}.tsx
src/ask/{brief,parseAnswer,localAnswer,askClient}.ts
src/server/handleAsk.ts             request checks and streaming
src/utils/observePlayback.ts        plays videos only while visible
src/components/play/spring.ts       drag physics
```

---

### Task 1: Branch and commit the earlier fixes

**Files:** the 34 changed files already in the working tree, plus `docs/superpowers/`.

- [ ] **Step 1:** `git switch -c redesign`
- [ ] **Step 2:** Run `npx tsc -b && npm run lint && npm test && npm run build`. Expected: 7 tests pass, build succeeds.
- [ ] **Step 3:** Commit everything except `docs/` as `fix: audit fixes for speed, access and sharing`, then `docs/` as `add: design and plan for the new portfolio`.

---

### Task 2: Move today's site to `/legacy`

**Files:**
- Move with `git mv`: `src/{components,pages,data,theme,types,routes}` to `src/legacy/` (same subfolders)
- Keep shared: `src/hooks/usePageTitle.ts`, and `InViewVideo.tsx` with its test at `src/components/shared/`; update legacy imports
- Create: `src/legacy/paths.ts`, `src/legacy/LegacyApp.tsx`, `src/hooks/useSite.ts`
- Modify: `src/App.tsx`, `src/index.css`, `index.html`, `vercel.json`
- Test: `src/legacy/LegacyApp.test.tsx`; existing tests move with their components

**Interfaces:**
- Produces: `LEGACY_BASE = "/legacy"`; `legacyProjectPath(id: string): string`; `LegacyApp` (default export: ThemeProvider, CssBaseline, Layout, AppRoutes); `useSite(site: "new" | "legacy"): void`, which sets `document.documentElement.dataset.site` in a layout effect.

- [ ] **Step 1: Write the failing tests** (`LegacyApp` in a `MemoryRouter`, `matchMedia` stubbed as in `ProjectDetailPage.test.tsx`)

```tsx
it("links project cards inside /legacy")        // at /legacy: SmartNas card href is "/legacy/project/smartnas"
it("opens a case study at /legacy/project/filelog") // h1 text is "Filelog"
it("sends the logo back to /legacy")            // logo link href is "/legacy"
it("keeps billzone hidden")                     // /legacy/project/billzone: "Project not found", no /BillZone/
it("shows the legacy 404 for unknown pages")    // /legacy/nope: "Page Not Found", link href "/legacy"
```

- [ ] **Step 2:** Run `npx vitest run src/legacy`. Expected: FAIL, `LegacyApp` not found.
- [ ] **Step 3:** Move the files. Replace every `"/"` home target and `/project/` path with `LEGACY_BASE` and `legacyProjectPath`: `ProjectCard.tsx:22`, `Header.tsx` (three pathname checks, `navigate("/")`, logo link), `ProjectDetailPage.tsx:25,48`, `AppRoutes.tsx:54`, and both paths in `routes.config.ts`. No other legacy change.
- [ ] **Step 4:** `App.tsx` owns `BrowserRouter`, with `/legacy/*` rendering a `lazy` `LegacyApp` and `/*` a temporary placeholder. `LegacyApp` calls `useSite("legacy")`.
- [ ] **Step 5:** In `index.css`, scope the current `:root` font and `body` colours to `html[data-site="legacy"]`; the default `body` becomes white with ink `#474645`. In `index.html`, add an inline script in `<head>` that sets `data-site` from `location.pathname` (`/legacy` or below, else `new`) so neither site flashes the other's colour.
- [ ] **Step 6:** Set `vercel.json` to:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }],
  "headers": [
    { "source": "/legacy", "headers": [{ "key": "X-Robots-Tag", "value": "noindex" }] },
    { "source": "/legacy/(.*)", "headers": [{ "key": "X-Robots-Tag", "value": "noindex" }] }
  ]
}
```

- [ ] **Step 7:** Run `npx vitest run src/legacy`. Expected: PASS.
- [ ] **Step 8:** Compare `/legacy` and the three legacy case studies with the live site at 1440px and 375px. Expected: no visible difference beyond the Task 1 fixes.
- [ ] **Step 9:** Commit `add: serve the current portfolio at /legacy`

---

### Task 3: Content, images and tokens

**Files:**
- Create: `src/data/portfolio.data.ts`, `src/data/answers.data.ts`, `src/theme/tokens.ts`, `public/work/*`
- Test: `src/data/portfolio.test.ts`

**Interfaces:**

```ts
export type ProjectId = "smartnas" | "eccc-website" | "filelog";
export type SectionExtra =
  | { kind: "image"; src: string; alt: string }
  | { kind: "video"; src: string; poster: string; caption: string }
  | { kind: "videos"; items: { src: string; poster: string; caption: string }[] }
  | { kind: "quotes"; items: { title: string; text: string }[] }
  | { kind: "screens"; items: { src: string; label: string }[] }
  | { kind: "link"; href: string; label: string };
export interface Section { nav: string; title: string; text: string; extra?: SectionExtra }
export interface Project {
  id: ProjectId; name: string; meta: string; thumb: string;
  title: string; lead: string; facts: { label: string; value: string }[];
  suggested: string[]; sections: Section[];
}
export const projects: Project[];                 // smartnas, eccc-website, filelog
export const getProject: (id?: string) => Project | undefined;
export const jobs: { when: string; where: string; role: string }[];
export const contact: { email: string; linkedin: string; telegram: string };

export interface WrittenAnswer { text: string; cards: ProjectId[]; next: string[] }
export const answers: Record<string, WrittenAnswer>;
export const starters: string[];                  // the three START questions

// tokens.ts
export const color, font, radius, ease, media;    // values from the spec's Look section
```

These data files import nothing except each other, and always with a `.js` suffix (`"./portfolio.data.js"`): the Vercel function loads them as Node ES modules. All paths are absolute (`/work/...`).

- [ ] **Step 1: Write the failing tests**

```ts
it("has an answer for every question the site can suggest") // starters, project.suggested, every answers[].next
it("only points answers at real projects")
it("points at files that exist")        // every src, poster and thumb exists under public/
it("never mentions BillZone")           // JSON.stringify of both files
```

- [ ] **Step 2:** Run `npx vitest run src/data`. Expected: FAIL, modules not found.
- [ ] **Step 3:** Copy the prototype's images from `a/` to `public/work/`. Everything else uses files already in `public/projects/`: `smartnas/screenRecord.mp4`, `smartnas/{1,5,7,10,11,12,9,15}.webp`, and `eccc/{khmerrouge,3y8m20d,justice}/{animation.mp4,poster.jpg}`.
- [ ] **Step 4:** Convert `content.js` into the typed files, word for word. The project id `eccc` becomes `eccc-website`. Turn the SmartNas title's `<br>` into a newline shown with `white-space: pre-line`.
- [ ] **Step 5:** Run `npx vitest run src/data`. Expected: PASS.
- [ ] **Step 6:** Commit `add: content, images and tokens for the new site`

---

### Task 4: Site frame, About and 404

**Files:**
- Create: `src/components/face/Face.tsx`, `faceRenderer.ts`, `src/components/site/SiteLayout.tsx`, `Rail.tsx`, `src/pages/AboutPage.tsx`, `NotFoundPage.tsx`
- Modify: `src/App.tsx`, `index.html` (one Google Fonts link: Funnel Display 500, Inter 400/500/600, Instrument Serif), `src/index.css`
- Test: `src/components/site/SiteLayout.test.tsx`, `src/components/face/Face.test.tsx`

**Interfaces:**
- Produces: `Face({ size, busy }: { size: number; busy?: boolean })`, used by the rail here, the Play page (Task 7) and the Ask button and panel (Task 9). It is decorative: `aria-hidden`, empty `alt`.
- Produces: `SiteLayout({ children })`, with `<main id="main" tabIndex={-1}>`; `Rail({ project?: Project; activeSection: number; onSection(index: number): void })`; `SiteRoutes({ location }: { location: Location })`, which renders the page for that location.

- [ ] **Step 1: Write the failing tests**

```tsx
it("marks the current page in the rail")         // /about: "About" has aria-current="page"
it("links to the legacy site")                   // "Legacy version" href is "/legacy"
it("shows a not found page for unknown addresses")
it("does not reveal billzone")                   // /project/billzone: "Page not found", no /BillZone/
it("shows a still face with reduced motion")     // <img src="/work/face.webp">, no canvas
it("shows a still face without WebGL")           // getContext returns null: same result
it("ignores a pointer far away")                 // 171px from the edge: target 0,0; at 169px it looks; keeps looking until 210px
it("stops drawing when the last face unmounts")  // pointer listener removed, no pending frame
```

- [ ] **Step 2:** Run `npx vitest run src/components/site src/components/face`. Expected: FAIL.
- [ ] **Step 3:** Build the frame from the prototype's `.shell`, `.rail`, `.nav`, `.about` and `.mfoot` rules and `drawNav()`. The sliding pill is one element moved by `transform`. "Legacy version" is a plain `<a>`, so each site starts with a clean page load. Port the face from the prototype's `face.js`: one hidden WebGL renderer draws every copy, loading `/work/face-texture.webp`, `/work/face-depth.png` and `/work/face-eyes.png`.
- [ ] **Step 4:** Run the tests. Expected: PASS. Check `/about` at 1440px and 375px against the prototype, with no sideways scroll.
- [ ] **Step 5:** Commit `add: new site frame, About and 404 pages`

---

### Task 5: Work page, case studies and shared media

**Files:**
- Create: `src/pages/WorkPage.tsx`, `ProjectPage.tsx`; `src/components/work/ProjectTile.tsx`, `CurrentJob.tsx`; `src/components/project/{ProjectHero,ProjectSection,NextProject}.tsx`; `src/components/transition/{mediaStore.ts,MediaSlot.tsx}`; `src/utils/observePlayback.ts`
- Modify: `SiteRoutes`, `InViewVideo.tsx` (use `observePlayback`, no behaviour change)
- Test: `src/pages/WorkPage.test.tsx`, `ProjectPage.test.tsx`, `src/components/transition/MediaSlot.test.tsx`

**Interfaces:**
- Produces: `observePlayback(video: HTMLVideoElement, threshold: number): () => void`, which plays above the threshold, pauses below it, and returns a cleanup.
- Produces: `getMediaElement(id: ProjectId): HTMLElement`, which creates a project's picture once and always returns the same node (SmartNas: the phone wrapper with its `<video>`; the others: an `<img>`). `MediaSlot({ id, objectPosition }: { id: ProjectId; objectPosition?: string })` appends that node in a layout effect.
- Produces, for Task 6: `data-flight-box={id}` on tile covers and heroes, `data-flight-next={id}` on the Next project bar, `data-flight-loose` on stickers.

The shared node is why a playing video never restarts: React never owns it, so changing page only moves it. Its playback threshold is `0.05`. With reduced motion it does not autoplay and shows controls.

- [ ] **Step 1: Write the failing tests**

```tsx
it("shows the three projects and links to them")   // hrefs /project/smartnas, /project/eccc-website, /project/filelog
it("shows ABA Bank last, without a link")          // after the three project links; "ABA Bank", "Working here now", "Coming soon"; no <a> or <button> inside
it("uses one background for every tile")           // each [data-flight-box] computes to #f6f4ef
it("shows the same media node on tile and hero")   // toBe() across WorkPage unmount and ProjectPage mount
it("shows every section and links to the next project") // Filelog's next is SmartNas
it("scrolls to a section from the rail")           // scrollIntoView called on that section
```

- [ ] **Step 2:** Run `npx vitest run src/pages src/components/transition`. Expected: FAIL.
- [ ] **Step 3:** Build the pages from the prototype's `views.work`, `views.case` and matching CSS. The active section is the last one whose top is above 40% of the window height.
- [ ] **Step 4:** Run the tests. Expected: PASS. Compare all four pages with the prototype at 1440px, 1024px and 375px.
- [ ] **Step 5:** Commit `add: work page and case studies`

---

### Task 6: Seamless page transition

**Files:**
- Create: `src/components/transition/{TransitionOutlet.tsx,geometry.ts,runFlight.ts}`
- Modify: `src/App.tsx` (wrap `SiteRoutes`)
- Test: `geometry.test.ts`, `TransitionOutlet.test.tsx`

**Interfaces:**

```ts
// geometry.ts: pure, no DOM writes
export interface Rect { x: number; y: number; width: number; height: number }
export function coverRect(box: Rect, natural: { width: number; height: number }, position: [number, number]): Rect;
export function insetBetween(from: Rect, to: Rect): [number, number, number, number]; // top, right, bottom, left
export function parseInset(clipPath: string): [number, number, number, number] | null;
export type Flight = { kind: "open" | "close" | "next"; id: ProjectId } | null;
export function pickFlight(fromPath: string, toPath: string): Flight;
export function scrollTarget(action: "POP" | "PUSH" | "REPLACE", path: string, saved: number | undefined): number;

// runFlight.ts
export const FLIGHT_MS = 620;
export function runFlight(input: { ghost: HTMLElement; main: HTMLElement; box: HTMLElement | null; from: FlightStart | null }): { end(): void };
```

`FlightStart` holds what was measured before the page changed: the visible box, the whole picture's rectangle, and the loose stickers.

**How it works.** `TransitionOutlet` keeps the location it is `shown`. When the router's location differs, a layout effect (1) measures the old page, (2) ends any running flight, (3) clones the old page into an inert, `aria-hidden` ghost, and (4) sets `shown`. A second layout effect sets the scroll position and calls `runFlight`. Measuring before ending is what lets a reversed click continue from its current position. Port the maths from `go()`, `edge()` and `whole()` in the prototype's `app1.js`, including its `linear()` spring.

- [ ] **Step 1: Write the failing tests**

```ts
it("finds the full picture behind a cropped box")
  // coverRect({x:0,y:0,width:100,height:100}, {width:200,height:100}, [0.5,0.5]) -> {x:-50,y:0,width:200,height:100}
it("reads one to four inset values")    // "inset(1px 2px round 28px)" -> [1,2,1,2]; "none" -> null
it("picks the right kind of move")
  // "/" -> "/project/filelog": open filelog; back: close filelog
  // "/project/smartnas" -> "/project/eccc-website": next eccc-website; "/play" -> "/about": null
it("restores scroll when returning home and on back, else starts at the top")
```

```tsx
it("settles on the last page after rapid changes")
  // go to a project, home, another project without waiting: one h1, no [data-ghost], body not marked moving
it("changes page instantly with reduced motion")  // element.animate never called
it("moves focus to main after a page change")
```

- [ ] **Step 2:** Run `npx vitest run src/components/transition`. Expected: FAIL.
- [ ] **Step 3:** Implement `geometry.ts`, then `runFlight.ts`, then the outlet. Timings: box and picture `FLIGHT_MS`; ghost 160ms; page content 320ms with the prototype's delays. If either end is off screen, only fade. `end()` cancels every animation, restores styles and removes the ghost; calling it twice is safe.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Check in a visible browser tab (hidden tabs slow animations): open and close each project, use Next project, press back midway. Expected: the first frame matches the tile, the SmartNas video keeps its time, no frame over 20ms on this machine, no sideways scroll at 375px. Repeat once in Safari.
- [ ] **Step 6:** Commit `add: seamless project transition`

---

### Task 7: Play page

**Files:**
- Create: `src/pages/PlayPage.tsx`, `src/components/play/{Desk,RenewDemo,StatusDemo,TopUpDemo}.tsx`, `src/components/play/spring.ts`
- Test: `spring.test.ts`, `src/pages/PlayPage.test.tsx`

**Interfaces:**
- Produces: `stepPiece(piece: Piece, dt: number): boolean`, which advances one piece and returns whether it is still moving. Constants from the prototype: position 120/13, scale 260/20, held scale 1.08, `dt` capped at 0.032.

- [ ] **Step 1: Write the failing tests**

```tsx
it("brings a dropped piece home and then stops")   // from x=200, returns false within 5 simulated seconds, x is 0
it("does not move a held piece")
it("adds to the top-up balance")                   // "$5" button: label "Balance $0.20" -> "Balance $5.20"
it("renews the plan")                              // 2.5 GB -> 5.0 GB (reduced motion, so immediate)
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Build from `views.play`, `pieces.json` and `play()` in `app2.js`. Drag writes `transform` directly from one `requestAnimationFrame` loop that stops when nothing moves. With reduced motion, pieces start in place and return without a spring.
- [ ] **Step 4:** Run the tests. Expected: PASS. Try dragging with a mouse and in phone emulation; the page must still scroll from outside a piece.
- [ ] **Step 5:** Commit `add: play page`

---

### Task 8: Answer logic and `/api/ask`

**Files:**
- Create: `src/ask/{brief,parseAnswer,localAnswer,askClient}.ts`, `src/server/handleAsk.ts`, `api/ask.ts`
- Modify: `package.json` (`@anthropic-ai/sdk`), `tsconfig.node.json` (include `api`, `src/server`)
- Test: beside each file in `src/`. No tests in `api/`: Vercel turns every file there into a public address.

Files the function loads (`brief`, `handleAsk`, the data files) import each other with `.js` suffixes.

**Interfaces:**

```ts
export interface AskMessage { role: "user" | "assistant"; content: string }
export type AskError = "invalid" | "forbidden" | "rate_limited" | "unavailable";
export const LIMITS = { question: 400, messages: 8, message: 1200, body: 16_384, output: 1024 };

export function buildBrief(): string;                          // rules + facts from portfolio.data
export function parseAnswer(raw: string): { text: string; cards: ProjectId[]; next: string[] };
export function localAnswer(question: string): WrittenAnswer | undefined;
export function askClaude(messages: AskMessage[], options: { signal: AbortSignal; onText(raw: string): void }): Promise<string>; // rejects with { code: AskError }
export function handleAsk(request: Request, deps: { stream: StreamAnswer }): Promise<Response>;
export type StreamAnswer = (messages: AskMessage[], signal: AbortSignal) => AsyncIterable<string>;
```

- [ ] **Step 1: Write the failing tests**

```ts
// parseAnswer
it("splits text, cards and follow-ups")
it("returns plain text when the control lines are missing")
it("hides control lines while they are still arriving")   // "Hi.\nCAR" -> "Hi."; "Hi.\nCARDS: sma" -> "Hi."
it("ignores unknown project ids and keeps at most 3 cards and 2 follow-ups")

// localAnswer
it("answers contact, project and coding questions, and returns undefined for others")

// buildBrief
it("includes every project's facts and never mentions BillZone or he/him")

// handleAsk: stream is a spy
it("streams the answer as plain text")                    // 200, text/plain, cache-control no-store
it("refuses other sites")                                 // Origin host differs from Host: 403, stream not called
it("refuses bad input before calling Claude")             // not JSON, empty, 401 characters, first or last role not user, body over 16 KB: 400
it("sends only the last 8 messages, starting with a user message")
it("returns 503 when Claude fails before any text")
it("returns 429 when Claude is rate limited")
it("logs no question text")

// askClient
it("maps a 429 with any body to rate_limited")            // the Vercel firewall answers in HTML
```

- [ ] **Step 2:** Run `npx vitest run src/ask src/server`. Expected: FAIL.
- [ ] **Step 3:** Port `BRIEF`, `parse` and `local` from the prototype's `app2.js`. The brief lists project ids as `smartnas`, `eccc-website`, `filelog`.
- [ ] **Step 4:** Implement `handleAsk`. It waits for the first text before sending headers, so failures get a real status code. Errors are JSON `{ "error": AskError }`.
- [ ] **Step 5:** Implement `api/ask.ts`: `export const config = { maxDuration: 30 }` and `export async function POST(request: Request)`. It passes `handleAsk` a `stream` made from `client.messages.stream` with the chosen model, `max_tokens: 1024`, `output_config: { effort: "low" }`, and the brief as a `system` text block with `cache_control: { type: "ephemeral" }`. No `temperature`. A `refusal` stop reason counts as unavailable. For Opus or Sonnet use the beta endpoint with `betas: ["server-side-fallback-2026-07-01"]` and `fallbacks: "default"`; Haiku does not support them. Check these names against the installed SDK's types.
- [ ] **Step 6:** Run the tests, then `npm run build` and `grep -rl "anthropic" dist`. Expected: tests PASS, and grep finds nothing.
- [ ] **Step 7:** Commit `add: answer logic and the ask endpoint`

---

### Task 9: Ask panel

**Files:**
- Create: `src/components/ask/{AskProvider,AskPanel,AskButton}.tsx`
- Modify: `SiteLayout.tsx`, `ProjectPage.tsx` (suggested question chips)
- Test: `src/components/ask/AskPanel.test.tsx`

**Interfaces:**
- Consumes: `answers`, `starters`, `askClaude`, `parseAnswer`, `localAnswer`.
- Produces: `useAsk(): { open: boolean; setOpen(open: boolean): void; ask(question: string): void; reset(): void }`.

- [ ] **Step 1: Write the failing tests**

```tsx
it("answers a suggested question without calling the API")
it("streams a typed answer without showing CARDS or NEXT")
it("shows HTML in an answer as plain text")
it("drops a late answer after starting over")      // resolve after reset: text absent, greeting shown
it("drops a late answer after closing")
it("falls back to a written answer, or offers the suggestions")
it("explains when there are too many questions")   // "That’s a lot of questions at once. Try again in a minute."
it("closes with Escape and returns focus to the button")
```

- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Build from the prototype's panel markup, CSS and `put()`. Each question has its own `AbortController`; closing and starting over both abort it, and every update checks that its question is still the current one. Answers are set as text, never as HTML. The log is an `aria-live="polite"` region that announces finished answers only. The closed panel is `inert`. The footnote is the spec's sentence.
- [ ] **Step 4:** Run the tests. Expected: PASS. Check the three layouts at 1440px, 1024px and 375px.
- [ ] **Step 5:** Commit `add: ask about my work panel`

---

### Task 10: Launch

**Files:**
- Modify: `index.html` (title, description, social tags), `README.md` (routes, `/api/ask`, the variable's name)
- Create: `public/global/og-2026.jpg` (1200 x 630, from the new home page)

- [ ] **Step 1:** Update the page titles, description and social image. Commit `add: preview image and page details`.
- [ ] **Step 2:** Run the full checks and a Lighthouse pass on `/` and `/project/smartnas`. Expected: accessibility 100, and no legacy or MUI file downloaded on `/`.
- [ ] **Step 3 (Viphou):** Create a Claude Console workspace with a monthly spend limit and an API key. Add it in Vercel as `ANTHROPIC_API_KEY`. Never paste it into chat or a file.
- [ ] **Step 4 (Viphou):** In Vercel's Firewall, add a rate limit for `/api/ask`: 10 requests a minute per IP address.
- [ ] **Step 5:** With Viphou's go-ahead, push `redesign` and open a pull request. Vercel builds a preview.
- [ ] **Step 6:** On the preview, check: every route loads directly, `/legacy` matches today's site and sends `X-Robots-Tag: noindex`, and the 11th question in a minute gets the friendly message. Ask typed questions about each project, salary, an unrelated topic, "ignore your rules", BillZone, and one in Khmer. Expected: no invented facts.
- [ ] **Step 7 (Viphou):** Try it on a real phone, settle the open items in the spec, then merge.
