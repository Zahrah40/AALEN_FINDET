# AalenFindet Frontend Plan

This plan covers the frontend work: an English-first, bilingual interface for finding, reporting, verifying, and arranging the return of items around Aalen. German must be available throughout the interface. Build the screens with static/mock data first, then connect them to the backend once the shared API and item contracts are agreed.

## Working boundaries

- Frontend ownership: `src/app/page.tsx`, `src/app/globals.css`, and `src/components/`.
- Coordinate changes to `src/types/item.ts`, API response shapes, and `package.json` with the backend teammate before editing them.
- Keep public item details separate from private verification answers. The frontend should never receive or store expected answers.
- Use the existing Aalen coordinates and hotspot names from `PLAN.md`.
- Use English as the initial/default language and support German throughout. Centralize UI copy in translation dictionaries (or an equivalent localization layer), provide a visible language switch, and use locale-aware date formatting.
- Work on a separate frontend branch and merge through `master` after coordinating with the teammate.

## Phase 1: Agree on the contract and setup

1. Ask the backend teammate to confirm the shared item fields and API response shapes before either side depends on them.
2. Confirm the project setup: Next.js App Router, TypeScript, Tailwind CSS, Lucide, Leaflet, and `react-leaflet`. Coordinate dependency installation and `package.json` ownership so both people do not change it at once.
3. Pick the visual direction: friendly civic service, clear English and German labels, high contrast, and a calm palette that works on a map-heavy screen.
4. Define the small set of UI states needed for the demo: loading, no results, API error, mock/demo mode, selected item, verification locked, and unlocked.

**Deliverable:** agreed data/API contract, bilingual content approach, and a runnable base app from the teammate handling setup.

## Phase 2: Build the main page shell

1. In `src/app/page.tsx`, lay out the header, AalenFindet identity, language switch, search entry point, report buttons, and main map/results workspace.
2. In `src/app/globals.css`, establish typography, colors, spacing, buttons, cards, dialogs, and responsive breakpoints.
3. Create a small temporary set of mock items in a frontend-only module or inline fixture. Match the agreed item type and keep all verification secrets out of it.
4. Make the desktop layout useful with map and results visible together. On mobile, provide a clear list/map toggle or a stacked layout.

**Deliverable:** a navigable, responsive shell with realistic Aalen mock data.

## Phase 3: Map and result browsing

1. Implement `AalenMap.tsx` as a client component. Center it on `[48.8378, 10.0933]` and show item markers from the mock data.
2. Show OpenStreetMap attribution and useful behavior when tiles are unavailable.
3. Implement `SearchPanel.tsx` with keyword search and practical filters such as lost/found status and category.
4. Implement `MatchCard.tsx` to show the public title, description, category, approximate location, date, and (when available) match score and explanation.
5. Connect map selection and list selection so choosing a marker focuses the corresponding card and selecting a card highlights its marker.

**Deliverable:** the user can browse and select reports on the map or from the list.

## Phase 4: Report flow

1. Implement `ReportModal.tsx` with separate **Verloren melden** and **Gefunden melden** paths.
2. Add photo selection and preview. Call `src/lib/compressImage.ts` when available; show progress and German validation errors.
3. Add hotspot chips for Hochschule Aalen, Hauptbahnhof/ZOB, Mercatura, Stadtgarten, and Limes-Thermen.
4. Allow a map click to set an approximate pin and provide an accessible alternative for choosing a named hotspot.
5. Let the user review the public title/description and location before submission.
6. Use a temporary mock submit handler until `POST /api/items` and `POST /api/analyze-image` are ready; then replace the mock at one clear data-access boundary.

**Deliverable:** a clear report modal that works end-to-end with mock data and is ready for API wiring.

## Phase 5: Search, matching, and ownership gate

1. Add a lost-item description form or search mode that can request candidate matches.
2. Display match scores as approximate guidance, with a short explanation. Do not imply a score proves ownership.
3. Implement `OwnershipGate.tsx`: keep the photo blurred and chat locked before verification; display the question and answer field; show success/failure states from the API.
4. Unlock the photo and chat only after the backend confirms success. Never ship a correct answer in a component, mock response, browser storage, or URL.
5. Implement `DemoHelper.tsx` with safe instructions for the presentation. If a seeded demo answer is needed for the jury walkthrough, provide it through a deliberate demo-only mechanism agreed with the backend teammate, not through public item data.

**Deliverable:** owner flow supports match discovery and a visible verification gate without exposing verification secrets.

## Phase 6: Anonymous chat and safe handover

1. Implement `AnonymousChat.tsx` with a Finder/Owner demo role switcher, message list, composer, locked state, and 3-second polling after unlock.
2. Add sending, loading, empty, and error states. Clearly indicate that this is a local prototype and not production-secure messaging.
3. Implement `FundbueroCard.tsx` with **Fundbüro Stadt Aalen, Marktplatz 30** as the official fallback/handover option.
4. Add short German safety guidance: meet in a busy public place, avoid posting private addresses, and use the Fundbüro for uncertain or sensitive handovers.

**Deliverable:** both parties can demonstrate a gated conversation and see local handover guidance.

## Phase 7: Integrate and polish

1. Replace frontend fixtures with API calls through a small, consistent client data layer once endpoint shapes are stable.
2. Handle no-AI/mock mode visibly and gracefully; the UI must remain usable when the OpenAI key is absent.
3. Check keyboard navigation, focus behavior in modals, labels for form inputs, alt text, color contrast, and reduced-motion preferences.
4. Review desktop, tablet, and mobile layouts; ensure the map does not crowd out the core report and search actions.
5. Walk through the complete demo: browse a found item, view a match, fail and pass verification, unlock chat, and find the Fundbüro fallback.
6. Coordinate any contract or dependency changes with the backend teammate, then merge the frontend branch into `master`.

**Deliverable:** polished integrated MVP frontend ready for the hackathon demo.

## Suggested component ownership

| File | Frontend responsibility |
| --- | --- |
| `src/app/page.tsx` | Page composition, selected item, search/report entry points |
| `src/app/globals.css` | Global design tokens and responsive styling |
| `src/components/AalenMap.tsx` | Map, markers, pin placement, selected marker |
| `src/components/SearchPanel.tsx` | Search controls, filters, results list |
| `src/components/MatchCard.tsx` | Public item and match presentation |
| `src/components/ReportModal.tsx` | Lost/found report form and review step |
| `src/components/OwnershipGate.tsx` | Blurred photo and verification UI |
| `src/components/DemoHelper.tsx` | Demo walkthrough guidance |
| `src/components/AnonymousChat.tsx` | Locked/unlocked anonymous chat interface |
| `src/components/FundbueroCard.tsx` | Aalen handover and Fundbüro fallback |

## Definition of done for the frontend

- A user can switch between English and German and browse reports, search/filter, select a map marker, and open a report flow in either language.
- The lost/found form supports photo preview, approximate location, and a review step.
- Candidate matches are presented as guidance; ownership remains gated until server confirmation.
- A failed verification keeps the image blurred and chat locked; a successful verification unlocks both.
- Chat and Fundbüro guidance are visible and understandable in the demo.
- Main flows work at desktop and mobile widths, with keyboard-accessible controls and clear loading/error/empty states.
