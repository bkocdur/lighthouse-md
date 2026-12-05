---
name: lighthouse-md
description: Audit a public URL with Google PageSpeed Insights (Lighthouse) and fix what fails, working from a structured brief instead of a raw report. Use when the user asks to improve a PageSpeed Insights or Lighthouse score, fix Core Web Vitals (LCP, CLS, INP, TBT), speed up a slow page, or fix Lighthouse accessibility, SEO or best-practices audits.
---

# Lighthouse-MD: fix a page from a PageSpeed Insights brief

This skill gets a PageSpeed Insights audit as a structured markdown brief, then fixes the failing audits in the current repo. The brief lists every failing audit with its measured value, the exact files and nodes that cause it, a short fix, real-user Core Web Vitals when Google has them, and the audits that pass today and must not break.

## When to use it

- "Improve my PageSpeed / Lighthouse score"
- "Why is this page slow?" or "Fix LCP / CLS / INP / TBT"
- "Fix the Lighthouse accessibility (or SEO, best practices) errors"
- Before a launch, to check a deployed page

## Step 1. Get the URL

You need a **public** URL. Google runs the audit, so it cannot reach `localhost`, a VPN-only host or a page behind a login.

- If the user gave a URL, use it.
- If the project only runs locally, ask for the production URL or a public preview deploy. Do not guess a URL.
- Default to the mobile audit. Google ranks on mobile. Run desktop only if the user asks.

## Step 2. Get the brief

Write the brief to `LIGHTHOUSE.md`. Never write it to `CLAUDE.md` or `AGENTS.md`: those may hold the project's own instructions.

```bash
npx -y github:bkocdur/lighthouse-md "https://example.com" --out LIGHTHOUSE.md
```

Add `--strategy desktop` for the desktop audit. The audit takes 10 to 40 seconds.

No Node? The same brief comes from two HTTP calls:

```bash
curl -sS --get "https://lighthouse-md.com/api/analyze" --data-urlencode "url=https://example.com" --data "strategy=mobile" -o /tmp/lighthouse-summary.json
curl -sS -X POST -H "content-type: application/json" --data-binary @/tmp/lighthouse-summary.json "https://lighthouse-md.com/api/claude-md" -o LIGHTHOUSE.md
```

If the audit fails, read the error. The usual causes are a URL Google cannot reach, a page that takes too long to load, or a redirect loop. Report the error to the user instead of retrying in a loop.

## Step 3. Read the whole brief, then plan

Read `LIGHTHOUSE.md` fully before changing anything. Then tell the user the plan in a few lines. Order the work like this:

1. **Real-user Core Web Vitals that fail.** If the brief has a "Real-user Core Web Vitals" section and the verdict is FAILING, the failing vital comes first. Google ranks on these numbers, not on the lab score.
2. **Performance audits with the largest estimated savings.** Usually the LCP element, render-blocking resources, unused JavaScript and image delivery.
3. **Accessibility, SEO and best-practices failures.** Most are small and exact (a missing `alt`, a link with no name, a missing `lang`). Fix all of them.
4. **Agentic Browsing checks**, if the brief lists them.

## Step 4. Fix

- **Find the real file.** Each audit lists offenders: a script URL, an image, a selector, a DOM snippet. Search the repo for the file name, the path or the snippet. Fix the source, not a build output.
- **One audit at a time.** Keep each change small enough to review.
- **Third-party code.** If the offender is on another domain (analytics, chat widget, tag manager, ads), do not edit vendor code. Say what it costs, and offer the options: load it later, load it on interaction, or remove it. Removing a third-party script is a business decision, so ask first.
- **Do not regress.** The brief ends with the audits that pass today. After each change, check you have not broken one of them. The common mistake is removing something that accessibility or SEO depended on while chasing speed.
- **Stay in scope.** Do not refactor unrelated code. Do not commit or push unless the user asks.

Each failing audit has a plain-language guide at `https://lighthouse-md.com/audits/<audit-id>` (also served as raw markdown at `https://lighthouse-md.com/audits/<audit-id>.md`). Read it when the short fix in the brief is not enough.

## Step 5. Verify honestly

PageSpeed Insights measures the **deployed** page. Local edits change nothing in the audit until they ship.

- Do not claim a new score from local changes.
- After the user deploys, run Step 2 again and compare metric by metric (LCP, CLS, TBT), not only the score. Lab scores move a few points between runs on their own.
- Real-user data covers the last 28 days, so it catches up slowly after a fix.
- For a check before deploying, `npx lighthouse http://localhost:3000 --view` runs Lighthouse locally. Its numbers differ from Google's servers, so use it to compare before and after, not as the final score.

## Step 6. Report

End with a short summary:

- What you changed, per audit, with file paths
- What you expect to improve, and what you could not measure yet
- What is left, and why (third-party code, needs a design decision, needs a deploy)
- How to re-run the audit

## What this skill sends where

- The URL you audit goes to `lighthouse-md.com`, which passes it to Google PageSpeed Insights. Nothing from the repo is sent.
- lighthouse-md.com keeps anonymous daily counts of which audits fail, with no URL attached. Policy: https://lighthouse-md.com/privacy
- To skip lighthouse-md.com entirely, set your own free key: `PAGESPEED_API_KEY=... npx -y github:bkocdur/lighthouse-md <url> --out LIGHTHOUSE.md`. The audit then goes straight to Google.
