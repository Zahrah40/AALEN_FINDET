# AalenFindet — MVP Plan

## 1. Project goal and local value

**AalenFindet** is an AI-assisted, trustworthy lost-and-found platform tailored to Aalen, Germany. Lost-item reports are currently scattered across social media groups, informal chats, and places where unclaimed objects are left. The MVP brings reports, location context, potential matches, and safer handover guidance into one lightweight civic-tech experience.

The product should help a finder report an item quickly, help an owner discover it without exposing identifying details to everyone, and help both parties arrange a safe return. AI supports descriptions and matching; it does not establish ownership by itself. The local map, German-language demo data, privacy-conscious defaults, and the official Fundbüro fallback make the prototype useful and understandable in Aalen.

### MVP objectives

- Show lost and found reports on an interactive map of Aalen and in a searchable list.
- Make reporting and searching usable in German, including realistic demo data around recognizable local places.
- Use AI where configured to extract public item details, generate a private verification prompt, and rank possible matches.
- Keep the image and contact path gated until the owner supplies a plausible answer to the hidden verification question.
- Provide practical public handover suggestions and a clear official Fundbüro Stadt Aalen fallback.
- Run with low setup and resource overhead on a low-spec laptop, including a complete mock mode when no OpenAI key is present.

## 2. End-to-end user flow and anti-fraud concept

### Finder reports a found item

1. The finder selects **Gefunden melden**, chooses or takes a photo, and enters an optional short note and date.
2. The browser compresses the photo before it is sent: resize to a maximum width of 800 px and encode as JPEG at quality 0.75. The UI shows the compressed preview and lets the finder discard or replace it.
3. The finder places a pin by clicking the map or chooses a nearby hotspot chip (Hochschule, Hauptbahnhof/ZOB, Mercatura, Stadtgarten, or Limes-Thermen). Exact private addresses are not requested.
4. `POST /api/analyze-image` asks OpenAI Vision (`gpt-4o-mini`) for a safe public description and a separate hidden blind-verification question with its expected answer. Structured output is validated with Zod. The public description must omit details useful for falsely claiming the item; the question should concern a subtle, visible feature that a genuine owner is more likely to know.
5. If `OPENAI_API_KEY` is missing or the request fails, deterministic German mock analysis supplies plausible public details and a hidden question/answer from the demo rules. The report flow remains usable and clearly runs in demo mode.
6. The finder reviews the public description and location, then submits the report. The server stores the record in `data/items.json`; the expected verification answer and original image reference remain private fields and are never returned by public item-list endpoints.

### Owner searches and verifies

1. The owner searches by keyword/category, selects **Verloren melden**, or browses reports on the map. They can provide a description and approximate last-seen location.
2. `POST /api/match` compares the lost-item description with found-item public descriptions and available category/location cues. It returns ranked candidate IDs and scores from 0–100%, with a short German explanation. AI matching is advisory; demo mode uses local deterministic matching so the interface still works without credentials.
3. Candidate cards show only public details. The candidate photo is blurred and the anonymous in-app chat is locked.
4. The owner starts **Besitz bestätigen**. `POST /api/verify-ownership` presents the stored blind-verification question without disclosing its expected answer. The owner submits an answer; the server compares it with the private answer using normalized text and, if configured, a constrained AI assessment that cannot reveal the answer. The endpoint returns only pass/fail and safe next-step guidance. Rate-limit attempts and avoid logging submitted answers.
5. On a passing answer, the image unblurs and the anonymous in-app chat unlocks. On failure, the image remains blurred and chat stays locked; allow a small number of attempts, then suggest contacting the Fundbüro or arranging an in-person check with the finder.
6. Finder and owner exchange messages through the item’s anonymous chat. The demo UI has a Finder/Owner role switcher and polls `GET /api/items/[id]/messages` every three seconds; `POST` adds a message. Clearly label this as a local prototype rather than secure production messaging.
7. The parties receive safe handover suggestions in Aalen: choose a busy public place during opening hours, bring another person if appropriate, and do not post home addresses or sensitive personal details. The official **Fundbüro Stadt Aalen, Marktplatz 30** is presented as the fallback/handover option. Confirm current contact details and opening hours from the city before a public launch.

### Anti-fraud and privacy boundaries

- Separate public report data from private verification data. Never return expected answers, private notes, contact data, or unblurred image URLs through public list/search APIs.
- Do not ask finders to publish serial numbers, full names, personal documents, or other details that could enable impersonation.
- Keep verification answers out of client state except for the submitted answer; do not put them in URLs, browser storage, logs, or mock API responses.
- Normalize and compare answers conservatively. A passing answer is a useful friction step, not proof of legal ownership. Support manual review or Fundbüro handover for ambiguous/high-value items.
- In this file-backed demo, describe the limitations plainly: JSON storage and local polling are for a single-user prototype, not concurrent or production use. A production release would need authentication, robust authorization, rate limiting, encrypted storage, moderation/reporting, retention controls, and a persistent database.

## 3. Lightweight tech stack and architecture

- **App:** Next.js App Router, TypeScript, React.
- **Styling and icons:** Tailwind CSS and Lucide Icons.
- **Map:** `leaflet` and `react-leaflet`, using OpenStreetMap tiles with no application API key. Keep the map client-only to avoid server-side DOM issues, and include OSM attribution. Tile delivery still depends on network access and the OSM tile usage policy.
- **Persistence:** `data/items.json`, read and written by server-only utilities. Keep disk operations small and serialize writes to reduce accidental corruption. This is a hackathon/demo store, not a multi-user production database.
- **AI:** OpenAI API using `gpt-4o-mini` with image input for analysis and structured outputs validated with `zod`. Read `OPENAI_API_KEY` only on the server. Centralize prompts, schemas, error handling, and deterministic German mock fallbacks in `src/lib`.
- **Images:** Client-side HTML5 canvas compression in `src/lib/compressImage.ts`. For the prototype, store compressed image data or a local-safe reference in the JSON record with a size cap; keep the exact representation behind a repository helper so it can be replaced with object storage later.
- **Runtime:** Keep dependencies and client bundles lean. Load Leaflet only where needed, avoid heavyweight state libraries, and use simple React state and route handlers.

### Request and data flow

```text
Browser UI
  ├─ compressImage.ts ──> POST /api/analyze-image ──> OpenAI or German mock fallback
  ├─ map/list/report/search ──> /api/items (server validates and reads/writes JSON)
  ├─ candidate descriptions ──> POST /api/match ──> AI or deterministic local ranker
  ├─ private question/answer ──> POST /api/verify-ownership (server-only check)
  └─ unlocked anonymous chat ──> /api/items/[id]/messages (3-second polling)
                                      │
                                      └── data/items.json
```

## 4. Technical specification for implementation

### Data schema: `data/items.json`

Seed six realistic German demo reports spanning found and lost items. Use the exact local coordinates below (latitude, longitude) for the named Aalen hotspots and keep coordinates numeric:

| Hotspot | Coordinates `[lat, lng]` | Example demo report |
| --- | --- | --- |
| Hochschule Aalen | `[48.8384, 10.0736]` | Found black wireless earbud case near a campus bench |
| Hauptbahnhof/ZOB | `[48.8414, 10.0965]` | Found blue scarf close to the bus area |
| Mercatura | `[48.8371, 10.0938]` | Found small key ring near the shopping centre |
| Stadtgarten | `[48.8339, 10.0922]` | Lost red child’s water bottle in the park |
| Limes-Thermen | `[48.8286, 10.0881]` | Found glasses case near the entrance area |
| Aalen Innenstadt (near Marktplatz) | `[48.8378, 10.0933]` | Lost compact umbrella near the town centre |

Keep seed items varied and internally coherent; each should have a German public description, category, status (`lost` or `found`), timestamp, approximate coordinates, and demo image or placeholder. Found items may include private verification fields; lost items should not expose any such field. Suggested record shape:

```json
{
  "id": "demo-...",
  "type": "found",
  "title": "Schwarzes Ladecase",
  "publicDescription": "Kleines schwarzes Ladecase, nahe einer Bank auf dem Campus gefunden.",
  "category": "Elektronik",
  "location": { "label": "Hochschule Aalen", "lat": 48.8384, "lng": 10.0736 },
  "image": { "blurredUrl": "/demo/...", "privateUrl": "/demo/..." },
  "createdAt": "ISO-8601 timestamp",
  "verification": {
    "question": "Welche kleine Markierung befindet sich innen am Deckel?",
    "answerHash": "server-only value",
    "attempts": 0,
    "passed": false
  },
  "messages": []
}
```

The example is illustrative: keep verification secrets server-only and prefer a one-way hash for expected answers. Public serializers must use an explicit allowlist rather than spreading the full record. Seed records should make it possible to demonstrate matching and verification without using personal data.

### Client-side image compression: `src/lib/compressImage.ts`

- Accept an image `File`, decode it in the browser, and draw it to an HTML5 canvas.
- Resize proportionally so the maximum width is 800 px (and cap height as needed to avoid extreme images).
- Export JPEG at quality `0.75`; return a `Blob`/`File` suitable for the API and a preview URL for the report form.
- Handle decode/canvas errors, release object URLs, and reject unsupported or oversized input with clear German UI messages.
- Keep image processing client-side to reduce server RAM and upload size. Validate MIME type and size again on the server.

### Backend API routes

All routes validate request bodies, return predictable JSON error shapes, and avoid exposing private fields.

| Route | Responsibility |
| --- | --- |
| `POST /api/analyze-image` | Accept compressed image plus optional finder note; use Vision + Zod structured output or a realistic German mock fallback. Return public title/description/category and a private question/answer payload only to the report UI for immediate submission; never persist or expose the answer through a public endpoint. Prefer folding final persistence into a protected server-side flow so the browser does not become the source of truth for the secret answer. |
| `GET /api/items` | Return public item fields only; support optional status, category, and text filters. |
| `POST /api/items` | Validate and create a lost/found report; store private verification material on the server, not as trusted client-supplied fields. In the MVP, use a server-side draft/token or combine analysis and creation so the answer is not returned to the browser. |
| `POST /api/match` | Accept a lost-item description and optional location; return ranked candidate IDs, 0–100 scores, and brief safe explanations. Use OpenAI when configured and deterministic local scoring otherwise. |
| `POST /api/verify-ownership` | Accept item ID and answer; compare with private answer/hash server-side, throttle attempts, and return only pass/fail and unlock status. Never include the expected answer in a response. |
| `GET /api/items/[id]/messages` | Return chat messages only after the item is verified/unlocked in the prototype session. |
| `POST /api/items/[id]/messages` | Add a short validated message only after unlock; tag the demo sender role without collecting real contact details. |

**Prototype identity note:** a role switcher and in-memory/local demo unlock are not authentication. Keep the route boundaries explicit, label the demo limitations, and do not present this as secure against a person who can edit local JSON or call the API directly.

### Frontend UI: `src/app/page.tsx` and components

- Build a responsive German-first landing/workspace view with a split-screen map and report list. On narrow screens, switch to a map/list toggle or stacked layout.
- `AalenMap.tsx` uses Leaflet, centers on `[48.8378, 10.0933]`, displays item markers and selected-item state, and supports click-to-pin. Show attribution and a fallback if tiles fail to load.
- Report modal supports **Verloren melden** and **Gefunden melden**, photo selection, compressed preview, hotspot chips, click-to-pin, date, category, and a public description review step.
- Search and match cards show category, approximate location, age of report, score, and safe explanation. Do not show private verification details.
- Ownership gate keeps the found-item photo blurred and chat locked until the answer passes. Include a **Jury-Demo-Hilfe** panel with instructions for demonstrating a seeded item; it must not reveal verification answers through normal public APIs or claim the mock gate is production security.
- Anonymous chat uses a Finder/Owner demo role switcher and 3-second polling. Show concise privacy and demo copy; disable sending while locked.
- A persistent **Fundbüro Stadt Aalen** info card identifies **Marktplatz 30** as the official fallback/handover option. Verify city contact details and opening hours before a public release.
- Provide loading, empty, error, no-AI/demo-mode, and API-failure states in German. Keep controls keyboard accessible and images supplied with alt text.

## 5. Planned project structure

```text
AALEN_FINDET/
├── PLAN.md
├── package.json
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── .env.example                 # OPENAI_API_KEY placeholder only; never commit a real key
├── data/
│   └── items.json               # six German demo reports; server-only private fields
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── globals.css
    │   └── api/
    │       ├── analyze-image/route.ts
    │       ├── items/route.ts
    │       ├── items/[id]/messages/route.ts
    │       ├── match/route.ts
    │       └── verify-ownership/route.ts
    ├── components/
    │   ├── AalenMap.tsx
    │   ├── ReportModal.tsx
    │   ├── SearchPanel.tsx
    │   ├── MatchCard.tsx
    │   ├── OwnershipGate.tsx
    │   ├── DemoHelper.tsx
    │   ├── AnonymousChat.tsx
    │   └── FundbueroCard.tsx
    ├── lib/
    │   ├── compressImage.ts
    │   ├── ai.ts                 # OpenAI calls and mock fallbacks
    │   ├── schemas.ts            # Zod input/output schemas
    │   ├── items.ts              # server-only JSON read/write and public serializers
    │   ├── matching.ts           # semantic/local scoring helpers
    │   └── verification.ts       # normalization, hash checks, throttling helpers
    └── types/
        └── item.ts
```

## 6. Implementation checklist (after approval)

1. Initialize the Next.js App Router project with TypeScript, Tailwind, Lucide, Leaflet/react-leaflet, OpenAI SDK, and Zod; keep dependency choices minimal.
2. Create shared types, Zod schemas, server-only JSON storage helpers, public serializers, and six German demo items at the specified coordinates.
3. Implement image compression and a report form with compressed preview, hotspot chips, map click-to-pin, and German validation/error states.
4. Add image-analysis API behavior with OpenAI Vision structured output plus deterministic mock fallback; keep expected answers private through the server-side create flow.
5. Implement item list/create APIs and the responsive Aalen map/list UI.
6. Add search and candidate matching with 0–100 scores, safe explanations, and deterministic fallback scoring.
7. Implement ownership verification with server-only expected answers, limited attempts, locked blurred photos, and the demo helper.
8. Add gated anonymous chat with Finder/Owner demo role switcher and 3-second polling.
9. Add Aalen handover guidance and Fundbüro Stadt Aalen (Marktplatz 30) fallback card.
10. Add `.env.example` and concise run/demo instructions, clearly describing mock mode and prototype limitations.
11. After authorization to build, run the available project checks and manually inspect the main flow, map, mock fallbacks, verification gate, and responsive layout; fix issues found before handing over the MVP.
