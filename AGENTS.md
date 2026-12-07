# AGENTS.md — Schedule-first

## Product contract
- Primary task: show the selected class, teacher or room schedule; lessons precede secondary tools in the DOM.
- Prefer native controls, meaningful labels, semantic HTML and the existing CSS tokens. No new framework or runtime dependency for styling.
- Use native details/summary to disclose secondary filters and methodology. Keep active filter counts visible even when collapsed; do not introduce new UI state or storage keys for disclosure.
- No slogans or decorative hero; keep warnings that affect interpretation, data freshness, offline behavior and local storage.
- Preserve URL parameters (mode, entity, day, view and existing filters), element IDs used by JavaScript, localStorage keys, export formats and all existing actions.
- Keep calculation logic in the existing *-core.js modules; UI and event handlers in their existing feature files. Do not mix layout refactors with data changes.

## Verification
- Run `npm test` (see package.json for supported Node flags).
- Serve with `npm start`; manually verify class/teacher/room, day/week, saved and advanced searches, mobile at 390px, dark theme, keyboard navigation, exports, offline reload and old deep links.
- When changing versioned assets, update index.html and sw.js together and bump the shell cache version.
- Make small reviewable PRs. Never change data or storage formats without a migration and tests.
