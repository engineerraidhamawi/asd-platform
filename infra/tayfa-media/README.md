# Tayfa recording storage proposal · Review only

No live credentials or app connection. Use a dedicated approved project and opaque bucket and object names. Confirm Dammam availability, billing, institutional privacy approval and inherited IAM before a sandbox plan. No administrator or browser grants. Restrict create, mediated read and deletion to separate service identities. Check audit logging and alert on unexpected reads.

1. Before capture, verify guardian authority, purpose and consent, student assent and specialist assignment. Offer the same activities without recording. Use a trusted collection start in UTC. Reject missing or expired metadata at upload. Persist purgeAt with the session and propagate to derivatives. Never reset on upload or copy.
2. Enforce retention.mjs at the authenticated streaming gateway after verifying session and role. Recheck on each range request, stop streams at expiry or revocation and prevent caching. Do not issue direct object URLs. Block admins, unrelated specialists and families from raw media.
3. Schedule independent deletion at collection + 90 days or earlier upon withdrawal. Verify absence, retry failures, alert on overdue objects and reconcile orphans. Object age starts at creation and lifecycle actions run asynchronously. This rule is a fallback. Disable soft delete, versioning, replication, exports and backup copies. Review provider residual retention terms.
4. Verify residency separately for metadata, processing, logs, backups and any AI vendor. Keep media off Vercel. No AI processing pending review. Run synthetic upload, unauthorized access, withdrawal, cutoff, purge and restore tests before enabling capture.

References [Regions](https://cloud.google.com/storage/docs/locations) · [Lifecycle](https://cloud.google.com/storage/docs/lifecycle) · [Soft delete](https://cloud.google.com/storage/docs/soft-delete)
