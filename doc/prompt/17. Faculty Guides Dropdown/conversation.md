# 17. Faculty Guides Dropdown

## Turn 1

### 👤 User
@[d:\GitHub\[oU1TS]\course\app.js:L923-L1339] add another drop down titled "Faculty Guides" with a corresponding json file and add the first entry "Competitive Programming Guide by Akash Sir" with the link: https://youtu.be/90mBr_Pfcos

### 🧠 AI Thinking
<details><summary>Click to expand internal reasoning</summary>

1. Read `app.js` lines 923–1339, `json/technical.json`, and `json/club_classes.json` to follow the exact pattern used for root discussion dropdowns.
2. Found the highest existing major integer prefix in `doc/prompt/` is `16`, so assigned session folder `doc/prompt/17. Faculty Guides Dropdown/`.
3. Searched `app.js` for all `clubData`, `club_classes`, and `classes-by-the-club` references (using `-LiteralPath` in PowerShell because of `[oU1TS]` in the path). Confirmed deep-linking, copy-link, accordion toggling, and desktop modal automatically support `root-section-faculty-guides`.
4. Created `json/faculty_guides.json` using the flat `discussions` array schema supported by `renderTopicsOrFlat()`, with entry `faculty-guide-1` ("Competitive Programming Guide by Akash Sir", instructor `Akash Sir`, videoUrl `https://youtu.be/90mBr_Pfcos`).
5. Updated `app.js` in 9 places to add `facultyGuidesState`, fetch/cache `json/faculty_guides.json`, pass `facultyGuidesData` to `Render.discussions()`, and render Root Dropdown Menu 4 (`#root-section-faculty-guides`).
6. Synchronized `README.md`, `documentation.md` (adding v1.9.3 Changelog entry and file tree line), and `explain.md` (data-to-view mapping and root section list) per `AGENTS.md`.
7. Validated `json/faculty_guides.json` using PowerShell `ConvertFrom-Json`.
8. Archived `transcript_full.jsonl` and generated `conversation.md` in `doc/prompt/17. Faculty Guides Dropdown/`.

</details>

### 🤖 Assistant Response (Pre-Commit)
> Note: This pre-commit entry will be replaced verbatim from `transcript_full.jsonl` on the next sync.

Added the **Faculty Guides** root dropdown to the Discussions view, backed by a new JSON database, with the first entry for Akash Sir's Competitive Programming Guide.

### What Changed
- **[faculty_guides.json](file:///d:/GitHub/[oU1TS]/course/json/faculty_guides.json)** *(new)* — Created with the flat `discussions` schema and the first entry:
  - `discussionId`: `faculty-guide-1`
  - `title`: `Competitive Programming Guide by Akash Sir`
  - `instructor`: `Akash Sir`
  - `videoUrl`: `https://youtu.be/90mBr_Pfcos`
- **[app.js](file:///d:/GitHub/[oU1TS]/course/app.js)** — Added `facultyGuidesState`, wired `fetchAppData('json/faculty_guides.json')` into caching and the `#discussions` route loader, passed `facultyGuidesData` into `Render.discussions()`, rendered the HTML via `renderTopicsOrFlat()`, and added **Root Dropdown Menu 4: Faculty Guides** (`#root-section-faculty-guides`, `#faculty-guides-content`, copy-link `data-copy-id="faculty-guides"`). Deep-linking, copy-link, accordion toggling, and the desktop modal work automatically with the existing `root-section-*` handlers.
- **[README.md](file:///d:/GitHub/[oU1TS]/course/README.md)**, **[documentation.md](file:///d:/GitHub/[oU1TS]/course/documentation.md)**, **[explain.md](file:///d:/GitHub/[oU1TS]/course/explain.md)** — Added `json/faculty_guides.json`, logged `v1.9.3 — Faculty Guides Dropdown`, and updated the Discussions data-to-view mapping.
- **Session Archive** — Created `doc/prompt/17. Faculty Guides Dropdown/` with `transcript_full.jsonl` and `conversation.md`.

### Verification
- Validated `json/faculty_guides.json` parses cleanly with PowerShell `ConvertFrom-Json`.
- `node` is not available in PATH in this environment, so `node --check app.js` could not be run.

### Suggested Git Commit Message
```
feat(discussions): add Faculty Guides dropdown with initial entry

- Add json/faculty_guides.json with "Competitive Programming Guide by Akash Sir" (faculty-guide-1)
- Wire facultyGuidesState, caching, and fetch in app.js for #discussions
- Render Root Dropdown Menu 4 (#root-section-faculty-guides) using renderTopicsOrFlat()
- Update README.md, documentation.md (v1.9.3), and explain.md
- Archive session in doc/prompt/17. Faculty Guides Dropdown/
```
