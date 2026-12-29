# UITS Course Mastery Portal Documentation

Welcome to the **UITS Course Mastery** portal documentation. This document describes the codebase file structure, architecture, and data routing flow of the Single Page Application (SPA).

Repository: https://github.com/oU1TS/course

---

## 📂 File Structure

The project is built using a lightweight, dependency-free vanilla web stack (HTML5, CSS3, ES6+ Javascript) and follows a clean separation of concerns:

```
c:\Users\gsmur\Documents\GitHub\[oU1TS]\course
├── index.html          # Main HTML5 shell and viewport layout container
├── obe_cracked.html    # Standalone single-page component layout for OBE Cracked
├── style.css           # Typography, themes (dark/light), layouts, modal, and copy styles
├── app.js              # SPA router, state manager, view renderers, and OBE Cracked controller
├── json/               # Centralized content database directory
│   ├── data.json       # Content database for roadmap, about, and join sections
│   ├── course.json     # Content database for course discussions and lectures
│   ├── lecture.json    # Synced content database for recorded peer classes and lectures
│   ├── technical.json  # Content database for technical discussions and workshops
│   ├── club_classes.json # Content database for Classes by the Club sessions
│   ├── faculty_guides.json # Content database for Faculty Guides sessions
│   ├── resource.json   # Content database for academic toolkits, drives, and trackers
│   ├── obe_data.json   # Content database for CO/PO outcome mappings, K-profiles, and sandbox tasks
│   └── admins.json     # Content database for department batchwise student admins and support links
├── render.html         # Local markdown document viewer
├── render.js           # Markdown parser and search engine for render.html
├── css/
│   └── render.css      # Markdown viewer stylesheet (KaTeX/Highlight/TOC)
├── explain.md          # Technical guide detailing data-to-view mapping rules
├── documentation.md    # Codebase architectural and lifecycle documentation
└── README.md           # Quick setup and introduction guide
```

### Detailed File Descriptions

1. **[index.html](index.html)**
   - Serves as the single viewport shell.
   - Contains static global elements: `<header>` (logo, navigation drawer, theme switch, hamburger toggle), `<footer>`, and three overlay modal shells: `#roadmap-modal` (for step details), `#lecture-select-modal` (for select dialogs when multiple related lectures exist), and `#notes-select-modal` (for select dialogs when multiple lecture notes exist).
   - Hooks up the main entry viewport: `<main id="content-app">`.

2. **[obe_cracked.html](obe_cracked.html)**
   - Standalone single-page component for **OBE Cracked**, bridging academic CO/PO course outline definitions into concrete developer skills.
   - Features the interactive hero narrative comparison carousel, dynamic course outline dropdown selector, outcome category filter tabs, outcome mapping card grid, and the action-to-outcome sandbox widget.

3. **[style.css](style.css)**
   - Stores design system tokens as CSS Variables in `:root` and `body.light-theme`.
   - Uses pure black (`#000000` default dark theme) and pure white (`#ffffff` light theme) color definitions (no gradients) with solid borders.
   - Contains styles for root dropdown menus, sub-accordion panels, batchwise admin department sub-dropdowns, resource card elements, select list cards, OBE Cracked component layouts, active navigation highlights, and link-copying success states.

4. **[app.js](app.js)**
   - Initializes the application and controls client-side routing based on `window.location.hash` and page context.
   - Lazily fetches and caches `json/data.json`, `json/course.json`, `json/technical.json`, `json/resource.json`, `json/obe_data.json`, and `json/admins.json` depending on the active page, saving states into in-memory variables.
   - Binds event listeners for UI interactions: mobile drawer toggle, theme switcher, modal popups, department sub-dropdown accordions (single-open behavior), root & child accordion expanders, copy-link clicks, active navigation highlight sync (`routePage`), OBE Cracked outcome filters, and narrative comparison carousel timers with hover/touch pause handlers (`initOBECracked`).
   - Normalizes single vs multiple note entries in `notesUrl` (`normalizeNotesUrl`) and compiles safe HTML templates.

5. **[json/data.json](json/data.json)**
   - Stores structural page metadata including motto descriptions, roadmap steps, about text blocks, and channel links.

6. **[json/course.json](json/course.json) & [json/lecture.json](json/lecture.json)**
   - Grouped peer recorded lectures, semesters, guided instructors, video links, and note URLs (supporting single strings, string arrays, or note object arrays) indexed by unique course IDs (`courseId`) and lecture IDs (`lectureId`).

7. **[json/technical.json](json/technical.json)**
   - Grouped technical workshop discussions, topics/sequences, semesters, guided maintainers, video links, and note URLs (supporting single or multiple note attachments) indexed by unique topic IDs (`topicId`) and discussion IDs (`discussionId`).

8. **[json/resource.json](json/resource.json)**
   - Curated study folders, repository links, and guides mapped to unique resource IDs (`resourceId`) and related course or lecture IDs.

9. **[json/obe_data.json](json/obe_data.json)**
   - Stores narrative comparisons, course outcomes mapped to Bloom levels and Knowledge Profiles (K-profiles), plain-English developer translations, applied evidence tasks, resume bullet points, and interactive sandbox developer tasks.

10. **[json/admins.json](json/admins.json)**
   - Content database maintaining department sub-dropdown listings (e.g. CSE), default open state flags, batch arrays (62nd, 61st, 60th, 59th), student admin names, roles, and direct contact buttons.

---

## 🔄 Data Flow & Routing Architecture

The application operates as a Hash-Based Client-Side Router for main portal views and supports dedicated page controllers for standalone components. Pages load dynamically without reloading the browser window.

### Architecture Diagram

The flow of initialization, user routing, and data binding is visualized below:

```mermaid
graph TD
    A[Browser loads index.html or obe_cracked.html] --> B[DOM Content Loaded Event]
    B --> C[app.js: initializeTheme]
    B --> D[app.js: routePage & navLink active sync]
    B --> E{Detect Page Context}
    E -->|index.html SPA| F{Match Hash Route}
    E -->|obe_cracked.html| G[initOBECracked: Fetch json/obe_data.json]
    F -->|#home| H[Fetch json/data.json & json/admins.json -> Cache]
    F -->|#about, #join| I[Fetch json/data.json -> Cache in appState]
    F -->|#discussions| J[Fetch json/course.json & json/technical.json -> Cache]
    F -->|#resources| K[Fetch json/resource.json -> Cache in resourcesState]
    H --> L[Call corresponding local Render templates]
    I --> L
    J --> L
    K --> L
    L --> M[app.js: Inject HTML into #content-app]
    G --> N[initOBECracked: Render cards, sandbox & carousel]
    N --> O[initNarrativeCarousel: 7s auto-cycle & hover/touch pause]
```

---

## 🕒 Version History

### 🔗 v1.9.4 — Narrow Mobile Horizontal Clipping Fix (Current)
* **Narrow Mobile Zoom (`style.css`, `css/render.css`)**: Added `@media (max-width: 479px)` setting `zoom: 90%` and `overflow-x: hidden` on `html` so viewports narrower than the `480px` mobile standard scale proportionally without horizontal clipping across both the main portal and the Markdown viewer.

### 🔗 v1.9.3 — Faculty Guides Dropdown
* **Faculty Guides (`json/faculty_guides.json`, `app.js`)**: Added a new **Faculty Guides** root dropdown (`#root-section-faculty-guides`) in the Discussions view backed by `json/faculty_guides.json`, cached in `facultyGuidesState`, and rendered via `renderTopicsOrFlat()`. Added the first entry: `Competitive Programming Guide by Akash Sir` (`faculty-guide-1`).
* **AI & ML Discussion 2 (`json/technical.json`)**: Added `tech-disc-3.2` under `#3 — AI and ML Discussions by Nelo_Angelo` with primary (`videoUrl`) and backup (`backupVideoUrl`) YouTube links.
* **Club CP Class (`json/club_classes.json`)**: Added `club-cp-8` (`C++ Basics and Career discussion`) at the top of `CSE-60` under `CP Classes`.

### 🔗 v1.9.2 — AI & ML Technical Discussions & Backup Video Support
* **New Technical Discussions Topic (`tech-disc-3`)**: Added `#3 — AI and ML Discussions by Nelo_Angelo` (`tech-disc-3.1`) to `json/technical.json` with primary (`videoUrl`) and backup (`backupVideoUrl`) YouTube links.
* **Optional Backup Video Button (`app.js`)**: Updated `renderDiscussionCard()` to render an additional **Backup Video** `.btn-video` button when `item.backupVideoUrl` is present.

### 🔗 v1.9.1 — Watch Party Multi-Video ~2h Scheduler, Checkboxes & New Playlists
* **10 Active Playlists (`json/watch_party.json`)**: Added 4 playlists suggested by `Zobayer Hasan (CSE-51)` (`Fun rants about coding!`, `Programming Languages | In One Video`, `C / C++`, `Popular Programming Courses`) plus `Calculus I Course` (`The College Prep School`, 53 videos) with exact video durations (`durationSeconds`, `duration`), removed `Recommended Channels & Platforms`, and made **Active Playlists** a collapsible dropdown (`.wp-playlists-dropdown`).
* **~2-Hour Day-Session Scheduler & Sorted Timeline (`app.js`, `style.css`)**: Updated `.wp-schedule-timeline` to sort ascending (`Week 1` → `Week 5`), splitting `> 2 hour` videos into `<= 2 hour` timestamped parts (`&t=...&end=...`) with a 15-minute rough-tail tolerance (so ~2h03m videos stay whole), coupling `< 40 min` / short intro videos alongside the next video, and rendering multi-video days as a collapsible dropdown on desktop (`>= 701px`) and a diagonally stacked card deck (`.wp-day-mobile-stack`) on mobile (`<= 700px`).
* **Dynamic Per-User Shuffled Continuation & 6-Month Reset (`Week 6–10+`)**: After Week 5 ends, or via the preview toggle, Watch Party shuffles all remaining unchecked videos deterministically per user into 5-week sprints (`Week 6–10`, `Week 11–15`, ...). The weekly sequence automatically resets to `Week 1` every 6 months anchored to **January 01** (`Jan 1` & `Jul 1`), and an extended timeline teaser (`.wp-schedule-next-teaser`) displays the next week count below the last week without revealing its content.
* **Top-Right Watch Checkboxes (`#playlist-viewer-modal`, Weekly Schedule)**: Added `.wp-watch-checkbox` controls at the top-right corner of every playlist video card and Weekly Schedule video card, syncing live with `public.course_progress` and the `#profile` **Course Mastery Activity** dashboard.
* **Per-Video Playback Progress Tracking (`YT.Player`)**: Upgraded `#video-player-modal` to use the YouTube IFrame Player API (`loadYouTubeIframeAPI()`, `persistActiveVideoPlayback()`), tracking `watched_seconds` and `duration_seconds` per student, resuming from the last position, and automatically checking `is_completed = true` upon completion (>= 90% or `YT.PlayerState.ENDED`).
* **Desktop Priority+ Overflow Hamburger Menu (`#nav-more-wrap`, `initDesktopPriorityNav`)**: Replaced the desktop nav auto-scroll banner with a Priority+ dropdown hamburger menu (`#nav-more-btn` / `#nav-more-menu`) in `index.html`, `obe_cracked.html`, `style.css`, and `app.js`. Less-central links (`About Us`, `Join Us`) are tucked inside the dropdown by default, and additional links (`Resources`, `OBE Cracked`, `Watch Party`, `Discussions`) progressively move into the dropdown as desktop viewport width shrinks (restoring all links into `#main-nav` on mobile `<= 768px`).
* **Watch Party Rooms (`#watch-room-modal`, `#nav-watch-room-btn`)**: Styled `#nav-watch-room-btn` as a red curved right-border protrusion below the header (with an enlarged play triangle) that slides in with animation when the `#watch-party` page loads and slides away when navigating to other pages. Clicking it opens `#watch-room-modal` backed by `public.watch_party_rooms` (with Supabase Realtime `postgres_changes`, Presence viewer counts, and polling fallback). On desktop (`>= 769px`) the lobby displays a 2-column grid (Create Room left, Active Rooms right), while on mobile (`<= 768px`) **Active Rooms** appears at the top in a vertically scrollable container above **Create a Watch Party Room**. Hosts broadcast what they are watching while joined viewers watch at their own pace with independent progress tracking.

### 🔗 v1.9.0 — oU1TS Central Database, Authentication & Course Progress Tracking
* **Centralized Authentication & Profile Views (`#auth`, `#profile`)**: Added `Render.auth()` and `Render.profile()` in `app.js` with monochrome styling in `style.css` and `#nav-auth-link` synchronization in `index.html` and `obe_cracked.html`. Supports email/password sign-in, student registration (numeric Student ID + department), Google OAuth PKCE (`flowType: 'pkce'`), self-service password recovery, and mandatory profile completeness checks (`isProfileComplete()`).
* **Central Database Integration (`public.profiles` + `course` Tag + `public.course_progress`)**: Connects to the shared oU1TS Supabase project, automatically appends `'course'` to `public.profiles.project_tags` via `add_project_tag('course')`, and persists per-student bookmarks and completion states in `public.course_progress` (`Save` / `Mark Done` toggles across Discussions, Watch Party, and Resources, surfaced inside `#profile`).
* **Deployment & Database Schemas (`scripts/build-env.js`, `doc/db/`)**: Added `scripts/build-env.js`, `.github/workflows/deploy.yml`, `netlify.toml`, `.gitignore`, `.nojekyll`, `doc/db/user_profile_schema.sql`, `doc/db/course_schema.sql`, and `doc/db/supabase_setup_guide.md`.

### 🔗 v1.8.3 — Past Contests Modal & Platform-Categorized Contest Links
* **Past Contests Modal (`json/club_classes.json`, `app.js`)**: Converted `Past Contests` under `Classes by the Club > CP Classes` from a direct link into a `#wip-info-modal` trigger (`modalLinks`) presenting `Archives` (Google Drive folder) at the top, followed by `VJudge Contests` and `Toph Contests` rendered via `render.html`.
* **Platform-Categorized Contest Tables (`note/links/`)**: Added `note/links/vjudge_contests.md` (20 VJudge contests) and `note/links/toph_contests.md` (6 Toph contests) formatted as Markdown tables for viewing in `render.html`.

### 🔗 v1.8.2 — Remove ECA Discussions & Nested Batch Layer in Club Classes
* **Removed ECA Discussions**: Removed the empty `#root-section-eca` root dropdown from the Discussions view (`app.js`), leaving the three active root sections (`Course Discussions`, `Technical Discussions`, and `Classes by the Club`).
* **Nested Subtopics Support (`subtopics`)**: Updated `renderTopicsOrFlat()` (via recursive `renderTopicsList()`) and `collectTopicDiscussions()` in `app.js` to support nested `subtopics` arrays inside topics, along with `expandAncestorTopics()` for multi-level deep-linking (`?topic=...`, `?discussion=...`).
* **CSE-60 Batch Layer, Past Contests & Official Website Modal (`json/club_classes.json`)**: Restructured `CP Classes` (`club-cp`) in `json/club_classes.json` to nest the 7 existing sessions under a `CSE-60` subtopic (`club-cp-cse-60`), added a `Past Contests` Google Drive link, and added an `Official Website` button opening `#wip-info-modal` ("Work in Progress" with contact links for updates) above batchwise subtopics via `.topic-links-bar`.
* **Single-Open Same-Layer Accordions**: Added `closeSiblingAccordions()` in `app.js` so expanding any root (mobile), course, topic/subtopic, or discussion/lecture dropdown automatically closes its expanded siblings in the same layer.
* **Built-in Bottom-to-Top YouTube Video Player Modal (`#video-player-modal`)**: Added a 100%-width bottom-sheet modal (with top viewport margin) in `index.html`, `style.css`, and `app.js` (`openVideoPlayerModal()`, `closeVideoPlayerModal()`, `parseYouTubeEmbedUrl()`) that intercepts YouTube video clicks across Discussions and Watch Party to play embedded YouTube videos in-app alongside the session description and an "Open on YouTube" link.
* **Watch Party Vertical Playlist Viewer (`#playlist-viewer-modal`) & New Content**: Updated `cs50x` in `json/watch_party.json` with the `PLhQjrBD2T380hlTqAU8HfvVepCcjCqTg6` playlist (13 lectures), added **How to Do Well in College** (`PL7YPshZMeLIa2KksLNqmWx_SANbSjaUbU`), added a `channels` section (**Giraffe Academy** and **freeCodeCamp**) rendered in Watch Party, and added a **Reading Resources** category (`howtocode.dev`) in `json/resource.json` with `suggestedBy` credits (`Zobayer Hasan (CSE-51)`). Clicking any Watch Party playlist card opens `#playlist-viewer-modal` (`z-index: 1015`), and selecting any video opens `#video-player-modal` (`z-index: 1020`) on top.

### 🔗 v1.8.1 — Desktop Discussions Grid & Modal View
* **Desktop-Only Discussions Grid (`@media (min-width: 769px)`)**: Converted `.root-discussions-container` on desktop viewports into a 2-column grid of interactive category boxes (`.root-accordion-item`), while preserving the inline stacked accordion layout on mobile (`<= 768px`).
* **Discussions Modal Window (`#discussions-modal`)**: Clicking any root discussion grid box on desktop opens `#discussions-modal` in `index.html`, mounting the category's `.root-accordion-content` into `#discussions-modal-body` via `openDiscussionsModal()` / `closeDiscussionsModal()` in `app.js` and restoring it cleanly on close, Escape, route change, or viewport resize to mobile.
* **Deep-Link & Nested Modal Support**: Updated `expandRootSection()` so `#discussions?section=...`, `?course=...`, `?topic=...`, `?lecture=...`, and `?discussion=...` deep links open `#discussions-modal` on desktop before expanding and scrolling to the target item, and layered `#notes-select-modal` / `#lecture-select-modal` (`z-index: 1010`) above `#discussions-modal`.

### 🔗 v1.8.0 — Classes by the Club, Kali Linux Discussions & Project Guidelines
* **Classes by the Club (`json/club_classes.json`)**: Added a dedicated JSON database for club-led sessions (starting with `club-cp` — 7 Competitive Programming classes) and wired `app.js` to lazily fetch, cache, and render it inside the `#classes-by-the-club-content` root accordion using a shared `renderTopicsOrFlat` helper.
* **New Technical Discussions Topic (`tech-disc-2`)**: Added `#2 — Kali Linux` (`tech-disc-2.1` and `tech-disc-2.2`) to `json/technical.json`.
* **Optional Metadata & Deep-Linking**: Made `semester` and `instructor` tags conditional in `renderDiscussionCard()`, and updated `?discussion=` / `?topic=` deep-link resolution to auto-expand whichever `.root-accordion-item` contains the target card or topic.
* **Repository Guidelines (`AGENTS.md`)**: Added `AGENTS.md` defining documentation maintenance, serial session archiving in `doc/prompt/`, code quality/styling standards, and commit summary conventions.

### 🔗 v1.7.0 — Centralized JSON Directory & Batchwise Admins Dropdown
* **Centralized JSON Directory (`json/`)**: Moved all `.json` content databases (`course.json`, `data.json`, `lecture.json`, `technical.json`, `resource.json`, `obe_data.json`) from the root directory into a new `json/` directory to clean up the codebase root.
* **Batchwise Admins Content Database (`json/admins.json`)**: Created `json/admins.json` to keep and maintain batchwise student support administrators categorized by department (CSE 62nd, 61st, 60th, 59th batches), roles, and contact channels.
* **Homepage Batchwise Admins Dropdown Section**: Added a new "Our Batchwise admins" section at the bottom of the homepage (`#home-view`).
* **Default View & Accordion Logic**: Rendered CSE sub-dropdown as default expanded (`isDefaultOpen: true`), added `(Other departments will be added soon)` notice text below, and programmed sub-dropdown toggle click handlers in `app.js` to enforce single-open accordion behavior (clicking another sub-dropdown automatically closes CSE and expands the selected department).

### 🔗 v1.6.0 - OBE Cracked Component & Interactive Outcome Sandbox
* **OBE Cracked Standalone Web Component (`obe_cracked.html`)**: Created a standalone single-page web component that bridges academic Outcome-Based Education (CO/PO) course outlines into concrete software development practices, lab evidence, and resume bullet suggestions.
* **CO-PO & K-Profile Database (`obe_data.json`)**: Externalized schema storing course outcome mappings across Computer Science courses (`CSE0613321 Compiler`, `CSE0611327 Computer Graphics`, `CSE0611323 Microprocessors`, `CSE0611324 Microprocessors Lab`, `CSE0612325 Cyber Security`, `CSE-211`, `CSE-311`, `CSE-411`), Bloom taxonomy levels (`Understand/C2`, `Analyze/C4`, `Evaluate/C5`, `Design/C6`), Knowledge Profiles (`K2` to `K8`), applied tasks, and resume bullet points.
* **Interactive Narrative Comparison Carousel**: Built a hero comparison widget contrasting academic jargon vs. real-world engineering value, featuring 7s auto-cycling, smooth 180ms CSS fade-slide transitions, hover/focus/touch pause controls, manual click/tap advancing, and dynamic status hints (`Auto 7s | Click/Tap to cycle` vs `Paused | Click/Tap to cycle`).
* **Action-to-Outcome Interactive Sandbox**: Developed an interactive developer checklist mapping completed software tasks (Git PRs, Docker setups, 8259 Interrupt Controller configurations, SQL Injection mitigations, sorting benchmarks) to satisfied Program Outcomes (POs).
* **Navigation Active Highlighting Fix**: Updated `routePage()` and `.nav-link.active` styling to preserve active state highlighting across both main SPA routes and standalone component pages (`obe_cracked.html`).

### 🔗 v1.5.0 — Grouped Technical Discussion Sequences
* **Sequence Dropdown Accordions**: Grouped technical discussions belonging to the same sequence (e.g. `#1`, `#1.1`, `#1.2`) into sequence dropdown accordions (`topicId`, `topicName`) under the root "Technical Discussions" section, matching Course Discussions.
* **Dynamic Count & Copy Link Sharing**: Added sequence discussion count badges and direct link-copying functionality (`#discussions?topic=topicId`) for sequence dropdown headers.
* **Deep-Link Auto Expansion**: Updated URL routing to auto-expand parent root section, sequence topic accordion, and target discussion card when deep-linking.

### 🔗 v1.4.0 — Expandable Item Dropdowns & Session Description Toggles
* **Item-Level Parent Dropdowns**: Wrapped individual lecture and technical discussion cards in `.discussion-accordion-item` expandable parent dropdowns.
* **Collapsed Item View**: Before expanding, item headers display `"lectureId"` / `"discussionId"`, `"title"`, `"semester"`, and `"instructor"`, while hiding `"description"`, `"videoUrl"`, and `"notesUrl"`.
* **Nested Session Description Dropdown**: Hidden `"description"` text behind a `.card-desc-toggle` dropdown toggle button ("Session Description") inside the expanded item body.
* **Deep-Link Auto Expansion**: Updated URL hash router (`#discussions?lecture=ID` or `#discussions?discussion=ID`) to automatically expand the root section, course dropdown, and target item dropdown before scrolling and highlighting.

### 🔗 v1.3.0 — Multiple Notes Support & Selection Popups
* **Multiple Note Attachments**: Extended `notesUrl` in `course.json` and `technical.json` to accept single URL strings, string arrays, or note object arrays (`{ title, url }`).
* **Notes Selector Modal**: Added `#notes-select-modal` overlay dialog to prompt users with a clean file selection popup when a lecture or discussion contains multiple note attachments.
* **Automatic Title Extraction**: Programmed `deriveNoteTitle()` in `app.js` to automatically extract human-readable titles from note attachment URLs and file parameters.

### 🔗 v1.2.0 — Content Segregation & Deep Linking
* **Content Segregation**: Separated core page data, lecture discussions, and academic resources into distinct databases (`data.json`, `lecture.json`, and `resource.json`) to minimize bundle sizes.
* **Collapsible Accordions**: Replaced the long discussions list with a collapsible accordion grouped by courses.
* **Clipboard Deep-Link Sharing**: Added link buttons next to Courses, Lectures, and Resources that generate absolute deep-linking URLs, copying them with transition success checkmarks.
* **Selection Popups**: Added a selector modal that displays all options when clicking a resource related to multiple peer lectures.
* **URL Parameter Actions**: Programmed routing redirects that expand accordions, scroll to targets, and apply highlight flashes when accessing a copied URL.

### 🚀 v1.1.0 — Architecture Refactoring & Markdown Viewer
* **SPA Code Simplification**: Merged page template rendering functions directly into `app.js`. Removed the separate SPA layout renderer script references from `index.html`.
* **Markdown Document Integration**: Added `render.html`, `render.js`, and `css/render.css` to enable local rendering of markdown documentation and reference files (e.g. `documentation.md` and `explain.md`).
* **Footer Optimization**: Made the footer persistent, reduced its vertical spacing (padding), and moved the technical document viewer links underneath the copyright text at the bottom.
* **Scroll Snapping & Viewport Centering**: Applied CSS vertical scroll snapping to the home page on desktop, defining `.hero-wrapper` and `.roadmap-container` to take up screen-height columns for slides-like traversal.
* **Color Palette Consistency**: Mapped the markdown document viewer variables to align with the pure black and white styling (no gradients) of the main portal.

### 🚀 v1.0.0 — Initial SPA Release
* **Responsive Layout Shell**: Established `index.html` structure with responsive mobile-first grids, top navigation bar, and right-sliding hamburger menu drawer.
* **State-Driven Rendering**: Linked all sections (Home, Discussions, Resources, About Us, Join Us) to feed dynamically from a centralized `data.json` file.
* **Timeline Block Modal**: Created an interactive block timeline for the study roadmap on the homepage, showing detailed floating modal overlays upon click.
* **Theme Switching**: Implemented a core theme switcher toggle with a default pure black dark mode and pure white light mode (no gradients).
