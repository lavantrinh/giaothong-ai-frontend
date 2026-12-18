This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The development server disables Turbopack's persistent filesystem cache to
avoid stale route entries causing repeated reloads after routes are removed.
This can make development server restarts slower; production caching is unchanged.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## AI Mobility Assistant

The assistant Settings section stores route-ranking and accessibility
preferences in the browser. The same validated preferences are reused by chat
route searches and the route planner on the map; no account or server-side
personal profile is created.

Simulation controls are temporarily hidden from route results and the train
status board. The backend simulation API and simulation requests made directly
through chat remain available.

Japanese voice questions are available from the chat's 日本語で音声質問 control.
The user can review or edit the recognized text before sending it; voice
questions use the existing chat API with the Japanese locale. Speech recognition
requires a supported browser and microphone permission, and may use the
browser provider's remote recognition service. HTTPS is normally required.
When recognition is unavailable, the same panel accepts typed Japanese. Automatic
read-aloud can be disabled, and Escape stops listening and speech. Speech
synthesis and Japanese voice availability depend on the browser and device.

Validate with `npx tsc --noEmit`, `npm run lint`, `npm --prefix backend test`,
`npm --prefix backend run check`, and `npm run build`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## SEO deployment config

Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS origin before deploying (for example, `https://your-domain.example`). MichiFlow uses it for canonical URLs, social metadata, `robots.txt`, and `sitemap.xml`. Vercel's production project URL is used automatically when available. Without a production origin, sitemap URLs are omitted instead of publishing localhost links.

Set `NEXT_PUBLIC_BACKEND_URL` to the backend origin reachable from visitors' browsers, including its port when needed. This is separate from `NEXT_PUBLIC_SITE_URL`. Set both values before building the frontend; changes require a new build. When the origins differ, add the exact frontend origin, including its port, to the backend's `FRONTEND_ORIGINS`.

## Google Analytics

Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` to the GA4 web stream measurement ID (for example, `G-XXXXXXXXXX`) to enable visitor analytics. Leave it empty to disable Google Analytics. GA4 records acquisition sources/referrers automatically; use the Traffic acquisition report to see channels such as `google / organic`, and add UTM parameters to campaign links when needed.

Page views are sent manually for the initial page and client-side route changes. In the GA4 web stream's Enhanced Measurement settings, disable “Page changes based on browser history events” to avoid duplicate page views. Google Search Console search-query reporting is separate and requires verifying the site there.
## Architecture and audit references

- [AI-first architecture](docs/ai-first-architecture.md)
- [Transportation data-source audit](docs/data-source-audit.md)
- [Route-by-route UI/UX audit](docs/ui-ux-audit.md)

The assistant renders transportation facts from source evidence, rather than
free-form AI rewrites. Optional AI translations are labeled unverified and
shown alongside the original text. Tokyo rail follow-ups can reuse an earlier
user-specified line or complete a missing route endpoint, but current coverage
and route availability still depend on the configured ODPT sources.
