Analyzing .gitignore
Ran check doc/prompt and installed tools
Ran inspect repo root, doc/prompt, python, winget
Created .gitignore
Ran install yt-dlp and ffmpeg via winget

I've created `.gitignore` with `temp/` and am currently installing `yt-dlp` and `ffmpeg` via `winget`. Waiting for the installation to finish before downloading the video.

Checked task Install yt-dlp and ffmpeg via winget

`yt-dlp` (v2026.12.06) has finished installing, and `ffmpeg` (v9.1) has downloaded and is currently extracting. Waiting for extraction to complete.

Ran download YouTube video with yt-dlp

`yt-dlp` and `ffmpeg` are verified on PATH, and the video (`169.20 MiB`) is currently downloading into `temp/`. Waiting for the download and merge to finish.

Ran verify temp file and git status · Exited with code 1
Ran check git status and copy transcript
Ran copy transcript_full.jsonl safely
Created conversation.md

`yt-dlp` and `ffmpeg` are set up, `temp/` is gitignored, and the video has been downloaded.

### What Was Done
- **Installed tools via `winget`**:
  - `yt-dlp` (`2026.12.06`)
  - `ffmpeg` (`9.1-full_build-www.gyan.dev`) — required by `yt-dlp` to merge separate high-quality video and audio streams into `.mp4` and for audio extraction
- **Configured Git ignore**: Created [.gitignore](file:///d:/GitHub/[oU1TS]/course/.gitignore) containing `temp/`, and verified with `git status` that `temp/` is ignored.
- **Downloaded video**: Saved to [Linux Fundamentals----01 [1TmjjYULweA].mp4](file:///d:/GitHub/[oU1TS]/course/temp/Linux%20Fundamentals----01%20[1TmjjYULweA].mp4) (`230,587,960` bytes / ~219.9 MiB).
- **Archived session**: Saved `transcript_full.jsonl` and [conversation.md](file:///d:/GitHub/[oU1TS]/course/doc/prompt/15.%20Setup%20yt-dlp%20and%20Download%20Video/conversation.md) in `doc/prompt/15. Setup yt-dlp and Download Video/`.

---

### Quick `yt-dlp` Guide for Future Use

> **Note:** Open a **new** terminal window so the updated `PATH` from `winget` is loaded.

1. **Download best quality MP4 into a specific folder** (recommended default):
   ```powershell
   yt-dlp -P "temp" -f "bv*+ba/b" --merge-output-format mp4 "VIDEO_URL"
   ```
   - `-P "temp"`: output directory
   - `-f "bv*+ba/b"`: best video + best audio (falls back to best single file if needed)
   - `--merge-output-format mp4`: merges into `.mp4` using `ffmpeg`

2. **List available formats/resolutions before downloading**:
   ```powershell
   yt-dlp -F "VIDEO_URL"
   ```
   Then pick specific format IDs (e.g., `137+140`) or cap resolution (e.g., max 1080p):
   ```powershell
   yt-dlp -f "bv*[height<=1080]+ba/b[height<=1080]" --merge-output-format mp4 "VIDEO_URL"
   ```

3. **Download audio only (MP3)**:
   ```powershell
   yt-dlp -x --audio-format mp3 "VIDEO_URL"
   ```

4. **Download a full playlist with numbered filenames**:
   ```powershell
   yt-dlp -P "temp" -o "%(playlist_index)02d - %(title)s.%(ext)s" -f "bv*+ba/b" --merge-output-format mp4 "PLAYLIST_URL"
   ```

5. **Download subtitles** (auto-generated or manual English):
   ```powershell
   yt-dlp --write-subs --write-auto-subs --sub-lang en --skip-download "VIDEO_URL"
   ```

6. **Keep `yt-dlp` up to date** (YouTube changes frequently, so updating fixes most download errors):
   ```powershell
   yt-dlp -U
   ```
   Or via `winget`:
   ```powershell
   winget upgrade yt-dlp.yt-dlp
   ```

---

### Suggested Git Commit
```text
chore: add .gitignore for temp/ and archive session 15

- Add .gitignore ignoring temp/ directory for local media downloads
- Archive conversation and transcript in doc/prompt/15. Setup yt-dlp and Download Video/
```