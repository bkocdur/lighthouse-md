# Lighthouse-MD

**Free tool to fix PageSpeed Insights issues with AI.** It runs a Google PageSpeed Insights (Lighthouse) audit on any public URL and turns the result into a fix plan that an AI coding agent can follow: every failing audit, the exact files behind it, a short fix for each, real-user Core Web Vitals, and a list of the audits that pass today and must not break.

It ships as a **Claude Code skill**, a **CLI**, a [web app](https://lighthouse-md.com) and a [Chrome extension](https://chromewebstore.google.com/detail/lighthouse-md-pagespeed-a/cphchklbbkhglppapokhdbhnkhghhhnk). The skill and the CLI are open source (MIT) and need no signup and no API key.

```bash
npx lighthouse-md https://example.com
```

It writes `LIGHTHOUSE.md`. Then tell your agent: *"read LIGHTHOUSE.md and fix the failing audits."*

## Use it as a Claude Code skill

With the skill installed, you only say "improve the PageSpeed score of https://example.com". Claude Code runs the audit, reads the brief, fixes the failing audits in your repo, and tells you what is left.

```
/plugin install lighthouse-md --marketplace bkocdur/lighthouse-md
```

Other ways to install the same skill:

```bash
# skills CLI (Claude Code, Cursor, Codex and other agents that load SKILL.md)
npx skills add bkocdur/lighthouse-md

# by hand
git clone https://github.com/bkocdur/lighthouse-md
cp -r lighthouse-md/skills/lighthouse-md ~/.claude/skills/
```

The skill is one file: [`skills/lighthouse-md/SKILL.md`](skills/lighthouse-md/SKILL.md). It tells the agent to fix real-user failures first, to map each offender to a source file, to ask before removing third-party scripts, and not to claim a new score before the change is deployed.

## The workflow: a Lighthouse performance audit with Claude Code

1. **Audit.** `npx lighthouse-md https://your-site.com` runs PageSpeed Insights on the public URL and writes `LIGHTHOUSE.md`.
2. **Plan.** Ask Claude Code to read `LIGHTHOUSE.md` and say which failing audits it will fix, in which files. Plan mode works well here.
3. **Fix.** Let it change the code. The "do not regress" list in the brief tells it which passing audits to leave alone.
4. **Deploy.** The score is measured on the public page, so nothing moves before the change is live. A preview deploy counts.
5. **Audit again.** Run the same command. The new brief shows what is left.

The same five steps work with Codex, Cursor, Copilot and Gemini CLI.

## Use it as a CLI

```bash
# mobile audit, written to ./LIGHTHOUSE.md
npx lighthouse-md https://example.com

# desktop audit, printed to stdout
npx lighthouse-md https://example.com --strategy desktop --stdout

# another path or name
npx lighthouse-md https://example.com --out docs/LIGHTHOUSE.md
```

| Option | Meaning |
|---|---|
| `--strategy <mobile\|desktop>` | Lighthouse strategy. Default `mobile`, the one Google ranks with. |
| `--out <file>` | Output path. Default `./LIGHTHOUSE.md` (it was `./CLAUDE.md` before v0.3.0). An existing file that this tool did not write is never overwritten unless you pass `--force`. |
| `--stdout` | Print the brief instead of writing a file. |
| `--key <API_KEY>` | Your own PageSpeed API key (also read from `PAGESPEED_API_KEY`). The audit then goes straight to Google. Free key [here](https://developers.google.com/speed/docs/insights/v5/get-started). |
| `--direct` | No key, straight to Google's keyless quota. It is small and often exhausted. |
| `--force` | Overwrite an existing file. |

Needs Node 18 or later.

## Works with

- **Claude Code**: the skill above, or the CLI
- **OpenAI Codex, Cursor, GitHub Copilot, Gemini CLI, Windsurf, Aider**: run the CLI and tell the agent to read `LIGHTHOUSE.md`. The same file works for every tool
- **ChatGPT, Gemini, Claude and any other AI assistant**: run with `--stdout` and paste the brief into the chat
- **Any public page** that Google PageSpeed Insights can reach. Not `localhost`, not pages behind a login.

## What the brief contains

- Scores for the five Lighthouse categories: Performance, Accessibility, Best Practices, SEO and Agentic Browsing
- Real-user Core Web Vitals from the Chrome UX Report (last 28 days), when Google has data for the page or site, with a passing or failing verdict
- Lab metrics (LCP, CLS, TBT, FCP, Speed Index) and the throttling profile used
- Every failing audit: what it measures, the measured value, the estimated savings, the ranked offenders and a short fix
- Third-party code impact and main-thread work by category
- Framework advice when Lighthouse detects your stack
- A "do not regress" list of the audits that pass today

## Why not paste the raw Lighthouse report into the agent?

Raw Lighthouse JSON is about 800 KB of nested audit objects. The HTML report is built for people clicking through accordions. Pasting either into an agent loses the structure, and nothing tells the agent what already works. An agent needs:

- **Which audits failed**, and how much each one costs
- **The specific offenders** (this bundle, this image, this stylesheet), so the fix targets real files
- **A short fix per audit**, so it starts from the right approach
- **The metric values and throttling profile**, so "verify the fix" means something
- **A do-not-regress list.** Generating a fix is the easy half. Generating a fix that does not break an adjacent audit is the hard half.

## FAQ

**Is it free?**
Yes. The CLI and the skill need no signup at all. The web app and the Chrome extension are free too, with no account: they show the scores right away and ask for an email once before the file download.

**Is there an AI tool that fixes PageSpeed Insights issues?**
This is the planning half of one. Lighthouse-MD does not change your code. It writes the fix plan, and your AI coding agent (Claude Code, Codex, Cursor, Copilot, Gemini CLI) makes the changes in your repo for you to review.

**Will it improve my PageSpeed Insights score?**
It shows the agent what lowers the score and which files cause it. The score moves when those fixes are deployed. Run the audit again to check.

**How do I use Claude Code to improve my Lighthouse score?**
Install the skill, then ask Claude Code to improve the score of your public URL. Or run the CLI and tell Claude Code to read `LIGHTHOUSE.md` and fix the failing audits.

**Is this a PageSpeed Insights MCP server for Claude Code?**
No. It is a skill and a CLI, with no server to configure. An MCP server adds a tool that the agent calls during a session, and the agent then has to interpret what comes back. Lighthouse-MD runs once and leaves a file: the failing audits, the files behind them, a fix for each and the list of audits that must keep passing. It works in agents with no MCP support, and you can read and edit the plan before the agent starts. The two can be used together.

**Why LIGHTHOUSE.md and not CLAUDE.md or AGENTS.md?**
`CLAUDE.md` and `AGENTS.md` hold your project's standing instructions, and your agent loads them in every session. A page speed audit is a one-off brief. So the plan goes into its own file, `LIGHTHOUSE.md`, and never overwrites yours. Every agent can read it: tell Claude Code, Codex, Cursor or Copilot to read `LIGHTHOUSE.md`.

**Does it work on localhost?**
No. Google runs the audit, so the URL must be public. Use a preview deploy, or run Lighthouse locally in Chrome DevTools.

**Do I need a PageSpeed API key?**
No. Without a key the audit runs through lighthouse-md.com. With your own key it goes straight to Google.

## How it works, and where your URL goes

One PageSpeed Insights run (the hosted Lighthouse behind pagespeed.web.dev), then a plain transformation of the response into markdown. No model is involved in writing the brief, so the same audit always gives the same brief.

- **Default:** the URL goes to `lighthouse-md.com`, which calls Google PageSpeed Insights with its own key. The site keeps anonymous daily counts of which audits fail, with no URL attached. [Privacy policy](https://lighthouse-md.com/privacy).
- **With `--key` or `--direct`:** the URL goes to Google's API and nowhere else.
- Nothing from your repo is sent anywhere. The CLI has no telemetry.

## Fix guides

About 50 of the most common audits have a plain-language fix guide with code examples in the [Lighthouse audits explained](https://lighthouse-md.com/audits/) library: [LCP](https://lighthouse-md.com/audits/largest-contentful-paint), [CLS](https://lighthouse-md.com/audits/cumulative-layout-shift), [TBT](https://lighthouse-md.com/audits/total-blocking-time), [render-blocking resources](https://lighthouse-md.com/audits/render-blocking-resources), [unused JavaScript](https://lighthouse-md.com/audits/reduce-unused-javascript), [canonical tags](https://lighthouse-md.com/audits/canonical-tag) and more. Every guide is also served as raw markdown for agents: add `.md` to the URL.

## Data: how bad is web performance in the wild?

We ran this pipeline over **269 live Shopify and DTC storefronts** in July 2026. Median mobile Performance score: **48**. Median LCP: **10.0 seconds**. Full study with charts and method: [Mobile Lighthouse performance across 269 Shopify stores](https://lighthouse-md.com/reports/shopify-lighthouse-performance-2026). The dataset is in [`data/shopify-lighthouse-2026.csv`](data/shopify-lighthouse-2026.csv) (CC BY 4.0).

## Related

- **Web app:** [lighthouse-md.com](https://lighthouse-md.com) · paste a URL, copy the brief, or open Claude Code with one click
- **Chrome extension:** [audit the active tab](https://chromewebstore.google.com/detail/lighthouse-md-pagespeed-a/cphchklbbkhglppapokhdbhnkhghhhnk) in one click
- **Shopify app:** [Lighthouse-md on the App Store](https://apps.shopify.com/lighthouse-md) · the same audit inside your Shopify admin, with weekly tracking and Sidekick answers. 3 audits free.
- **Audit library:** [lighthouse-md.com/audits](https://lighthouse-md.com/audits/) · every guide also served as raw `.md` for agents

## License

[MIT](LICENSE). The Shopify study dataset is CC BY 4.0 (attribution: lighthouse-md.com).
