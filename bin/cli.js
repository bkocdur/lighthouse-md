#!/usr/bin/env node
// lighthouse-md: run a Google PageSpeed Insights (Lighthouse) audit on a URL
// and write a fix plan that an AI coding agent can act on directly.

const fs = require('fs');
const path = require('path');
const { runPageSpeed, buildClaudeMd } = require('../lib/pagespeed');

const pkg = require('../package.json');
const HOSTED = 'https://lighthouse-md.com';
// First line of a brief this tool wrote. Briefs made before 2026-12-06 start
// with "# CLAUDE.md", newer ones with "# LIGHTHOUSE.md". Both count as ours.
const BRIEF_HEADING = /^# (LIGHTHOUSE|CLAUDE)\.md · PageSpeed Fix Plan/;

const HELP = `lighthouse-md v${pkg.version}
Turn a PageSpeed Insights audit into a fix plan for your AI coding agent.

Usage:
  lighthouse-md <url> [options]

Options:
  --strategy <mobile|desktop>  Lighthouse strategy (default: mobile)
  --out <file>                 Output file (default: ./LIGHTHOUSE.md). Tell
                               your agent to read it. Any other name works.
  --stdout                     Print to stdout instead of writing a file
  --force                      Overwrite an existing file that this tool
                               did not write
  --key <API_KEY>              Your own PageSpeed API key (or set
                               PAGESPEED_API_KEY). The audit then goes
                               straight to Google.
  --direct                     No key, straight to Google's keyless quota
                               (small, often exhausted)
  -h, --help                   Show this help
  -v, --version                Show version

Without --key or --direct the audit runs through lighthouse-md.com, which
calls PageSpeed Insights for you. No key and no signup needed.

Examples:
  npx github:bkocdur/lighthouse-md https://example.com
  npx github:bkocdur/lighthouse-md https://example.com --strategy desktop --stdout
  PAGESPEED_API_KEY=xxx lighthouse-md https://example.com --out docs/LIGHTHOUSE.md

Web version (no install): https://lighthouse-md.com
`;

function parseArgs(argv) {
  const args = { strategy: 'mobile', out: 'LIGHTHOUSE.md', stdout: false };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--strategy') args.strategy = argv[++i];
    else if (a === '--key') args.key = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--stdout') args.stdout = true;
    else if (a === '--force') args.force = true;
    else if (a === '--direct') args.direct = true;
    else if (a === '-h' || a === '--help') args.help = true;
    else if (a === '-v' || a === '--version') args.version = true;
    else rest.push(a);
  }
  args.url = rest[0];
  return args;
}

// Hosted path: lighthouse-md.com runs PageSpeed Insights with its own key and
// returns the same summary and brief the web app shows.
async function runHosted({ url, strategy }) {
  const headers = { 'User-Agent': `lighthouse-md-cli/${pkg.version}` };
  const r = await fetch(`${HOSTED}/api/analyze?url=${encodeURIComponent(url)}&strategy=${strategy}`, { headers });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(body.error || `lighthouse-md.com returned ${r.status}`);
    e.status = r.status;
    throw e;
  }
  let md;
  try {
    const m = await fetch(`${HOSTED}/api/claude-md`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (m.ok) md = await m.text();
  } catch { /* fall back to the vendored builder below */ }
  return { summary: body, md: md || buildClaudeMd(body) };
}

(async () => {
  const args = parseArgs(process.argv.slice(2));

  if (args.version) { console.log(pkg.version); return; }
  if (args.help) { console.log(HELP); process.exit(0); }
  if (!args.url) { console.log(HELP); process.exit(1); }

  if (!/^https?:\/\//i.test(args.url)) args.url = 'https://' + args.url;
  if (!['mobile', 'desktop'].includes(args.strategy)) {
    console.error(`Invalid --strategy "${args.strategy}" (use mobile or desktop).`);
    process.exit(1);
  }

  // Never clobber a hand-written CLAUDE.md / AGENTS.md: only overwrite a
  // file this tool wrote, unless --force.
  const outPath = path.resolve(args.out);
  if (!args.stdout && !args.force && fs.existsSync(outPath)) {
    const head = fs.readFileSync(outPath, 'utf8').slice(0, 200);
    if (!BRIEF_HEADING.test(head)) {
      console.error(`${outPath} already exists and was not written by lighthouse-md.`);
      console.error('Pick another name with --out (for example --out PAGESPEED.md), or pass --force to overwrite it.');
      process.exit(1);
    }
  }

  const apiKey = args.key || process.env.PAGESPEED_API_KEY || '';
  const mode = apiKey ? 'your API key' : args.direct ? 'keyless, may 429' : 'via lighthouse-md.com';
  console.error(`Auditing ${args.url} (${args.strategy}, ${mode}) ...`);

  let summary, md;
  try {
    if (apiKey || args.direct) {
      summary = await runPageSpeed({ url: args.url, strategy: args.strategy, apiKey });
      md = buildClaudeMd(summary);
    } else {
      ({ summary, md } = await runHosted({ url: args.url, strategy: args.strategy }));
    }
  } catch (e) {
    console.error(`PageSpeed error${e.status ? ' (' + e.status + ')' : ''}: ${e.message}`);
    if (e.status === 429 && args.direct) console.error('Keyless quota exhausted. Drop --direct, or pass --key (free at https://developers.google.com/speed/docs/insights/v5/get-started).');
    process.exit(1);
  }

  if (args.stdout) {
    console.log(md);
    return;
  }
  fs.writeFileSync(outPath, md);
  const scores = Object.entries(summary.scores || {}).map(([k, v]) => `${k} ${v ?? '?'}`).join(' · ');
  if (scores) console.error(`Scores · ${scores}`);
  if (summary.field) console.error(`Real users (last 28 days): Core Web Vitals ${summary.field.passed ? 'passing' : 'failing'}`);
  console.error(`Wrote ${outPath}`);
  console.error(`Next: open your repo with your coding agent and say "read ${path.basename(outPath)} and fix the failing audits".`);
})();
