# Repository instructions

Use ASD-STE100 Simplified Technical English (STE) by default.

## Project

- This is the personal website at https://enguerrand.dev.
- Keep Astro and static output. Content lives in `src/content/`; its schema is `src/content.config.ts`.
- Use Node.js 22.23.4 or later and npm. Commit `package-lock.json` with dependency changes.
- Build output is `dist/`. Cloudflare Workers serves it as static assets. Do not deploy or merge unless the user requests it.
- Preserve unrelated work. Use a scoped branch. After validation, commit, push, and create or update a pull request. Use Conventional Commits. Do not force-push.

## UI contract

- Follow [the design guidelines](docs/design-guidelines.md). Reuse one navbar and the existing harbour footer on every page. Hide the navbar name on Home; show “Enguerrand Allamel” as the home link elsewhere. Do not add page-specific navbar/footer designs or create new footer images.

- Preserve the Fraunces headings, Space Grotesk body text, blue accent, pale background, and restrained surfaces.
- Use Astro, Tailwind, and the existing components in `src/components/ui/`. Keep the current layout, spacing, card shapes, and shadows unless the user requests a design change.
- Use shared components and CSS tokens to keep the UI consistent. Do not add another UI system for routine content pages.
- Render native links on the server. Add an Astro `client:*` directive only when browser state is required.
- Keep page introductions and section headings compact. Avoid separate cards or badges that only repeat a heading.
- Use one H1 per page and H2 for sections. Check keyboard focus, anchor targets, phone layouts, and long text. Do not invent achievements or metrics.
- Keep content URLs, metadata, structured data, resources, and article text intact. A short `displayTitle` can differ from the full title.
- Import checked-in JSON at build time. Do not read source-relative files with `import.meta.url` inside compiled Astro pages. Missing data must not appear as a zero count.

## Blog

- Write posts in `src/content/posts/` as Markdown. Use `draft: true` until the author is ready to publish.
- Production listings, routes, and search must use the shared publication filter in `src/lib/posts.ts`. Exclude drafts and future posts. Local development can show clearly marked draft previews.
- Keep personal facts and opinions with the author. Do not write invented experiences or publish outlines. Use a real `publishDate` in `YYYY-MM-DD` format, interpreted as UTC.
- This is a static site. A future publication date needs a new build on or after that date.

## Autonomous work and human review

- Keep blog writing author-led. The author supplies the first draft. Return editorial suggestions separately unless the author asks you to apply them. Do not create placeholder posts or invent personal facts, opinions, or experience.
- For each task, state the expected result, allowed changes, protected content, required evidence, and stopping condition. Continue routine implementation and fixes within that scope.
- Use `npm run review:site -- --base origin/main` to produce the combined checks and review package. The base must be the intended target revision. Follow `docs/ai-workflow.md` for setup and evidence limits.
- Include the report path, exact base and candidate revisions, source hash, working-tree state, changed author-content paths, check results, and open decisions in the PR. A passing check is not author approval.
- Keep changes to checks, publication rules, workflow permissions, and visual expectations visible for human review. Do not weaken a check to make a change pass.
- Any source edit after validation makes the report stale. Generate new evidence after relevant changes. Do not describe a report from a dirty working tree as proof for its HEAD commit alone.
- Stop before merge, deployment, or publication unless the user has requested that action.

## Validation

- Run `npm run check:site`, `npm run build`, and `npm run test:site` on the final source. Run `git diff --check`.
- Inspect Home, the KubeCon talk, and the blog at phone, tablet, and desktop widths. Check at least one unchanged talk page and Stars for regressions.
- Verify headings, internal links, resources, keyboard focus, horizontal overflow, console errors, and JavaScript output. Keep Astro pages static unless a feature needs hydration.
- Record checks and evidence limits in the pull request. Screenshots do not prove screen-reader support or live video playback.

## Account quota use

- Keep one concern per coordinator phase. At a natural gate, retain a short handover with the exact head, changed files, check results, open processes, limits, and next step. Prefer a fresh context for a new phase. Aim to hand over or compact before active input grows past 80,000 tokens when its size is available.
- Start a subagent only for a distinct deliverable that saves total work. Give it a short task brief, file ownership, and exact references. Use no inherited chat history by default. Follow project model rules. End the agent after its result; do not send acknowledgement-only follow-ups.
- Batch independent reads and searches. Use narrow searches, then 40–80 lines. Do not reread unchanged files. Filter structured tool results before printing. Aim for at most 2,000 output tokens per inspection; expand only for evidence needed to decide the next action.
- Start a long command once. Use its completion event or a bounded wait instead of repeated status calls. Do not inspect the same unchanged status through several tools. Keep required user progress reports concise.
- Finish code, tests, benchmark evidence, and result notes before final validation. Keep one build owner. Agents run focused checks; the coordinator runs each required combined profile once on the final source. Repeat only after a relevant change, failure, or unresolved concern. Project check requirements still apply.
- Use Standard speed unless the user requests a faster tier. Keep required tests, approval controls, and model choices. Do not treat cached tokens as free quota or claim an exact quota saving from token counts.

## Private data and publication checks

- Treat commits, PR text, issue text, screenshots, and release files as public-ready, even when this repository is private.
- Never commit credentials, tokens, cookies, authenticated browser state, private keys, real scans, customer data, database exports, or unredacted logs. Use synthetic test data and placeholder values in example configuration.
- Keep local evidence under ignored `output/` or `artifacts/` directories. These folders are not safe places for secrets to be shared: inspect and redact each file before attaching it anywhere.
- Use repository-relative paths in committed documentation and PR descriptions. Do not include local usernames, home-directory paths, private hostnames, or links to private evidence in public text.
- Before staging, inspect `git status --short` and select explicit paths. Before committing, inspect `git diff --cached --name-status`, review the staged diff privately, and run `git diff --cached --check`.
- Run `gitleaks git --staged --redact --no-banner` before committing and `gitleaks git --log-opts="origin/main..HEAD" --redact --no-banner` before pushing (use the actual PR base if different). If Gitleaks is unavailable, install it from the official project or report the missing check; do not claim a clean scan. Keep scan output local and redacted.
- Review scanner matches before proceeding. A public identifier or synthetic fixture can be a false positive; document that reason without copying a sensitive value. Do not add broad exclusions or disable checks to get a passing result.
- `.gitignore` does not remove tracked files or earlier commits, and it does not control what a build or deployment uploads. Inspect new public assets, generated bundles, screenshots, archives, and their metadata before publication. Keep deliberate public assets and safe configuration examples available.
- If a credential may have been exposed, stop its publication and tell the owner privately with the repository, path, and revision, not the value. Recommend revocation or rotation. Do not test the credential, rewrite history, change visibility, or delete remote content without explicit authorization.
