# FE-4.10 — live landlord submission integration

Task Brief: FE-4.10 with the remaining property integration journey. Developer 2, explicit frontend authorization. Branch joint/FE-4.10-live-landlord-submission, stacked on the pushed BE-4.7 public browsing dependency. Existing registration-recovery notes and personal files stay outside this task.
Objective: the established landlord wizard creates an actual contact/property draft, uploads/removes private files, submits once and displays the server receipt; staff can verify/publish it and visitors can browse it.
Required docs: API §2/4.3/4.4/4.5/4.6, existing submission schemas/services, PRD BR-01/03 and FR-PROP, FE-4.10/J-4.15 plan and original submission design/components.
Dependencies: BE-4.4/4.6/4.7 APIs implemented and locally tested. Contract v0.8.0 unchanged; endpoint integration status will advance after verification.
Files: submission model/transport/types/wizard/media, frontend tests and integration documentation. No deployment, production seeding, database migration, invitations or storage provisioning.
Acceptance: no landlord account; live taxonomy/current policy consent; valid integer-kobo payload; real file progress/error/retry/removal; minimum five photos and ownership/authority proof; minimal actual receipt, no manufactured success; CSRF and scoped upload token; no token/contact/document browser persistence; desktop/mobile consistency, inline errors and safe duplicate-submit handling.
Working assumptions: the existing API has no public draft-update/read endpoint. Keep all editable fields/files on-device until final review/consent, then create the immutable server draft, upload sequentially and submit. On a known upload failure retain the in-memory draft/file receipts and resume without resending successful uploads; details lock after creation, with files still removable. Unknown network outcomes never retry automatically. Refresh loses the in-memory capability; tell users to keep the page open. No new endpoint or hidden mapping to invented area/enum values; use active taxonomy and explain unsupported choices. Other amenities are private descriptive conditions, not fabricated taxonomy codes. Published media still depends on configured private storage; Cloudflare/direct uploads remain pending.
Tests: payload/transport/state validation, full frontend unit/lint/typecheck/build/mock audit; real local PostgreSQL/FastAPI/Chrome owner submission (including partial failure/removal/retry) → staff review/verification/approval/publication → anonymous search/detail/unpublish. No real user records or cloud files.

## Validation and deployment limits

Three Chrome browser checks passed against isolated local PostgreSQL/FastAPI and the production Next build. The complete journey exercises real JPEG/PDF validation, partial upload failure, server file deletion, resumed uploads without another draft, idempotent receipt, staff verification and owner approval, publication, anonymous search/detail/media privacy and unpublication. Mobile widths 360/768 and desktop 1280, accessibility checks and receipt/detail screenshots were checked. Production build passed. Frontend lint/typecheck passed; 133 unit tests across 24 files and the mock audit passed (no active TEMP-MOCK handlers). Receipt and desktop detail screenshots were visually inspected; gallery images in this test are generated solid-colour JPEG fixtures.

No API shape, schema, backend code or dependency changed. Registration recovery notes and personal files are excluded. No production database, user records or cloud storage were modified. Deploy both existing services with the configured API origin. Ensure active area/amenity taxonomy is seeded using the documented seed-taxonomy command and private deployed storage is configured; production seeding requires a separate authorized operation. Cloudflare R2/direct uploads and staff invitation email remain pending. Real video probing was not exercised because local ffmpeg/ffprobe are unavailable; deployed video handling depends on the existing backend runtime and hosting request limits.

Refresh loses the draft capability and selected files. Keep the page open during submission. Known failed uploads can be corrected and retried; confirmed files are retained. An unknown upload outcome blocks automatic resend to avoid duplicates. Details are immutable after server draft creation; start a new listing to change those details. Existing abandoned private drafts are subject to the separate retention/cleanup work.

## Three-screen form — 2026-12-28

This section replaces the six-step and "refresh loses details" descriptions above.

- **Screens:** property → photos and proof → contact, summary, consent and submit. State and city appear only when there is a choice. Intended use is always sent as residential.
- **Defaults:** furnishing, availability, payment terms and negotiability are collapsed, stated on the form and repeated in the summary. Payment terms reset when rent/sale or the rent period changes.
- **Title:** an empty title is sent as, for example, "3-bedroom apartment for rent in Wuse 2".
- **Saved on the device:** typed text only (`kofa-listing-draft-v1`, seven days, checked when the form opens). After submission only contact details remain. Tokens, files and consent are never stored.
- **Photos:** files over 1 MB are resized to at most 2048 px and re-encoded as JPEG at upload time. If the browser cannot do this, the original is sent. The 10 MB selection limit still applies to the original. Evidence documents are never altered.
- **Order:** uploads run one at a time because the API assigns photo order and cover on arrival.

## Upload recovery and submission limit — 2026-12-28

Contract 0.21.0, CR-LANDLORD-002. No database migration.

- **Retries:** each selected file has one ID, sent as `Idempotency-Key`. A timeout, dropped connection or 5xx response is retried after 2 and 5 seconds. After that the listing stays open and **Submit for review** resumes from the failed file. Rejected files (4xx) are not retried automatically. This replaces the earlier rule that an unknown outcome blocks the listing.
- **No duplicates:** the upload takes the property lock before looking for the ID, so an overlapping retry waits and returns the first receipt. Stored object names are unique per attempt, so cleanup after a failed attempt cannot delete a later success.
- **Removal:** a failed file can be removed even if the server's answer never arrived.
- **Draft creation:** if this is unconfirmed, trying again can leave an unused draft. Staff may see it with status `draft` when no status filter is set.
- **Limit:** 30 new listings a day per contact phone and 300 per IP address. The API container does not configure trusted proxies, so unless the host sets `FORWARDED_ALLOW_IPS`, `client_ip` can be a proxy address shared by many visitors. Login, registration, password reset and other per-IP limits have the same exposure and were **not** changed here.
- **Deploy order:** backend first. An older backend ignores the header, so a retry against it could store a photo twice.
