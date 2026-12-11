# Website Backlog

Small, current follow-up items for the Not There Yet public website. Release procedures and terminology live in `WEBSITE_MAINTENANCE.md`; application product planning and implementation work belong in the separate iOS application repository.

Completed website work is tracked in Git history, release notes, and closed GitHub Issues rather than retained here indefinitely.

## Stabilization

1. **P1 — Complete the next release verification.** Run the post-deploy checklist on both hosts after the stabilization update reaches production. Use a browser that can reach the canonical site to verify the mobile App Store, Support, and Privacy journeys and keyboard focus.
2. **P2 — Investigate the SafeBrowse classification.** On December 10, the test network showed a SafeBrowse warning for the canonical hostname. Independent U.S. and European checks verified trusted HTTPS, working Support and Privacy pages, and redirects on the canonical hostname. Keep the App Store's working GitHub Pages links while investigating the network-specific warning.

The project coordinator records the tested revision and closes stabilization after CI and the post-deploy checks pass.

## Release maintenance

When the iOS app ships a meaningful new release, review the website against the current App Store listing and update only the pages, screenshots, metadata, support information, or privacy wording that materially changed. Follow `WEBSITE_MAINTENANCE.md` for the release checklist.
