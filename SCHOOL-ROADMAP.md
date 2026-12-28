# ASD | School and family development roadmap

The school-age pathway supports observation and referral. It does not determine a diagnosis, eligibility, classroom placement or access to services. Start with one school and its clinical partner. The first build uses a fictional eight-year-old and no patient API. The training role remains separate.

## P0 · Before any use with children

1. Clinical governance. Name a clinical lead, school safeguarding lead and privacy lead. Approve age groups, settings, escalation, languages and version history. Separate descriptive prompts from validated tools. Retire misleading test labels and any unsupported scores in the live workflow after review.
2. Age and context routing. Record age at observation, developmental history, preferred language, communication methods, access needs and accommodations. Exclude toddler tools from the school pathway. Confirm the intended age, edition, administration rules, translation, training and digital rights for each instrument before enabling it.
3. Consent. Verify guardian authority, document child assent where appropriate, explain purpose, allow refusal and pause, and manage separate time-limited permission for school input, clinical review and report sharing. Revocation must stop future access.
4. Identity. Distinct child, guardian, teacher, clinician, school coordinator, administrator and trainee roles. Invite teachers for named assignments only. Require staff MFA, expiry, revocation and record-level checks on every request. Trainees use fictional records only.
5. Data protection. School isolation, minimal data fields, retention and deletion rules, protected exports, encrypted backups, restoration drills, incident response, access reviews and audit records for reads, edits, downloads and sharing. Exclude identifiable information from logs and analytics. Review locally applicable requirements before real intake.
6. Release safeguards. Separate preview database and credentials, synthetic fixtures, rollback plan, concurrency and duplicate tests. Verify no cross-school, sibling or unassigned-child access. No camera, microphone, biometric analysis, timed ranking or automatic risk labels.

## P1 · First working pathway

7. Family intake. Capture strengths, goals, caregiver concerns, changes over time, routines, communication and helpful supports. Provide save/resume and review before submission.
8. Teacher portal. Assigned roster, observation window, classroom and break-time examples, context, support used, child response, explicit unobserved option and submission status. Hide family responses until review.
9. Child activity area. Adult-guided choices, pattern building and sequencing. Allow alternative communication, reduced stimulation, pause, skip, repeat and immediate stop. Keep a separate staff view. Record participation and support only. No inference from pace, refusal or accuracy.
10. Clinician comparison. Source, date, setting and completion for each entry. Show independent observations side by side. Keep unobserved separate from missing. Flag different reports for discussion without averaging. Let clinicians request clarification.
11. Clinical review. Direct observation, developmental history, relevant hearing, vision, language and other assessments, specialist referral, review notes and named sign-off. Provide a separate urgent escalation route per approved local protocol.
12. Follow-up. Agreed priorities, practical accommodations, responsible person, review date and reminders. Give families a plain-language report and teachers only the agreed support plan. Version and amend signed reports without overwriting originals.

## P2 · After pilot acceptance

13. Longitudinal timeline with comparable observations by setting and instrument version. Show strengths, changes in support and goals without a composite autism percentage.
14. Instrument library with licensed forms, trained-user permissions, official scoring only when permitted, quality checks, follow-up requirements and local Arabic validation.
15. School operations. Referral tracking, appointment coordination, outstanding forms and consent expiry. Suppress small groups in aggregates. Exclude individual clinical results from school analytics.
16. Accessibility. Arabic RTL and English, plain language, audio instructions where appropriate, adjustable text and contrast, keyboard, screen reader, touch and low-bandwidth testing with families.
17. Reliability. Test autosave, connectivity loss, delivery retries, duplicate invitations, expiry, export redaction, monitoring, recovery and privacy-preserving support diagnostics.
18. Integration. Opt-in exchange with approved school and clinical systems, identity matching, revocable permissions and traceable exports.

## P3 · Research and quality improvement

19. Clinician-reviewed draft summaries with links to each observation, missing-data flags, explicit corrections and approval. No autonomous clinical recommendations. Require data-processing review before sending information to any model.
20. Pilot evaluation. Measure form completion, time to review, accessibility problems, unintended disclosure, missed referrals and user understanding. Evaluate language and age groups separately. Require independent clinical validation before making any screening accuracy claims.

## Acceptance gates
- Preview: exercise both languages, missing information, independent entries, child pause and stop, review and clear. No personal data, persistent storage or patient API.
- Pilot: clinical, safeguarding and privacy sign-off, access matrix tests, restoration exercise and documented escalation contacts.
- Release: verified permissions, reviewed Arabic content, support process, monitored rollout and rollback rehearsal.

## Clinical references
- [NICE CG128 recommendations](https://www.nice.org.uk/guidance/cg128/chapter/recommendations)
- [CDC clinical testing and diagnosis](https://www.cdc.gov/autism/hcp/diagnosis/index.html)
- [M-CHAT permissions](https://www.mchatscreen.com/mchat-rf/permissions/)
