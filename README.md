# Portfolio v2

Personal site powered by React, TypeScript, and Vite.

## Requirements

- Node.js 22.12.0 (or any version that satisfies `>=20.19.0 <22 || >=22.12`). Run `nvm use` to load the version from `.nvmrc`.
- npm 10+.

Using Node 21.x triggers Vite's guard clause (`You are using Node.js 21.2.0...`), so switch to a supported release before installing or building.

## Setup

```bash
nvm use
npm install
```

## Development

- `npm run dev` – Start Vite dev server with HMR.
- `npm run build` – Type-check and create a production bundle.
- `npm run preview` – Serve the production build locally.
- `npm run lint` – Run ESLint across the repo.

- `npm test` – Run the tests.

## Pages

| Address | What it shows |
|---|---|
| `/` | Work: the main projects |
| `/project/:id` | Case studies: `smartnas`, `eccc-website`, `filelog` |
| `/play`, `/about` | Play and About |
| `/legacy`, `/legacy/project/:id` | The previous portfolio, hidden from search engines |
| `/api/ask` | Answers typed questions about the work with an open AI model |

All copy lives in `src/data`. The AI reads the same text, so editing it there updates both.

## Ask about my work

`/api/ask` is a Vercel Function (`api/ask.ts`). It uses Gemma 4, an open model from Google, on Cloudflare Workers AI. It needs two variables, set in Vercel's project settings and never in this repository:

- `CLOUDFLARE_ACCOUNT_ID` – shown in the Cloudflare dashboard, under Workers AI > Use REST API.
- `CLOUDFLARE_API_TOKEN` – created on the same page, with the Workers AI template.

Stay on Cloudflare's Workers Free plan and it cannot cost anything: the free amount covers very roughly 400 typed questions a day and resets at 00:00 UTC. After that, visitors get the written answers.

Without the variables the site still works: suggested questions use written answers, and typed ones get the closest written answer. `npm run dev` and `npm run preview` do not run the function; use `vercel dev` for that. The model is one constant at the top of `src/server/cloudflare.ts`.

Add a Vercel Firewall rule that limits `/api/ask` to 10 requests a minute per IP address.

## Troubleshooting

If you see the Node version warning again, verify the active version with `node -v`. When using `nvm`, run `nvm install` once to install 22.12.0, then `nvm use`. For other managers (Volta/asdf), pin the version to 22.12.0 to avoid the Vite guardrail.
