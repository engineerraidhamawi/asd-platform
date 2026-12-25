# Intake review

Use Node 24 and run npm test. Preview is a browser-only walkthrough. All preview API routes are disabled because the Vercel database variable spans environments. Use fictitious observations only.

Before release, provision a separate local PostgreSQL database with the original schema and synthetic accounts. Apply prisma/upgrade-intake.sql once to that database, generate Prisma Client, and exercise login, logout, doctor and guardian isolation, consent, concurrent submissions, failed writes, pagination and review. Schedule expired LoginSession cleanup. Verify admin tools, remove any static source archive and audit remaining legacy endpoints before release.

The 40 prompts use the fixed intake-v1 catalog. Changes require a new version and retention of the prior catalog for historical review. No clinical score, facial inference, historical risk display or clinical PDF is authorized by this workflow. Obtain specialist and privacy review before any real intake. Existing synthetic results remain stored. No production migration is included in the build.
