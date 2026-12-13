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

Write the brief to `LIGHTHOUSE.md`. Never write it to `CLAUDE.md` or `AGENTS.md`: those hold the project's own instructions.

```bash
npx -y lighthouse-md@0.3.0 "https://example.com" --out LIGHTHOUSE.md
```

Add `--strategy desktop` for the desktop audit. The audit takes 10 to 40 seconds.

No Node? The same brief comes from two HTTP calls:

```bash
curl -sS --get "https://lighthouse-md.com/api/analyze" --data-urlencode "url=https://example.com" --data "strategy=mobile" -o lighthouse-summary.json
curl -sS -X POST -H "content-type: application/json" --data-binary @lighthouse-summary.json "https://lighthouse-md.com/api/claude-md" -o LIGHTHOUSE.md
rm lighthouse-summary.json
```

If the audit fails, read the error. The usual causes are a URL Google cannot reach, a page that takes too long to load, or a redirect loop. Report the error to the user instead of retrying in a loop.

## Step 3. Read the whole brief, then plan

Read `LIGHTHOUSE.md` fully before changing anything. Then tell the user the plan in a few lines. Order the work like this:

1. **Real-user Core Web Vitals that fail.** If the brief has a section whose heading starts with "Real-user Core Web Vitals" and its verdict is FAILING, the failing vital comes first. Google ranks on these numbers, not on the lab score. Many sites have no real-user data. Then the section is missing, and the lab data leads.
2. **Lab metrics that miss their target.** Look at "Core Web Vitals / metrics": LCP over 2.5 s, CLS over 0.1, TBT over 200 ms. Fix the audits that name the cause of that metric (the LCP element, the element that shifts, the long tasks). These audits often carry no "estimated savings" figure. They still come before the ones that do.
3. **Other Performance audits, by estimated savings.** Render-blocking resources, unused JavaScript, image delivery. Skip to the next one when every offender is third-party code you cannot change (see Step 4).
4. **Accessibility, SEO and best-practices failures.** Most are small and exact (a missing `alt`, a link with no name, a missing `lang`). Fix all of them.

The brief shows Agentic Browsing only as a count ("2/3 audits passed"). Its failing checks are listed under the category they also belong to, so the steps above already cover them.

Where the brief and this skill disagree, this skill wins. The brief's "Workflow" section mentions grouping commits and re-running the audit on the website: do not commit unless the user asks, and re-run with Step 2.

## Step 4. Fix

- **Find the real file.** Each audit lists offenders: a script URL, an image, a selector, a DOM snippet. Search the repo for the file name, the path or the snippet. Fix the source, not a build output.
- **One audit at a time.** Keep each change small enough to review.
- **Third-party code.** If the offender is on another domain (analytics, chat widget, tag manager, ads), do not edit vendor code. Say what it costs, and offer the options: load it later, load it on interaction, or remove it. Removing a third-party script is a business decision, so ask first.
- **No mapped fix.** A few audits say "No prescriptive fix mapped". Work from the offenders and the measured value, and from the guide if one exists.
- **Do not regress.** The section "Currently passing · DO NOT BREAK" lists the audits that pass today. After each change, check you have not broken one of them. The common mistake is removing something that accessibility or SEO depended on while chasing speed.
- **Stay in scope.** Do not refactor unrelated code. Do not commit or push unless the user asks.

About 50 common audits have a plain-language guide with code examples. The list is at `https://lighthouse-md.com/audits/index.md`. Pick the guide whose title matches the audit: the URL is a readable slug, not always the audit id (for example `unused-javascript` is at `/audits/reduce-unused-javascript`). Add `.md` to a guide URL for raw markdown. Read a guide when the short fix in the brief is not enough. If no guide matches, carry on without one.

## Step 5. Verify honestly

PageSpeed Insights measures the **deployed** page. Local edits change nothing in the audit until they ship.

- Do not claim a new score from local changes.
- After the user deploys, run Step 2 again and compare metric by metric (LCP, CLS, TBT), not only the score. Lab scores move a few points between runs on their own.
- Check the `**Generated:**` time at the top of the new brief. Results are cached for a few minutes, so a re-run soon after the previous one can return the old audit. If the time is earlier than the deploy, wait five minutes and run it again.
- Real-user data covers the last 28 days, so it catches up slowly after a fix.
- For a check before deploying, `npx lighthouse http://localhost:3000 --view` runs Lighthouse locally. Its numbers differ from Google's servers, so use it to compare before and after, not as the final score.

## Step 6. Report

End with a short summary:

- What you changed, per audit, with file paths
- What you expect to improve, and what you could not measure yet
- What is left, and why (third-party code, needs a design decision, needs a deploy)
- How to re-run the audit

## What this skill sends where

- The command is pinned to a published npm version (`lighthouse-md@0.3.0`), so it runs the same code every time. Source: https://github.com/bkocdur/lighthouse-md
- The URL you audit goes to `lighthouse-md.com`, which passes it to Google PageSpeed Insights. Nothing from the repo is sent.
- lighthouse-md.com keeps anonymous daily counts of which audits fail, with no URL attached. Policy: https://lighthouse-md.com/privacy
- To skip lighthouse-md.com entirely, set your own free key: `PAGESPEED_API_KEY=... npx -y lighthouse-md@0.3.0 <url> --out LIGHTHOUSE.md`. The audit then goes straight to Google.
