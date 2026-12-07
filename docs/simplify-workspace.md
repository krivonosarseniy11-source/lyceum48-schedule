# Simplify the schedule workspace

Approved direction: the schedule is the primary task. Preserve the existing HTML/JS stack, data, storage, URL parameters and every action.

1. Group secondary schedule actions in a native «Ещё» disclosure. Keep sharing and theme available in the header.
2. Collapse independent supporting sections with native details/summary. Preserve target IDs; reveal enclosing disclosures before internal navigation, focus and initial/hash navigation.
3. Remove redundant copy and visual decoration. Retain source freshness, offline, calendar and personal-data caveats where relevant.
4. Keep calculations in existing core modules. Update offline shell versions together.
5. Verify existing tests, navigation regressions, desktop/mobile, dark theme, filters, downloads and offline shell.

Alternatives considered: a full rewrite adds migration risk; cosmetic CSS alone leaves competing actions and long content. Native disclosure changes the hierarchy without a new state model or dependencies.
