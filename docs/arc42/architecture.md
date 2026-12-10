# Garmin Rewind: Architecture (arc42, lean)

Status: first implementation, 2026-12-10. Items marked **(proposed)** were not decided by the owner and need confirmation.

Source design: Claude Design project "Garmin 2026 year review" (`Year in Review 2026.dc.html`, `rewind.jsx`).

---

## 1. Introduction and Goals

### 1.1 Requirements Overview

A public web app that turns a year of Garmin `.fit` files into an animated 9:16 "year in review" video, built with Remotion.

- Import `.fit` files, `.zip` archives or a folder, chosen manually by the user.
- Compute yearly statistics from the activities.
- Preview a 12-scene video (1080×1920, about 56 s).
- Let the user set title, units (km/mi) and accent colour.
- Export and download the video, rendered on the user's own device.
- Show seeded sample data before any files are loaded.

### 1.2 Quality Goals

| Priority | Quality goal | Scenario |
|:-:|---|---|
| 1 | #reliable: accurate stats | Totals in the video (distance, time, climb, activity count) differ by at most 1% from Garmin Connect for the same year. |
| 2 | #efficient: fast result | From choosing a full year of FIT files to a downloadable video takes under 5 minutes. Reference device: **(open)** |
| 3 | #secure: data stays local **(proposed)** | No FIT file content, statistic or GPS point leaves the browser. |

### 1.3 Stakeholders

| Role | Expectations |
|---|---|
| Owner and developer (Siebe) | A buildable plan that one person can maintain. Signs off 1.2. |
| End user **(proposed)** | Correct numbers, a shareable video, no account, no upload. |

---

## 2. Constraints

| Type | Constraint |
|---|---|
| Technical | Video is built with Remotion. |
| Technical | Rendering happens in the browser. This needs WebCodecs: Chrome 94+, Firefox 130+, Safari 26+. |
| Technical | In-browser rendering supports only a subset of CSS ([limitations](https://www.remotion.dev/docs/client-side-rendering/limitations)). |
| Technical | Input is FIT files only. There is no Garmin API integration. |
| Design | 12 scenes, 1080×1920, fonts Bricolage Grotesque and IBM Plex Mono. The design is original and does not copy Garmin's look. |
| Legal | Remotion's free licence covers individuals and companies of up to 3 people. Confirm eligibility for a public app with the [licence terms](https://www.remotion.dev/docs/terms). |
| Legal | The web renderer sends a telemetry event for every render. |
| Organisational | One developer. |

---

## 3. Context and Scope

```mermaid
flowchart LR
  U([User]) -- "FIT / ZIP files, settings" --> S[Garmin Rewind web app]
  S -- "preview, video file" --> U
  H[Static host] -- "app code, fonts" --> S
  S -- "render telemetry" --> R[Remotion]
  G[Garmin Connect] -. "manual export by the user" .-> U
```

| ID | Partner | Exchange | Channel |
|---|---|---|---|
| IF-01 | User | Files and settings in, video out | Browser file input and download |
| IF-02 | Static host | HTML, JavaScript, fonts | HTTPS |
| IF-03 | Remotion | Render telemetry, optional licence key | HTTPS |

**Out of scope:** accounts, server-side storage, server rendering, Garmin API sync, direct posting to social media.

---

## 4. Solution Strategy

| Goal | Approach |
|---|---|
| Accurate stats | Keep parsing and statistics as pure TypeScript, separate from the UI, tested against known Garmin Connect totals. |
| Fast result | Parse in a Web Worker. Render with `@remotion/web-renderer`. Measure render speed before porting all scenes. |
| Data stays local | Static single-page app with no backend. |
| Reuse the design | Port the scene layout and motion from `rewind.jsx` to Remotion. Replace the Claude Design runtime. |

| Design prototype | Target |
|---|---|
| `CompositionStage`, `useComposition()` (time in seconds) | `<Composition>`, `useCurrentFrame()` / `fps` |
| Scene cues from `window.OM_SCENES` | `<Sequence>` with a typed timing table |
| `Easing`, `clamp` from `animations-v3.jsx` | Remotion `interpolate` and `Easing` |
| `tweaks-panel.jsx` | Own settings form, passed as composition props |
| `support.js` | Dropped (prototype runtime; its source was not reviewed) |

---

## 5. Building Block View

```mermaid
flowchart TB
  UI[App shell and settings] --> IMP[Import worker]
  IMP -- "Activity[]" --> STATS[Stats engine]
  STATS -- "YearStats" --> UI
  UI -- "YearStats + settings" --> PLAYER[Preview: Remotion Player]
  UI -- "YearStats + settings" --> EXP[Exporter: web renderer]
  PLAYER --> COMP[Rewind composition]
  EXP --> COMP
```

| Block | Responsibility | Source in prototype |
|---|---|---|
| App shell and settings | File choice, progress, settings, errors | `RewindApp` |
| Import worker | Unzip, parse FIT, remove duplicates | `unzip`, `parseFit`, `loadFiles` |
| Stats engine | Turn activities into `YearStats` | `derive`, `estimateHist` |
| Rewind composition | 12 scenes, progress bar, route map | `Piece`, `Scene`, `projectRoute` |
| Preview | Play the composition (`@remotion/player`) | `CompositionStage` |
| Exporter | `renderMediaOnWeb()`, then download | Claude Design export |
| Sample data | Seeded demo year | `sampleData` |

**Core data:** `Activity { start, type, distance, timerTime, ascent, kcal, avgHr, maxHr, route? }`

---

## 6. Runtime View

### Create a video

```mermaid
sequenceDiagram
  actor U as User
  participant A as App
  participant W as Import worker
  participant S as Stats engine
  participant R as Renderer
  U->>A: Choose files or folder
  A->>W: Files
  W-->>A: Progress
  W->>A: Activities, HR histogram
  A->>S: Activities, year, units
  S->>A: YearStats
  A->>U: Preview
  U->>A: Export
  A->>R: YearStats, settings
  R-->>A: Progress
  R->>U: Video download
```

### Failure cases

| Case | Behaviour |
|---|---|
| File is not FIT or is damaged | Skip it and report the number of skipped files |
| No activities found | Show a message and keep the sample data |
| No GPS track | Show the "no GPS" variant of the scenes |
| No heart-rate samples | Estimate zones from average HR and label them "partly estimated" |
| Browser cannot render | Show the reason instead of the export button; preview still works |

---

## 7. Deployment View

```mermaid
flowchart LR
  subgraph Host[Static hosting]
    B[Built app and fonts]
  end
  subgraph Device[User device: browser]
    M[Main thread: UI, preview, render]
    W[Web Worker: import]
  end
  B -- HTTPS --> Device
```

| Environment | Setup |
|---|---|
| Development | Local dev server and Remotion Studio |
| Production | Static host, provider **(open)** |

---

## 8. Crosscutting Concepts

**Scene plan.** The order follows the design's timeline; the video runs slower than the design, with start times on the beats of the soundtrack. Animated silhouettes (`src/video/athletes.tsx`) move through the scenes.

| # | Scene | Start (s) | Shows |
|:-:|---|:-:|---|
| 1 | Intro | 0 | Year, title, active days |
| 2 | Distance | 6 | Distance, hours, marathon equivalent |
| 3 | Climb | 12 | Ascent compared with Everest |
| 4 | Months | 18 | Hours per month by sport |
| 5 | Split | 24.5 | Share per sport |
| 6 | Calendar | 30.5 | Daily activity heatmap |
| 7 | Effort | 37 | Longest activity by time |
| 8 | Route | 43 | Animated GPS track |
| 9 | All routes | 49.5 | The GPS tracks that stay close together, on one map |
| 10 | Heart | 56 | Time in 5 HR zones |
| 11 | Records | 62 | Personal bests |
| 12 | Streak | 68.5 | Longest streak, busiest week |
| 13 | Goals | 74.5 | Progress on the viewer's goals; only when a goal is set |
| 14 | Persona | 80.5 (74.5 without goals) | Athlete type from training habits |
| 15 | Outro | 86.5 to 93 (80.5 to 87 without goals) | Summary card |

**Determinism.** Every animated value depends only on the frame number. Sample data uses a seeded random generator.

**Units.** Statistics are stored in SI units and converted only for display.

**Dates.** Each activity uses the local time stored in its file, and the browser's time zone if there is none.

**Duplicates.** Activities with the same start time, sport and duration are counted once.

**Privacy.** FIT content stays in memory and is not stored or sent. No analytics on activity data.

**Personal details.** Name, photo and goals are optional, held in memory only and drawn into the video. The square format places the vertical story beside a side panel.

**Route privacy.** With hiding on, the single-route map loses 500 m at both ends and each track on the all-routes map a different 0.5 to 1.5 km, which blurs any circle around a shared start. It does not hide the neighbourhood: where tracks converge stays obvious.

**Fonts.** Fonts are self-hosted through `@fontsource` packages.

**Sound.** The visitor chooses the built-in track (generated by `scripts/make-soundtrack.mjs`), an own audio file or silence. Audio is encoded with the bundled `@mediabunny/aac-encoder`, because some browsers claim AAC support and then refuse to encode.

**Testing.** Unit tests for parser, import, statistics and route geometry with synthetic FIT files. Scenes were checked by eye in an exported video.

---

## 9. Architecture Decisions

### ADR-001: Render in the browser
- **Status:** accepted (owner)
- **Context:** public app, personal GPS and heart-rate data, one developer.
- **Alternatives:** Remotion Lambda, own render server.
- **Decision:** `@remotion/web-renderer`.
- **Consequences:** no render cost or uploads. Speed depends on the device, and only some CSS is supported. See R-01, R-02.

### ADR-002: FIT files as the only input
- **Status:** accepted (owner)
- **Alternatives:** official Garmin API, unofficial library, hand-written JSON.
- **Consequences:** no sign-in or API approval. Users must export files themselves.

### ADR-003: Keep an own FIT parser
- **Status:** accepted during implementation **(owner to confirm)**
- **Context:** only session, record and activity messages are needed.
- **Alternative:** official Garmin FIT JavaScript SDK, whose licence terms have not been reviewed.
- **Decision:** port the prototype parser to TypeScript and add a checksum check.
- **Consequences:** no extra licence. Format coverage is only tested with synthetic files.

### ADR-004: Static app without backend
- **Status:** implemented, follows from ADR-001
- **Consequences:** cheap to host. No shareable links or saved videos.

---

## 10. Quality Requirements

| ID | Tag | Scenario | Measure |
|---|---|---|---|
| QS-01 | #reliable | A full year is imported | Totals within 1% of Garmin Connect |
| QS-02 | #reliable | The same activity is in two files | It is counted once |
| QS-03 | #efficient | A full year is imported and exported on the reference device | Under 5 minutes in total |
| QS-04 | #secure | Network traffic is inspected during import and export | No activity data is sent |
| QS-05 | #reliable | A damaged file is in the folder | The other files are still processed |

---

## 11. Risks and Technical Debt

### Risks

| ID | Risk | Priority | Mitigation |
|---|---|:-:|---|
| R-01 | Rendering up to 2,600 frames (at 30 fps) at 1080×1920 may miss the 5-minute goal on slower devices (ADR-001, QS-03). | High | The longest sample video (86.5 s, with goals and photo) took 299 s once in headless Chrome on the development PC, at the limit of the goal. Slower devices are untested. |
| R-02 | The design uses styles not listed as supported by the web renderer: `vectorEffect`, `strokeDashoffset`, `fontVariantNumeric`, `textWrap`, repeating gradient backgrounds, and possibly CSS grid. | High | Handled: flex layouts and computed SVG paths replace these styles. Checked in an export in Chrome only; Firefox and Safari are untested. |
| R-03 | Large exports may exhaust browser memory because all files are read at once. | Medium | Process files one at a time in the worker. |
| R-04 | A shared route map can reveal where the user lives. | Medium | The first and last 500 m are hidden by default. A route that passes home midway still shows it. |
| R-05 | "Garmin" is a trademark; using it in a public app name may cause a complaint. | Medium | Check Garmin's brand guidelines or rename. |
| R-06 | HR zones use the highest recorded heart rate, so they can differ from the zones in Garmin Connect. | Medium | The user can enter a max HR. |

### Prototype defects

Found by reading `rewind.jsx`.

| ID | Defect in the prototype | State in the app |
|---|---|---|
| TD-01 | No duplicate detection | Fixed |
| TD-02 | Year chosen by activity count | Fixed: the user selects the year |
| TD-03 | Route scene could mix one activity's track with another's numbers | Fixed |
| TD-04 | Sessions under 60 s dropped | Fixed |
| TD-05 | Timer time labelled "moving time" | Fixed: "hours of activity" |
| TD-06 | Elapsed days capped at 365 | Fixed |
| TD-07 | E-bike rides counted as "Strength & other" | Fixed for e-bikes; other sports still fall under "other" |

### Open

- QS-01 (within 1% of Garmin Connect) has not been checked against real data.
- Scene timings are approximated from the design's timeline.
- Set `VITE_REMOTION_LICENSE_KEY` before publishing, once licence eligibility is confirmed.

---

## 12. Glossary

| Term | Meaning |
|---|---|
| FIT | Garmin's binary file format for activity data |
| Session | The summary record of one activity or sport leg in a FIT file |
| Composition | A Remotion video definition: size, frame rate, duration, component |
| Scene | One of the 12 timed parts of the video |
| Timer time | Time the activity timer ran, without pauses |
| HR zone | One of five heart-rate bands, each 10% of max HR from 50% upward |
| WebCodecs | Browser API for encoding video |
| YearStats | All values the composition needs for one year |
