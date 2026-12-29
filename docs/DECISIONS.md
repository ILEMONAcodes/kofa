# Decision Log — Kof'a

**Flexible, not a gate (ADR-019).** This log records what the team has decided or is assuming. It does **not** block anyone, human or AI.

- Every entry starts as `Proposed`. A `Proposed` entry is **usable as a working assumption** right away.
- An entry becomes `Accepted` when either developer writes their name and date in the *Approved by* columns (ideally both, but no one waits for it).
- If a developer disagrees, they mark the entry `Revisit`, add a note, and the work is adjusted as a normal task.
- Business questions (OQ-xx) live in `PRD.md` §10.2. Their defaults are usable as working assumptions; when one is decided, record it here and update the PRD.

Status words: `Proposed` (in use as assumption) → `Accepted` (approved) · `Revisit` · `Superseded by ADR-0yy`.

Format of an entry: Context → Decision → Consequences → Alternatives considered.

## Approval table (task J-0.3 / J-1.1)

| Item | Status | Approved by Dev 1 (FE) | Approved by Dev 2 (BE) |
|---|---|---|---|
| PRD v0.2 MVP scope (PRD §6) | Proposed | | |
| Scope addition: AI assistant with call-line handoff (FR-AI-*, tasks 6G) — priority Should | Proposed | | |
| Complaint verify-before-action workflow (FR-CMP-04/05) | Proposed | | |
| CRM→marketplace vocabulary mapping (OQ-21) | Proposed | | |
| Exclusions: gateway, subscriptions, featured listings (OQ-22) | Proposed | | |
| ADR-001 … ADR-017 (014–017 added in v0.2) | Proposed (in use) | | |
| ADR-018 — Product name is Kof'a | Accepted (decided 2026-10-26 by the developers' request) | | |
| ADR-019 — Flexible working mode, role-first AI sessions | In use (requested 2026-10-26); other developer to acknowledge | | |

---

## ADR-001 — Product shape: managed marketplace with a staff-operated back office
- **Context:** The source is a marketplace proposal; the brief uses CRM terms.
- **Decision:** Build a public marketplace (search, detail, landlord form) plus a staff back office that runs verification, inquiries, inspections and transactions. Landlords are records, not users, in the MVP.
- **Consequences:** No landlord dashboard; approvals are recorded by staff with evidence.
- **Alternatives:** Landlord self-service accounts (rejected for MVP: slows launch, adds auth surface; deferred).

## ADR-002 — Single repository with `/frontend`, `/backend`, `/e2e`
- **Context:** Two developers, shared contract, shared E2E tests.
- **Decision:** Monorepo; CODEOWNERS enforces ownership; path-filtered CI.
- **Consequences:** One PR can touch contract + one side; cross-side changes need both reviewers.
- **Alternatives:** Two repos (contract drift risk, harder joint E2E).

## ADR-003 — Authentication: cookie sessions, same-origin proxy, CSRF header
- **Decision:** Short-lived JWT access token (15 min) and rotating opaque refresh token (14 days) in httpOnly cookies; non-httpOnly `csrf_token` cookie echoed in `X-CSRF-Token` on unsafe methods; Next.js rewrites `/api/*` to the backend so everything is same-origin. Argon2id hashing. Refresh reuse revokes the token family.
- **Consequences:** SSR pages can authenticate with forwarded cookies; no tokens in JS-readable storage; CORS disabled in production.
- **Alternatives:** Bearer tokens in localStorage (XSS exposure; rejected); third-party auth service (cost/complexity for MVP).

## ADR-004 — API conventions
- **Decision:** Versioned `/api/v1`; envelope `{data, meta}`; unified error envelope with stable codes; page-based pagination; comma-separated multi-filters; `snake_case`; optimistic `version` field. Full text in `docs/API_CONTRACT.md` §2.
- **Consequences:** Framework default errors must be overridden (BE-2.2).

## ADR-005 — Money as integer kobo; time as UTC
- **Decision:** All money `bigint` kobo + `currency` (NGN). All timestamps UTC `timestamptz`, ISO 8601 `Z` in API. UI converts to Africa/Lagos.
- **Alternatives:** `numeric(14,2)` naira (rounding/formatting ambiguity).

## ADR-006 — Enumerations as `varchar + CHECK`
- **Decision:** No PostgreSQL enum types. Allowed values live in code constants and CHECK constraints, and are mirrored in the contract.
- **Consequences:** Adding a status is a normal migration.

## ADR-007 — Landlords are records; staff record approvals
- **Decision:** No landlord login in MVP. Verification and landlord approval of price/description are recorded by staff with method, note and time. Any change to price or description invalidates the approval (BR-01).

## ADR-008 — No payment gateway or escrow in the MVP
- **Decision:** Ledger records payments made to approved company channels; fees are computed by the backend from configurable rules; gateway integration is a deferred task (J-6.13).
- **Reason:** Proposal §8 requires legal review before holding funds; removes PCI/webhook scope from MVP.

## ADR-009 — Notifications through a transactional outbox
- **Decision:** `email_outbox` rows written in the same transaction as the business change, sent by a worker with retry. In-app notifications are optional.

## ADR-010 — Contract-first with generated types and drift checks
- **Decision:** `docs/API_CONTRACT.md` is the human contract; backend exports OpenAPI; CI compares the endpoint set; frontend generates TypeScript types from OpenAPI.
- **Consequences:** Contract disagreements surface as CI failures, not integration surprises.

## ADR-011 — Git workflow
- **Decision:** `main` is protected. Branches: `fe/<task-id>-slug`, `be/<task-id>-slug`, `joint/<task-id>-slug`. One task per branch, one PR per task, squash-merge. Reviews by the other developer. Never force-push a branch you do not own; never commit to `main`; check `git status` and fetch before starting and do not overwrite another developer's uncommitted work.

## ADR-012 — Mock policy
- **Decision:** Temporary frontend mocks follow `docs/ARCHITECTURE.md` §8 (labelled, only for `Agreed` endpoints, audited in CI, removed before acceptance).

## ADR-013 — Agent instruction files define roles; they are also usable as personas
- **Decision:** `agents/*.md` are authoritative role instructions. If real subagents are unavailable, the current session adopts one role at a time by announcing it and following only that file, with the Orchestrator rules in force.

---

## ADR-014 — AI assistant with mandatory human handoff (added v0.2)
- **Context:** The team wants an assistant to answer routine questions at any hour, and a guaranteed route to people when it cannot help.
- **Decision:** A backend-hosted assistant that answers only from published knowledge articles and public property data, with deterministic guards (category rules, retrieval confidence, repeated-failure counter, output filter, provider-failure fallback) that trigger a handoff. **Every handoff and the widget header show the company call line and support hours**, from admin settings. Message-the-team handoff creates a general inquiry with the transcript. The LLM key and prompts never leave the server. Provider is behind an interface (OQ-23).
- **Consequences:** Needs a knowledge base with an owner (OQ-25), evaluation suites (BE-6.31), cost controls, a privacy review of what is sent to the provider, and staff review of flagged conversations.
- **Alternatives:** Third-party chat widget (less control over data and refusals); human-only chat (not available out of hours); model-decided handoff only (not reliable enough).

## ADR-015 — Error codes are an open set; clients degrade by HTTP status (added v0.2)
- **Decision:** New error codes are additive (minor version). Clients branch on HTTP status first, then on known codes; unknown codes show `message` with the `request_id`. Non-envelope failures become client-side synthetic codes (`UPSTREAM_ERROR`, `NETWORK_ERROR`, `TIMEOUT`). The server may emit only registered codes (tested).
- **Consequences:** `ApiError.code` is typed as `string`; contract §2.4 holds the registry.

## ADR-016 — Currency and formatting conventions (added v0.2)
- **Decision:** NGN only; integer kobo on the wire; `₦` + `en-NG` grouping for display; decimals only when kobo ≠ 0; compact form only in dense UI with full value in tooltip/aria; string-based input parsing; percentages as basis points; fees rounded half up in integer arithmetic on the backend only. Test vectors live in contract §2.10 and are reproduced in tests on both sides.

## ADR-017 — Complaints are verified before action; reporters are confidential (added v0.2)
- **Decision:** Reports and complaints are unverified allegations until staff record findings, evidence, an outcome and actions. Staff may apply a time-boxed precautionary hold (unpublish) for high-risk reasons; permanent actions are admin-only and need a substantiated or partially substantiated outcome. Reporter identity is staff-only; report counts never trigger automatic action and are never public.
- **Consequences:** Investigation fields and checks in the schema; an admin review of holds within 2 business days; generic outcome emails only.

---

## ADR-018 — Product name is Kof'a (added 2026-10-26)
- **Status:** Accepted. Closes the naming part of OQ-01.
- **Context:** Docs used "the Platform" and a placeholder brand.
- **Decision:** The product is **Kof'a**, tagline **"the doorway to your home"**. Docs and UI copy use "Kof'a". Code identifiers, package names, database names and URLs use the ASCII form `kofa` (no apostrophe).
- **Consequences:** Logo, brand colours and domain are still open under OQ-01 and remain a token swap in the design system. Legal pages (OQ-18) must use the registered business name once it is known.
- **Alternatives:** Keep the placeholder name until branding is complete (rejected: slows copywriting and design).

## ADR-019 — Flexible working mode; AI sessions are role-first (added 2026-10-26)
- **Status:** In use. Requested by a developer; the other developer acknowledges when convenient. Not a blocker.
- **Context:** Requiring both developers to sign `DECISIONS.md` before any AI session could work stalled the team and made work inflexible, especially with two AI sessions running in parallel.
- **Decision:** (1) Proposed ADRs, PRD defaults and OQ defaults are usable as working assumptions; sessions name them in the Task Brief and list them under *Working assumptions* below. (2) Every AI session must still establish the developer role (frontend or backend) before doing anything else, and asks if it does not know it. (3) Shared-file and cross-area changes are reviewed at PR time, not approved beforehand. (4) Phase order and `Agreed` contract status guide the work but do not gate it. (5) Sessions still stop for ambiguity, destructive actions, failing tests they cannot explain, and anything using real money, real user data or final legal text.
- **Consequences:** Faster parallel work. Some work may need rework if an assumption is later rejected; that is accepted as the cost of speed. The `Revisit` status exists for this.
- **Alternatives:** Keep the sign-off gate (rejected: too slow); drop the role question (rejected: sessions would edit each other's areas).

## Working assumptions (AI and developers append here)

- 2026-12-29 — Dependency audit: the developer in charge approved one exception, GHSA-rr9w-vmjp-9cg9 (Pillow ImageMath, medium, no fixed release). The application does not use ImageMath. Remove it when Pillow ships a fix; all other advisories still fail CI.

- 2026-12-29 — FE-4.14 one-page publishing: the developer in charge asked for approval and publication on one page with nothing needlessly stopping it. Assumes one staff confirmation may record all five required checks as a desk review together with the landlord's approval of the current price and description (BR-01, FR-PROP-07). Detailed evidence notes become optional. A blocked landlord contact and an active complaint hold still stop publication. Contract 0.22.0, no migration.

- 2026-12-28 — BE-4.4 upload retries and limit: the developer in charge asked for both to be fixed. Assumes 30 new listings a day per contact phone is enough for a busy agent, and 300 per IP is an adequate abuse backstop while the client address may be a shared proxy. Contract 0.21.0.

- 2026-12-28 — FE-4.10 shorter listing form: the developer in charge, working both roles, approved a three-screen form and saving typed details on the agent's device. This overrides the earlier FE-4.10 rule against storing contact details in the browser. Local storage holds typed text only, for seven days, with a visible clear action; upload tokens, files and consent are never stored. The five-photo and one-document minimums (OQ-13 limits) are unchanged.

- 2026-10-30 — FE-6.16 administration/support presentation: implement Figma 80:2309 as 50 explicitly fictional UI examples using the merged staff shell. Fee defaults remain illustrative; no configured rates, real payments/ledger changes, permanent case actions, invitations, publication, support contact details or AI-provider calls are introduced. Contract/service integration remains separate; Developer 2 continues authorized frontend work.

- 2026-10-30 — FE-4.14 mobile staff presentation: continue the established fictional design-preview approach for all 37 source views in Figma 79:2309. No frozen-service shapes, identity checks, publication decisions or signed-document access are implemented. Branch retains client preview commit 1564bba; real service integration remains separate. Developer 2 continues explicitly authorized frontend work.

- 2026-10-30 — FE-5.7 mobile client presentation: continue the existing labelled design-preview approach while API_CONTRACT §4.7/4.8 remains Draft. Figma records and outcomes are fictional examples; no service mutations or backend mocks are introduced. Developer 2 continues previously authorized frontend work.
Format: `date · role · task · assumption relied on (ADR/OQ) · status (open | confirmed | revisit)`

2026-10-26 · backend · FE-1.4 Figma starter slice · Developer 2 explicitly requested shared UI/UX work for both developers; use ADR-018 name and OQ-01 placeholder wordmark/palette from UI_DESIGN_SYSTEM. Figma-only design plus small shared handoff notes; frontend/backend source unchanged. See docs/FIGMA_STARTER.md. · open

2026-10-26 · backend · FE-1.4 brand refresh · Developer overrides OQ-01's provisional teal/text-wordmark direction with supplied brown/cream logo reference and editorial inspiration; explicitly requests a similar recreated SVG and app-like mobile flow. Adopt #643B29 brown, #F7F3EE cream, #E8C8A8 tan, DM Sans plus Instrument Serif accents; update Figma and UI_DESIGN_SYSTEM for frontend review. Logo/colour direction selected; domain remains open. See docs/FIGMA_BRAND_REFRESH.md. · confirmed

---

## Decisions pending (business) — see PRD §10.2
OQ-01 (logo, colours, domain only; the name is decided) … OQ-26. Defaults in the PRD are usable as working assumptions and do not need sign-off to proceed.

## Decision record template
```
## ADR-0xx — Title
- Date / Status (Proposed|Accepted|Superseded by ADR-0yy)
- Context
- Decision
- Consequences
- Alternatives considered
- Approved by (FE, BE)
```

2026-10-26 · backend · FE-1.4 complete flows · Developer confirms contact registration within the landlord listing flow, preserving ADR-001/007 and no landlord login. Uses ADR-003 and draft contract 0.2.0 for client authentication. Retain brown/cream app-style mobile and omit profile-picture requirements. Explicit shared-design authorization; no source or contract changes. See docs/FIGMA_COMPLETE_FLOWS.md. · confirmed by Developer 2

2026-10-26 · backend · FE-1.4 full frontend design inventory · Developer explicitly requested all remaining frontend designs. Uses ADR-001/003/007/014 and OQ-03/04/11/13/18/24 working defaults. Later modules remain conceptual design against PRD intent; API shapes are not mocked or implemented before freeze. Include Could-tier designs separately labelled optional, while retaining all Won’t exclusions. Legal pages contain review placeholders; support number is unset; fictional data only. · open

2026-10-28 · backend · FE-1.4 filter/control corrections · Developer explicitly removes bathroom filtering from the UI; actual bathroom counts remain on listings and landlord property entry. Add dropdown choices for selectable fields, conditional Other text entry for preferences, and ₦100,000 budget steppers. Preserve existing desktop/mobile visual identity. Fixed role/state/result enums do not accept arbitrary Other values. Existing optional API bathroom parameter stays for compatibility; no endpoint shape is removed. Custom preference persistence needs J-4.1/J-5.1 reconciliation. · developer override

2026-10-28 · backend · FE-2.3 frontend architecture · Developer explicitly authorizes frontend scaffolding. Assumes ADR-002 repository split, ADR-003 same-origin cookie/CSRF transport and draft API contract 0.2.0; J-2.1/FE-1.4 do not block a standalone foundation. Developer’s same-turn correction retains original Figma brown/cream, DM Sans and Instrument Serif; no Inter/teal theme override. Public `[id]` route segment carries the contract slug; `/list-your-property` redirects to `/landlord`, preserving no-account contact registration. Manual public types await FE-2.5/OpenAPI. · working assumptions

2026-10-28 · backend · FE-4.13 desktop homepage · Developer explicitly authorizes implementing frontend from Figma while Developer 1 is unavailable. Node 14:219 is the token/layout source; linked City/Transaction menus provide open states. Assumes draft API 0.2.0 for query keys only; static fictional design content stays labelled and no endpoint is mocked. Other maps to supported `q` text search with an explanatory hint, not a new taxonomy enum. Full live-data acceptance waits for FE-4.11/J-4.15. Mobile is a later pass; no Figma edits. · working assumptions

- 2026-10-28 — FE-4.11 desktop search: assumes API contract 0.2.0 Draft public query keys and current Figma 14:220/desktop menu references. Six source cards remain disclosed fictional design content; apply saves URL preferences without claiming live filtering. Homepage handoff hydrates only supplied constraints. Live API/mobile acceptance remains outstanding.

- 2026-10-28 — FE-4.12: assumes current Figma 14:221 public detail and API 0.2.0 Draft schema; existing three fictional cards resolve by slug, unknown slugs 404. Report/assistant dialogs are explicitly unavailable-service previews; no data is sent. Gallery has three actual photos and no fabricated video. Full API/mobile and FE-6 report/assistant workflows remain separate.

- 2026-10-29 — Mobile browse: current 43:979 frames define home/search/detail/filter presentation. User explicitly adds a primary-brown, centered-logo launch transition for PWA direction. Reuse original palette/assets; add standalone manifest/icons without offline data caching. No OS status indicators are faked. Draft API/service integration remains separate; shared desktop behavior is retained.

- **2026-10-29 — Mobile auth presentation (FE-3.5):** Developer 2 continues explicitly authorized frontend work. Figma 43:981 is implemented using existing brown/cream tokens and common controls. Backend auth remains unavailable: native validation provides presentation feedback without requests, credential persistence, policy acceptance recording or fake sessions. Explicitly labelled `/auth-preview/*` routes expose fictional success/account designs; `/account` stays signed out. Native validation is a temporary presentation choice; RHF/Zod, live policies, server errors/loading, sessions and real email-token flows remain integration work. No endpoint mocks or contract changes.

- **2026-10-29 — FE-4.10 mobile landlord:** Developer 2 continues authorized frontend work using Figma 43:983. Assumes OQ-13 file limits and existing no-account contact registration. Native validation/local in-memory media selection only; no actual uploads, draft saving, consent recording or receipt creation. Source optional email/Other preferences stay in the presentation model; API serialization awaits agreed field treatment. Only labelled preview mode contains sample receipt/uploads; backend remains authoritative. Required PRD description/landlord-conditions fields appear below the source property fields. Original theme retained; no endpoint mocks or contract changes.

- 2026-10-30 — FE-6.26 mobile media/help presentation: Developer 2 continues authorized frontend implementation of Figma 82:2309. Assumes OQ-13 file limits and OQ-18 draft-only policy copy. Uses fictional, disconnected service examples; support number stays unconfigured, no AI provider calls or real mutations. The branch retains unmerged administration presentation work as a dependency.

- 2026-10-30 — FE-4.14 verification/transactions presentation: Developer 2 continues authorized frontend work on Figma 91:14886. Eight source states are fictional design previews; server-owned verification, approval validity, publication guards, fee quotes and permissions remain unchanged. “Other” preferences are local design inputs, not additions to API enums. Media/help presentation is retained as the shared-renderer and disclosure-link dependency.

- 2026-10-31 — FE-4.14 mobile review/feedback references: Developer 2 continues authorized frontend work for Figma 117:17185. Six distinct source states retain fictional staff data and separate service/example outcomes; no actual signed documents, approval decisions or publication. Recovery text describes future server-driven behavior; no fabricated Retry-After timer or email send is introduced. Other preferences are local only; original theme retained, contract unchanged.

- 2026-10-31 — FE-4.14 360 px responsive references: Developer 2 continues authorized frontend work for Figma 94:15534. Seven reference screens reuse the original theme and existing presentation flows. Assumes OQ-13 local upload limits. Queue filters operate on fictional source cards; Other inputs are local preferences. No new API enums, actual messages, investigation decisions or uploads. Reference records without supplied detail screens show an explicit unavailable state rather than opening another record. Existing media/help presentation is retained as a dependency.

- 2026-10-31 — FE-4.11 / FE-4.13 readable property cards: Developer 2 continues authorized frontend work. User authorizes readable captions and twelve varied illustrative listings with photos. Original inverse/gradient tokens and desktop three-card featured layout retained; sample catalogue expanded with locally stored Unsplash photos and provenance. New samples are fictional, not real listings or verification records; existing URL-only filter presentation remains disclosed. No API, fee, visibility or backend changes.

- 2026-10-31 — FE-1.4 UI copy/button polish: Developer 2 continues authorized frontend work. User explicitly overrides visible mock/design-reference commentary and requests stronger brown/light-text CTA emphasis. Original tokens and component geometry remain; key browse/record actions use primary buttons and secondary controls remain quiet. Fictional fixture/provenance information stays in repository handoffs. Unavailable services still report unsaved/unsubmitted actions, with Help links instead of shortcuts to confirmation layouts. Legal policy content remains pending finalisation; no backend integration, fee logic, permissions or contract changes.

### Working assumption / developer override — 2026-10-31: connected frontend local access

Developer 2 requested a coherent frontend journey, longer entrance, whole-card links and temporary access, and explicitly approved a six-character minimum for **local frontend walkthrough access only**. The existing `admin` role represents the requested super administrator and manages local example staff entries; no new API role is added. `NEXT_PUBLIC_LOCAL_ACCESS=true` opts into browser-tab sample access; example credentials are never saved or transmitted. Default `.env.example` remains false. Browser roles are navigation state, never server authorization. Real authentication retains contract v0.2.0's 10–128-character passwords, server sessions, admin provisioning and audit requirements. Existing screen fixtures stay sample records, with no real backend mutation. Task FE-3.6; see FRONTEND_CONNECTED_FLOW.md.

### Developer override — 2026-10-31: hosted team review before backend

The developer explicitly requests review sign-in privileges on the deployed link, not just localhost. This supersedes the earlier opt-in/local-only default: missing `NEXT_PUBLIC_LOCAL_ACCESS` enables sample frontend access; explicit `false` (or invalid values) disables it. `.env.example` now shows true. UI calls this Team review; no credentials, real identities, API permission grants or real staff invitations are introduced. Existing six-character temporary rule and `client`/`staff`/`admin` roles remain. Disable the review adapter before live authentication/private data integration. PWA Help and product login expose Staff & admin; shared money prefixes align to the input control. See DEPLOYED_REVIEW_ACCESS_FIX.md.

- 2026-10-31 — User chose server-protected review accounts now, usable on deployed Next.js without FastAPI. Single `/login`, roles from private server configuration, signed HttpOnly sessions and per-page server checks. Real staff invitations deferred. Supersedes browser-selected privileged roles and public staff links; no production API contract change. Developer 2 retains explicit frontend authorization.

- 2026-10-31 — User explicitly replaces temporary review accounts with real FastAPI/PostgreSQL authentication, selects an existing Neon project, and requests ignored backend/.env placeholders to fill privately. Database roles still assign shared-login destinations. User subsequently overrides password minimum to **8 characters**, maximum remains 128; common-password checks retained. Contract v0.3.0 records this change. ADR-003 is the working architecture; no external legal text or real email sent by this task.

2026-10-31 · backend · J-3.7 database authentication · Assumes ADR-003 and draft auth shapes, clarified by CR-AUTH-001 / contract v0.3.0. User selected existing Neon PostgreSQL, requested URL placeholders, then populated the private URLs and confirmed no prior records. User explicitly overrides password minimum to 8 characters. SMTP outbox remains non-sending until configured; draft policy metadata is internal-only and production registration remains gated on approved versions. Tests must force BOTH pooled and direct URLs to a guarded local database; never inherit a private Neon direct URL. · confirmed user changes; contract extension pending frontend review

### 2026-11-02 — FE-6.26 owner-supplied policy drafts

Working assumption: OQ-18 remains draft-only. Use the owner’s supplied Terms and Privacy text at the existing resource URLs as `draft-v1`, retaining unresolved placeholders and proposed business terms. Owner plans a replacement later; no legal approval inferred and no production registration gate changed.

### 2026-11-02 — Owner authorizes MVP client registration

Owner explicitly requests enabling client registration using the supplied provisional policies before counsel review. Set private deployment configuration `POLICIES_APPROVED=true` to enable the existing registration path. This records owner authorization for MVP use, not legal review or counsel approval. Policy pages remain visibly draft and unresolved placeholders remain. Retain `draft-v1` consent versions until replaced. Render must receive the same environment setting; local edits do not update hosting.

### 2026-11-02 — BE-4.2 property foundations

Working assumptions: draft property schema/contract, ADR-001 landlord contact records, OQ-02 Abuja taxonomy, OQ-13 default media limits. Metadata and local-only migration tests precede uploads; candidate Abuja neighbourhood seeds remain editable. No remote migrations or paid storage provisioned.

### 2026-11-02 — BE-4.3 private media service

Assumes OQ-13 media defaults and ARCHITECTURE §10 local/S3 drivers. All uploads remain private pending publication. Storage disabled by default; no provider or credentials selected. Resource guards: 25MP static images, 15-second file-only ffprobe, five-minute document read grants; draft upload capabilities expire after 24 hours. No HTTP endpoint behavior is introduced here; BE-4.4 integrates capabilities/rate limits/body bounds.

### 2026-11-02 — BE-4.4 owner resolves blocked-contact status

Owner explicitly selects “Keep every submission as submitted.” All completed landlord submissions enter submitted, including normalized phone/email matches against blocked landlord records. Matches get private contact notes and an audit flag for staff review; no public block warning, automatic rejection, or automatic in_review transition. This overrides the earlier DATABASE_SCHEMA landlords.blocked_reason routing note.

### 2026-11-02 — BE-4.5 staff property management

Working assumptions: §4.6 staff shapes and OQ-13 storage rules. Keep the 14-day stale-availability default. Staff detail/media additions/removal on published/archived/rejected records require explicit unpublish/reopen first; availability and media presentation metadata can update live records. Property PATCH requires version; assignment/availability/media metadata accept optional version and row-lock serialized changes. Private local file delivery additionally requires an active staff/admin session, unlike native S3 bearer URLs. Verification/publish transitions remain BE-4.6. API v0.5.0 / CR-STAFF-PROPERTY-001 documents these choices; frontend review at PR time. Staff email delivery/invitations remain pending; not forgotten or implemented in this task.

### 2026-11-02 — FE-4.14 live staff property connection

Owner explicitly requests frontend integration before pushing; Developer 2 continues authorized cross-area work on joint/FE-4.14-live-staff-properties. Keep original theme and existing route shell; replace property/landlord example data with actual BE-4.5 resources. Add private active reference options (CR-STAFF-PROPERTY-002, API v0.6.0) for area, amenity and staff IDs. Unsupported verification/publish routes show actual property detail and unavailable workflow information, never simulated success. Other domains retain existing presentation pending their own backend modules. Full publication/search integration J-4.15 remains outstanding; staff invitation email remains on the backlog. Local fictional PostgreSQL/files only for tests; no remote migration or live data changes. Large production media uploads still require hosting/storage verification.

### 2026-11-02 — BE-4.6 workflow working assumptions

Use §4.6 transition table and PRD BR-01/02. Verification is an in-review operation; landlord approval may also be renewed while approved or unpublished; editing a completed verification creates a fresh in-progress snapshot, never rewrites its checklist history. Passing needs identity/ownership_docs/location/price/features pass or NA with explanatory notes, with no failing optional checks. Cross-property evidence is rejected. Approval must match current integer price/currency/period and confirm current description; future/naive approval times rejected. Transition version mandatory; optional version added to verification/approval bodies for compatibility, always sent by the frontend. Return allowed_actions, allowed_workflows and publication_blockers from the server. Reopen retains historical/current verification/approval but approval/publish always recheck guards. No new expiry, photo-count, availability or blocked-landlord publication rule inferred. API v0.7.0 / CR-PROPERTY-WORKFLOW-001; user authorizes frontend connection in this task, no deployment or Neon migration. Staff invitation emails and Cloudflare R2/direct uploads remain reminders.

### 2026-11-04 — BE-4.7 public browsing working assumptions

Use API §4.3/4.5, PRD BR-01/03, OQ-11 location default and existing substring search. Public eligibility rechecks published/passed/current-approved data. Round coordinates to two decimals with a conservative 1000 m radius. Keep files private and provide visibility-gated local delivery / at-most-60-second signed S3 redirects instead of provisioning a public bucket. Issued grants may survive unpublication until expiry. Existing indexes assessed locally before adding migrations. No remote database access, infrastructure, direct uploads or staff email work. User explicitly authorizes frontend integration preserving original design. API v0.8.0, CR-PUBLIC-BROWSE-001; external review pending.

- 2026-11-04 owner override: defer BE-4.8 reusable development seed data. Test-only fictional fixtures remain; complete BE-4.9 hardening then the inquiry/messaging integration. Public reads recheck checklist integrity as defence in depth.

- 2026-11-04 J-5.1 working assumptions: OQ-08 requires registered clients; OQ-14 async text-only threads with 30-second polling. No attachments, automatic contact detection, mail delivery or inspection scheduling in this module. CR-INQUIRY-001 freezes additive request/response/lifecycle shapes; other-developer review pending.

- 2026-11-05 J-6.1 working assumptions (CR-APPOINTMENT-001): OQ-04 default fee zero/disabled; no payment operation. Require a qualified property inquiry; proposed/confirmed/reschedule_requested reserve the slot and one active appointment per inquiry. Rescheduling resets proposal/confirmation; completion/no-show can be recorded after the scheduled end. Exact-address disclosure conflict raised to owner (BR-03 vs FR-APPT-02/API privacy matrix); pending answer, no new client address disclosure implemented.

- 2026-11-05 owner clarification: show the property exact address to its client only after that client confirms the inspection. This narrow FR-APPT-02/OQ-11 exception updates general BR-03; no landlord contact/document/coordinate disclosure. Rescheduling withdraws disclosure pending fresh confirmation; cancellation/no-show also withdraw it.

- 2026-11-05 owner override: defer transactions/fee records (6B); proceed next with complaint/report contract and listing/general-case integration. Transaction/payment-linked complaint handling and financial notification/reporting dependencies remain pending. Staff invitation emails and Cloudflare storage remain pending.

- 2026-11-05 J-6.17 assumes OQ-16 defaults; weekdays/WAT for two-business-day holds; explicit hold/release, no automatic republish; saving investigation stages proposed actions, resolve executes atomically. Transactions/refunds remain deferred. Reporter outcome notices use existing private outbox; SMTP provisioning remains pending. Complaint contract v0.11.0 records these working assumptions.

- 2026-11-05 J-6.25 working assumption (owner-authorized reporting): OQ-17 system-derivable default; four current-status workload counts with WAT-inclusive date cohorts (submission/creation/scheduled/creation dates), not historical snapshots. Financial KPIs remain deferred. Backend plus existing dashboard integration explicitly authorized. API v0.13.0 reserves pending notification branch v0.12.0; no notification migration dependency.

- 2026-11-11 BE-6.27 working assumptions: OQ-12 default 14 days (configurable 1..365), never-confirmed actionable immediately, no automatic unpublish; owner defers email reminders. Reuse append-only audit for idempotent stale detections and confirmation history, with no migration. Staff let/sold/withdrawn outcomes map to existing public unavailable; legacy availability requests remain supported. User explicitly authorizes the connected staff UI. Branch stacks on dashboard 1814068 until its PR merges.

### 2026-11-11 — Support/editorial working assumptions (CR-SUPPORT-001)

Owner supplied +2348145935403 and Monday–Friday09:00–16:00 WAT as initial public support details, editable by admin; email unset. One interval/day, overnight/week-wrap supported, equal opening/closing means24 hours, overlaps rejected. English/plain text initial articles; published content must be unpublished before editing, stable slugs. No automatic article publication or final legal policies. AI remains disabled pending BE-6.30. Support config is no-store for immediate updates. User's ongoing authorization covers frontend connections. New migration is local-only until explicit production approval; pending notifications branch may require Alembic merge revision.

### 2026-11-11 — assistant workflow working assumptions (CR-ASSISTANT-001)

Owner requests assistant integration and usage controls while obtaining a key. Use a provider-configurable chat-completions adapter, disabled by default, test simulator only under app_env=test; no real provider/user data transfer now. Live host gate/key/model/URL plus admin switch and budget required. Source-selection/verified-excerpt mode limits unsupported generation; no private DB tools, actions, retry loop or full transcript to the model. Reserve conservative input-byte/output-token allowance atomically, plus independent host request ceiling; unknown/failed usage remains reserved and visible. Provider billing cap/free quota is separate, not guaranteed by code. Weekly support defaults retained. Anonymous capability may be explicitly claimed on client handoff; handoff/inquiry creation atomic and retry-safe.90-day dry-run retention preserves flagged/inquiry-linked data pending policy. Staff review date filters use inclusive WAT last activity. Existing authorized cross-area integration continues; assistant evaluation and UI are one module, live-model release checks remain pending.

### 2026-11-11 — assistant polish and live-check approval

Owner removes the entire artificial splash and requests mark-only thick loading orbit and concise assistant UI. Existing AI disclosure/privacy/contact remain available under About & contact; call link stays directly reachable. Owner approved one fictional Gemini check and 10,000-token daily cap. The single connection attempt timed out; its reservation remains counted, no retries or settings enablement occurred. Credentials unchanged. Enablement remains pending a successful provider connectivity check and host readiness. Additive admin diagnostics are contract v0.17.0.

### 2026-11-18 — owner override: code-managed assistant

Owner explicitly removes admin control of AI activation/budget. Backend readiness uses host provider/key/URL/model/live access/support contact only, daily code budget10,000 capped by host hard limit. Ignore legacy saved assistant settings and exclude them from support-settings writes. Admin usage remains read-only. Contract0.18.0; no migration, retries or private data expansion.

### 2026-11-18 — bundled public assistant guidance

Owner requests local Markdown sources instead of depending on published articles. Add seven allowlisted public .md files with guide-* citations; retain lexical RAG/source verification and existing published/property retrieval. Greeting-only messages are deterministic conversational UI, not factual model answers; no provider or quota needed. No arbitrary file access, private docs, legal/fee policy or model training.

### 2026-11-19 — explicit owner override: prompt-driven grounded conversation

Dev2 replaces deterministic casual_reply and exact-excerpt-only replies with one system-prompt-driven provider flow. All turns retrieve; allowed turns include clearly labelled public context (explicit empty marker), bounded redacted recent conversation history and current question. This supersedes the no-history/extractive-mode assumption of2026-11-11 and greeting-only deterministic choice of2026-11-18. Model replies are classified conversation/grounded/unsupported; company mode requires verified current source ID and exact evidence, citations generated server-side. No new API schemas/routes or knowledge-file changes. Safety.py unchanged: fees/payment/legal/private/injection still hand off before LLM, even if context exists. Semantic faithfulness and model self-classification remain probabilistic; source/quote/visibility/output safeguards are deterministic, not proof of entailment. No live evaluation or real user-history transfer performed during implementation.

### 2026-11-19 — owner-approved testing allowance

Owner explicitly approves raising the code daily token reservation allowance10,000→100,000 for testing. Existing ASSISTANT_HARD_TOKEN_LIMIT still caps it; zero/lower host values stop/lower calls. Existing usage and unknown reservations retained, no quota resets or retries. Does not change provider free-tier quotas. Pair with privacy-safe status/category diagnostics; no live requests made for this code change. Backend redeployment required.

### 2026-11-19 — owner-requested OpenRouter free-model failover

Owner requests one OpenRouter key and four free model choices, and authorizes replacing unavailable IDs. This supersedes the no-retry assumption only for the OpenRouter adapter: one attempt per configured model, at most four, bounded time admission, no hidden provider retries. Malformed answer JSON can fall through; failed grounding/safety cannot. Reserve all possible attempts before generation; daily request count remains user turns. Verified catalogue replacements Ling3.2 Flash and Particle1 precede requested NVIDIA Nano Omni and Cohere North Mini Code. Reject non-free IDs; zero prompt/completion price caps and data_collection=deny. Existing key is not transferred to a new provider; dedicated OPENROUTER_API_KEY required. No actual generation or customer data transfer during implementation. Contract0.20.2, no migration.

### 2026-11-19 — owner-approved generous local testing and per-attempt reservations

Owner requests a much larger testing allowance. Local configuration:5million daily tokens,
1,000 turns/day,1,000 new conversations/day and1,000 messages/hour per guest/user.
Conservative defaults retained; code maximum10million and private host hard cap remain.
Supersedes upfront four-model reservation: atomically reserve each actual fallback on the
original turn's accounting day; no duplicate request-count increment or unattempted charge.
Unknown attempted failures stay reserved. No historical usage reset, schema or provider quota
change. Render settings are not modified. Contract0.20.3.

### 2026-11-20 — submission recovery and Abuja catalogue

Owner authorizes joint frontend/backend fixes for landlord submission and staff/admin approval.
Public deployed taxonomy returned zero areas; policy endpoint returned approved=true with draft-v1
for terms/privacy. Preserve prior owner authorization for temporary MVP drafts, not legal approval;
no replacement/final legal text published. Expand the existing reference seed to38 areas using
FCTA district names; existing IDs/customizations remain untouched. Catalogue needs explicit deployment
seed, not fictional property records. Location dropdowns accept supported state/city/neighbourhood
choices only (no unusable Other choice); missing areas require catalogue additions. Other amenities
remain supported as private conditions. This narrows the earlier universal-Other design assumption
for fields that require a validated area_id. Existing five-photo/evidence/verification/current-owner-
approval/publication guards remain. No production listing approvals are performed automatically.
