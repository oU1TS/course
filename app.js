/**
 * UITS Course Mastery - SPA Client Application Controller & Template Renderers
 * Author: Antigravity AI & oU1TS Community
 * Language: ES6+ (Vanilla JS)
 */

document.addEventListener('DOMContentLoaded', () => {
  // Cache UI elements
  const contentApp = document.getElementById('content-app');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const mainNav = document.getElementById('main-nav');
  const mobileToggle = document.getElementById('mobile-toggle');
  const navLinks = document.querySelectorAll('#main-nav .nav-link');

  // Modal UI Elements
  const modalOverlay = document.getElementById('roadmap-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalTitle = document.getElementById('modal-title');
  const modalTag = document.getElementById('modal-tag');
  const modalDescription = document.getElementById('modal-description');

  // SPA Configuration
  const validRoutes = {
    '#home': 'home',
    '#discussions': 'discussions',
    '#watch-party': 'watchParty',
    '#resources': 'resources',
    '#about': 'about',
    '#join': 'join',
    '#auth': 'auth',
    '#profile': 'profile'
  };

  // State Variables
  let appState = null;       // Holds json/data.json content
  let lecturesState = null;  // Holds json/course.json / json/lecture.json content
  let technicalState = null; // Holds json/technical.json content
  let resourcesState = null; // Holds json/resource.json content
  let adminsState = null;    // Holds json/admins.json content
  let watchPartyState = null; // Holds json/watch_party.json content
  let clubClassesState = null; // Holds json/club_classes.json content
  let facultyGuidesState = null; // Holds json/faculty_guides.json content
  let isDataLoading = false;

  // Central Database & Auth State (shared oU1TS Supabase project)
  const COURSE_PROJECT_TAG = 'course';
  let supabaseClient = null;
  let currentSessionUser = null;
  let courseProgressMap = {}; // Key: `${item_type}:${item_id}` -> progress row
  let authInitialized = false;
  let authMode = 'login'; // 'login' | 'register' | 'forgot' | 'reset'
  let profileEditMode = false;
  let authFeedback = null; // { message, type }
  let profileFeedback = null; // { message, type }
  let resetCooldownSeconds = 0;
  let resetCooldownInterval = null;
  let watchPartyPreviewShuffled = false;

  /* ==========================================================================
     0b. Watch Party ~2h Scheduler & Per-User Shuffle Helpers
     ========================================================================== */
  function getOrCreateAnonShuffleSeed() {
    let seed = localStorage.getItem('wp_anon_shuffle_seed');
    if (!seed) {
      seed = 'anon-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('wp_anon_shuffle_seed', seed);
    }
    return seed;
  }

  function hashSeedString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRandom(seedInt) {
    let a = seedInt >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seededShuffleArray(arr, seedStr) {
    const copy = arr.slice();
    const rng = seededRandom(hashSeedString(seedStr));
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function formatSecClock(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const remS = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(remS).padStart(2, '0')}`;
    return `${m}:${String(remS).padStart(2, '0')}`;
  }

  function formatHumanDuration(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.round((s % 3600) / 60);
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${Math.max(1, m)}m`;
  }

  function isWatchItemChecked(progressId, parentVideoId = null) {
    if (courseProgressMap[`watch_party:${progressId}`]?.is_completed) return true;
    if (parentVideoId && courseProgressMap[`watch_party:${parentVideoId}`]?.is_completed) return true;
    return false;
  }

  function expandVideoToSegments(video, playlist, maxSessionSec = 7200) {
    const dur = parseInt(video.durationSeconds, 10) || 1800;
    const plName = playlist ? playlist.name : 'Watch Party';
    const roughTailTolerance = 900; // 15 min tolerance so ~2h03m videos stay whole instead of splitting off a 3m part

    if (dur > maxSessionSec + roughTailTolerance) {
      const fullChunks = Math.floor(dur / maxSessionSec);
      const remainder = dur % maxSessionSec;
      const totalParts = remainder > roughTailTolerance ? fullChunks + 1 : fullChunks;
      const parts = [];
      for (let i = 1; i <= totalParts; i++) {
        const startSec = (i - 1) * maxSessionSec;
        const endSec = i === totalParts ? dur : i * maxSessionSec;
        const partDur = endSec - startSec;
        const rangeLabel = `${formatSecClock(startSec)} – ${formatSecClock(endSec)}`;
        const partLabel = `Part ${i}/${totalParts} (${rangeLabel})`;
        const joiner = video.videoUrl.includes('?') ? '&' : '?';
        const timedUrl = `${video.videoUrl}${startSec > 0 ? `${joiner}t=${startSec}` : ''}${endSec < dur ? `${startSec > 0 ? '&' : joiner}end=${endSec}` : ''}`;
        parts.push({
          videoId: video.videoId,
          parentVideoId: video.videoId,
          progressId: `${video.videoId}__p${i}`,
          displayTitle: `${video.title} — Part ${i}/${totalParts}`,
          partLabel,
          durationSeconds: partDur,
          duration: formatSecClock(partDur),
          videoUrl: timedUrl,
          thumbnailUrl: video.thumbnailUrl,
          description: video.description || '',
          playlistName: plName
        });
      }
      return parts;
    }

    return [{
      videoId: video.videoId,
      parentVideoId: video.videoId,
      progressId: video.videoId,
      displayTitle: video.title,
      partLabel: '',
      durationSeconds: dur,
      duration: video.duration || formatSecClock(dur),
      videoUrl: video.videoUrl,
      thumbnailUrl: video.thumbnailUrl,
      description: video.description || '',
      playlistName: plName
    }];
  }

  function groupSegmentsIntoDaySessions(segments, maxSessionSec = 7200, coupleThresholdSec = 2400) {
    const sessions = [];
    let current = null;
    const shortIntroThreshold = 1800; // < 30m (e.g. 2m intro) couples directly with next video even if > 2h

    function flush() {
      if (current && current.segments.length > 0) {
        sessions.push(current);
      }
      current = null;
    }

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const dur = seg.durationSeconds || 0;

      if (dur > 0 && dur < coupleThresholdSec) {
        if (!current) {
          current = { segments: [seg], totalSeconds: dur };
        } else if (
          current.totalSeconds + dur <= maxSessionSec ||
          (current.totalSeconds < 5400 && current.totalSeconds + dur <= 7800)
        ) {
          current.segments.push(seg);
          current.totalSeconds += dur;
        } else {
          flush();
          current = { segments: [seg], totalSeconds: dur };
        }
      } else {
        // If current is only a tiny intro/short group (< 30m), couple this video onto the same day!
        if (current && current.totalSeconds < shortIntroThreshold) {
          current.segments.push(seg);
          current.totalSeconds += dur;
          flush();
          continue;
        }

        flush();
        if (dur <= 3900 && i + 1 < segments.length) {
          const nextSeg = segments[i + 1];
          if (nextSeg.durationSeconds > 0 && dur + nextSeg.durationSeconds <= 7800) {
            sessions.push({ segments: [seg, nextSeg], totalSeconds: dur + nextSeg.durationSeconds });
            i++;
            continue;
          }
        }
        sessions.push({ segments: [seg], totalSeconds: dur });
      }
    }
    flush();

    // If the final day session is tiny (< 15 min), merge it into the preceding day session
    if (sessions.length > 1 && sessions[sessions.length - 1].totalSeconds < 900) {
      const last = sessions.pop();
      const prev = sessions[sessions.length - 1];
      prev.segments.push(...last.segments);
      prev.totalSeconds += last.totalSeconds;
    }

    return sessions.map((s, idx) => ({ ...s, dayNumber: idx + 1 }));
  }

  function formatWeekRangeLabel(startDateObj) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const endDateObj = new Date(startDateObj.getTime() + 6 * 86400000);
    return `Week of ${months[startDateObj.getMonth()]} ${startDateObj.getDate()}, ${startDateObj.getFullYear()} – ${months[endDateObj.getMonth()]} ${endDateObj.getDate()}`;
  }

  function getSixMonthSemesterWindow(dateObj) {
    const y = dateObj.getFullYear();
    const isSecondHalf = dateObj.getMonth() >= 6; // H1: Jan 1 - Jun 30, H2: Jul 1 - Dec 31
    const semStart = new Date(y, isSecondHalf ? 6 : 0, 1, 0, 0, 0, 0);
    const semEnd = isSecondHalf
      ? new Date(y, 11, 31, 23, 59, 59, 999)
      : new Date(y, 5, 30, 23, 59, 59, 999);
    const nextSemStart = isSecondHalf
      ? new Date(y + 1, 0, 1, 0, 0, 0, 0)
      : new Date(y, 6, 1, 0, 0, 0, 0);
    return { semStart, semEnd, nextSemStart };
  }

  function buildWatchPartyWeeks(data, playlistMap, config) {
    const baseSchedule = (data && data.schedule) || [];
    const playlists = (data && data.playlists) || [];
    const maxSessionSec = config.maxSessionSeconds || 7200;
    const coupleThresholdSec = config.coupleThresholdSeconds || 2400;
    const daysPerWeek = config.daysPerWeek || 7;
    const now = new Date();
    const { semStart, semEnd, nextSemStart } = getSixMonthSemesterWindow(now);

    // Initial Dec 2026 launch uses config.startDate; from Jan 01, 2027 onward, resets to Week 1 every 6 months (Jan 1 & Jul 1)
    const isInitialLaunch = now < new Date(2027, 0, 1, 0, 0, 0, 0);
    const week1Start = isInitialLaunch
      ? new Date(`${config.startDate || '2026-12-02'}T00:00:00`)
      : semStart;
    const cycleBoundaryEnd = isInitialLaunch
      ? new Date(`${config.semesterEndDate || '2027-03-31'}T23:59:59`)
      : semEnd;

    const baseWeeksCount = baseSchedule.length || 5;
    const baseLastEnd = isInitialLaunch && baseSchedule.length > 0 && baseSchedule[baseSchedule.length - 1].endDate
      ? new Date(`${baseSchedule[baseSchedule.length - 1].endDate}T23:59:59`)
      : new Date(week1Start.getTime() + (baseWeeksCount * 7 - 1) * 86400000 + 86399000);

    const isPostBaseCycle = now > baseLastEnd || watchPartyPreviewShuffled;

    function computeNextTeaser(lastWeekNum, lastWeekStartObj) {
      const nextStart = new Date(lastWeekStartObj.getTime() + 7 * 86400000);
      if (nextStart > semEnd) {
        return {
          nextWeekLabel: 'Week 1 (6-Month Reset)',
          nextWeekDate: formatWeekRangeLabel(nextSemStart)
        };
      }
      return {
        nextWeekLabel: `Week ${lastWeekNum + 1}`,
        nextWeekDate: formatWeekRangeLabel(nextStart)
      };
    }

    if (!isPostBaseCycle) {
      let lastStartObj = week1Start;
      const weeks = baseSchedule
        .slice()
        .sort((a, b) => a.week - b.week)
        .map(entry => {
          const pl = playlistMap[entry.playlist];
          const videos = pl && Array.isArray(pl.videos) ? pl.videos : [];
          const segments = videos.flatMap(v => expandVideoToSegments(v, pl, maxSessionSec));
          const daySessions = groupSegmentsIntoDaySessions(segments, maxSessionSec, coupleThresholdSec)
            .slice(0, daysPerWeek)
            .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));

          const wStart = (isInitialLaunch && entry.startDate)
            ? new Date(`${entry.startDate}T00:00:00`)
            : new Date(week1Start.getTime() + (entry.week - 1) * 7 * 86400000);
          const wEnd = (isInitialLaunch && entry.endDate)
            ? new Date(`${entry.endDate}T23:59:59`)
            : new Date(wStart.getTime() + 6 * 86400000 + 86399000);
          lastStartObj = wStart;

          let status = 'upcoming';
          if (now > wEnd) status = 'past';
          else if (now >= wStart && now <= wEnd) status = 'live';

          return {
            week: entry.week,
            date: isInitialLaunch ? entry.date : formatWeekRangeLabel(wStart),
            title: entry.title || (pl ? pl.name : ''),
            status,
            isShuffled: false,
            daySessions
          };
        });

      const lastNum = weeks.length > 0 ? weeks[weeks.length - 1].week : 5;
      const teaser = computeNextTeaser(lastNum, lastStartObj);

      return {
        weeks,
        isPostBaseCycle: now > baseLastEnd,
        cycleStart: 1,
        cycleEnd: weeks.length,
        nextWeekLabel: teaser.nextWeekLabel,
        nextWeekDate: teaser.nextWeekDate
      };
    }

    // Post-Week-5 dynamic shuffled cycle (Week 6-10, Week 11-15, ... until end of 6-month semester)
    const elapsedWeek = now > baseLastEnd
      ? Math.floor((now.getTime() - week1Start.getTime()) / (7 * 86400000)) + 1
      : 6;
    const cycleStart = 6 + Math.floor(Math.max(0, elapsedWeek - 6) / 5) * 5;
    const cycleEnd = cycleStart + 4;

    const userSeed = (currentSessionUser && currentSessionUser.id) || getOrCreateAnonShuffleSeed();
    const uncheckedPool = [];
    playlists.forEach(pl => {
      (pl.videos || []).forEach(v => {
        if (!isWatchItemChecked(v.videoId)) {
          uncheckedPool.push({ video: v, playlist: pl });
        }
      });
    });

    const shuffled = seededShuffleArray(uncheckedPool, `${userSeed}:sem:${week1Start.getFullYear()}-${week1Start.getMonth()}:cycle:${cycleStart}`);
    const allSegments = shuffled.flatMap(item => expandVideoToSegments(item.video, item.playlist, maxSessionSec));
    const allDaySessions = groupSegmentsIntoDaySessions(allSegments, maxSessionSec, coupleThresholdSec);

    const weeks = [];
    let sessionCursor = 0;
    let lastStartObj = week1Start;
    for (let w = cycleStart; w <= cycleEnd; w++) {
      const wStart = new Date(week1Start.getTime() + (w - 1) * 7 * 86400000);
      if (wStart > cycleBoundaryEnd) break;
      lastStartObj = wStart;
      const wEnd = new Date(wStart.getTime() + 6 * 86400000 + 86399000);

      let status = 'upcoming';
      if (now > wEnd) status = 'past';
      else if (now >= wStart && now <= wEnd) status = 'live';

      const weekDays = allDaySessions
        .slice(sessionCursor, sessionCursor + daysPerWeek)
        .map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
      sessionCursor += daysPerWeek;

      weeks.push({
        week: w,
        date: formatWeekRangeLabel(wStart),
        title: `Shuffled Study Sprint — Week ${w}`,
        status,
        isShuffled: true,
        daySessions: weekDays
      });
    }

    const lastNum = weeks.length > 0 ? weeks[weeks.length - 1].week : cycleEnd;
    const teaser = computeNextTeaser(lastNum, lastStartObj);

    return {
      weeks,
      isPostBaseCycle: now > baseLastEnd,
      cycleStart,
      cycleEnd: lastNum,
      nextWeekLabel: teaser.nextWeekLabel,
      nextWeekDate: teaser.nextWeekDate
    };
  }

  /* ==========================================================================
     1. UI Template Rendering Functions (SPA Views)
     ========================================================================== */
  // Helper: Basic HTML escaping to prevent XSS injection
  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function renderProgressButtonsHtml(itemType, itemId, itemTitle, includeCompleted = true) {
    const key = `${itemType}:${itemId}`;
    const state = courseProgressMap[key] || {};
    const isBookmarked = Boolean(state.is_bookmarked);
    const isCompleted = Boolean(state.is_completed);

    const bookmarkBtn = `
      <button type="button" class="card-btn btn-progress-toggle${isBookmarked ? ' active' : ''}" data-progress-type="${escapeHTML(itemType)}" data-progress-id="${escapeHTML(itemId)}" data-progress-title="${escapeHTML(itemTitle)}" data-progress-field="is_bookmarked" title="${isBookmarked ? 'Remove bookmark' : 'Bookmark for later'}">
        <svg class="btn-icon" viewBox="0 0 24 24" fill="${isBookmarked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
        </svg>
        <span>${isBookmarked ? 'Saved' : 'Save'}</span>
      </button>
    `;

    if (!includeCompleted) return bookmarkBtn;

    const completeBtn = `
      <button type="button" class="card-btn btn-progress-toggle${isCompleted ? ' active' : ''}" data-progress-type="${escapeHTML(itemType)}" data-progress-id="${escapeHTML(itemId)}" data-progress-title="${escapeHTML(itemTitle)}" data-progress-field="is_completed" title="${isCompleted ? 'Mark as not completed' : 'Mark as completed'}">
        <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>${isCompleted ? 'Completed' : 'Mark Done'}</span>
      </button>
    `;

    return `${bookmarkBtn}${completeBtn}`;
  }

  function deriveNoteTitle(url, index) {
    if (!url) return `Note ${index + 1}`;
    try {
      if (url.includes('render.html?file=')) {
        const fileParam = url.split('render.html?file=')[1];
        const filename = fileParam.split('/').pop();
        return filename || `Note ${index + 1}`;
      }
      const pathname = new URL(url, window.location.href).pathname;
      const filename = pathname.split('/').pop();
      if (filename) {
        return decodeURIComponent(filename);
      }
    } catch (e) {
      // Fallback if URL parsing fails
    }
    return `Note ${index + 1}`;
  }

  function normalizeNotesUrl(notesUrl) {
    if (!notesUrl) return [];
    if (typeof notesUrl === 'string') {
      return [{ title: 'Lecture Notes', url: notesUrl }];
    }
    if (Array.isArray(notesUrl)) {
      return notesUrl.map((item, idx) => {
        if (typeof item === 'string') {
          return { title: deriveNoteTitle(item, idx), url: item };
        } else if (item && typeof item === 'object') {
          return {
            title: item.title || deriveNoteTitle(item.url, idx),
            url: item.url || ''
          };
        }
        return { title: `Note ${idx + 1}`, url: '' };
      }).filter(n => Boolean(n.url));
    }
    return [];
  }

  function renderNotesButtonHtml(notesUrl, itemTitle) {
    const notes = normalizeNotesUrl(notesUrl);
    if (notes.length === 0) return '';

    const iconSvg = `
      <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="16" y1="13" x2="8" y2="13"></line>
        <line x1="16" y1="17" x2="8" y2="17"></line>
        <polyline points="10 9 9 9 8 9"></polyline>
      </svg>
    `;

    if (notes.length === 1) {
      return `
        <a href="${escapeHTML(notes[0].url)}" class="card-btn btn-notes" target="_blank" rel="noopener noreferrer">
          ${iconSvg}
          <span>${escapeHTML(notes[0].title || 'Lecture Notes')}</span>
        </a>
      `;
    }

    const notesJson = JSON.stringify(notes);
    return `
      <button class="card-btn btn-notes btn-select-notes" data-notes="${escapeHTML(notesJson)}" data-title="${escapeHTML(itemTitle || 'Lecture Notes')}">
        ${iconSvg}
        <span>Lecture Notes (${notes.length})</span>
      </button>
    `;
  }

  const Render = {
    // Render Homepage
    home(data) {
      const mainData = (data && data.homeData) || data || {};
      const adminsData = (data && data.adminsData) || null;
      const motto = mainData.motto || '';
      const roadmap = mainData.roadmap || [];

      let roadmapHtml = '';
      roadmap.forEach((step, index) => {
        roadmapHtml += `
          <div class="roadmap-block" data-step-index="${index}" role="button" tabindex="0" aria-label="Roadmap Step ${step.step}: ${escapeHTML(step.title)}. Click to view details.">
            <div class="roadmap-step-num">0${step.step}</div>
            <div class="roadmap-step-body">
              <span class="roadmap-step-subtitle">${escapeHTML(step.subtitle)}</span>
              <h3 class="roadmap-step-title">${escapeHTML(step.title)}</h3>
              <p class="roadmap-step-summary">${escapeHTML(step.summary)}</p>
            </div>
            <div class="roadmap-step-arrow">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </div>
          </div>
        `;
      });

      // Build Batchwise Admins Dropdown Section HTML
      let adminsSectionHtml = '';
      if (adminsData && adminsData.departments && adminsData.departments.length > 0) {
        let deptAccordionHtml = '';
        adminsData.departments.forEach((dept, index) => {
          const isExpanded = dept.isDefaultOpen !== false && index === 0;
          let batchesHtml = '';
          (dept.batches || []).forEach(batch => {
            let adminsCardsHtml = '';
            (batch.admins || []).forEach(admin => {
              adminsCardsHtml += `
                <div class="admin-member-card">
                  <div class="admin-info">
                    <div class="admin-avatar-placeholder">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                      </svg>
                    </div>
                    <div class="admin-details">
                      <div class="admin-name">${escapeHTML(admin.name)}</div>
                      ${(admin.id || admin.role) ? `<div class="admin-role">${escapeHTML(admin.id || admin.role)}</div>` : ''}
                    </div>
                  </div>
                  ${admin.contact ? `
                    <a href="${escapeHTML(admin.contact)}" target="_blank" rel="noopener noreferrer" class="admin-contact-btn">
                      <span>${escapeHTML(admin.contactType || 'Contact')}</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="7" y1="17" x2="17" y2="7"></line>
                        <polyline points="7 7 17 7 17 17"></polyline>
                      </svg>
                    </a>
                  ` : ''}
                </div>
              `;
            });

            batchesHtml += `
              <div class="batch-card">
                <div class="batch-card-header">
                  <h4 class="batch-title">${escapeHTML(batch.batchName)}</h4>
                  <span class="batch-badge">${(batch.admins || []).length} Admin${(batch.admins || []).length !== 1 ? 's' : ''}</span>
                </div>
                <div class="batch-admins-list">
                  ${adminsCardsHtml}
                </div>
              </div>
            `;
          });

          deptAccordionHtml += `
            <div class="dept-accordion-item ${isExpanded ? 'expanded' : ''}" id="dept-${escapeHTML(dept.id)}">
              <div style="display: flex; align-items: center; justify-content: space-between; padding-right: 1rem; position: relative;">
                <button class="dept-accordion-header" aria-expanded="${isExpanded ? 'true' : 'false'}" aria-controls="content-dept-${escapeHTML(dept.id)}" style="flex: 1; padding-right: 2.2rem; position: relative;">
                  <div class="dept-header-info">
                    <span class="dept-name-tag">${escapeHTML(dept.name)}</span>
                    <span class="dept-full-name">${escapeHTML(dept.fullName || dept.name)}</span>
                  </div>
                  <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
                <button class="btn-copy-id" data-copy-type="dept" data-copy-id="${escapeHTML(dept.id)}" title="Copy ${escapeHTML(dept.name)} Admins Link" style="flex-shrink: 0; margin-left: 0.5rem;">
                  <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
              <div class="dept-accordion-content" id="content-dept-${escapeHTML(dept.id)}" style="${isExpanded ? 'max-height: none;' : 'max-height: 0;'}">
                <div class="dept-batches-grid">
                  ${batchesHtml}
                </div>
              </div>
            </div>
          `;
        });

        adminsSectionHtml = `
          <div class="section-divider"></div>

          <div class="admins-container" id="section-admins">
            <div class="section-header">
              <span class="section-tag">Batch Support</span>
              <div style="display: flex; align-items: center; justify-content: center; gap: 0.5rem; flex-wrap: wrap;">
                <h2 class="section-title" style="margin-bottom: 0;">${escapeHTML(adminsData.title || 'Our Batchwise admins')}</h2>
                <button class="btn-copy-id" data-copy-type="admins" data-copy-id="admins" title="Copy Batchwise Admins Section Link">
                  <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
              <p class="section-desc">Designated student admins helping out their respective batches with guidance, notes, and resources.</p>
            </div>
            <div class="admins-dropdown-wrapper">
              <div class="departments-accordion">
                ${deptAccordionHtml}
              </div>
              <div class="admins-note">
                <span class="note-badge">${escapeHTML(adminsData.note || '(Other departments will be added soon)')}</span>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <section class="page-section fade-in" id="home-view">
          <div class="hero-wrapper">
            <h1 class="hero-title">UITS <br><span class="accent-text">Course Mastery</span></h1>
            <p class="hero-motto">${escapeHTML(motto)}</p>
            <div class="hero-ctas">
              <a href="#discussions" class="btn btn-primary">
                <span>Explore Discussions</span>
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </a>
              <a href="#join" class="btn btn-secondary">
                <span>Join Community</span>
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="8.5" cy="7" r="4"></circle>
                  <line x1="20" y1="8" x2="20" y2="14"></line>
                  <line x1="23" y1="11" x2="17" y2="11"></svg>
              </a>
            </div>
          </div>

          <div class="section-divider"></div>

          <div class="roadmap-container">
            <div class="section-header">
              <span class="section-tag">Methodology</span>
              <h2 class="section-title">Our Study Roadmap</h2>
              <p class="section-desc">Click any block to learn how we systematically optimize our semester prep time.</p>
            </div>
            <div class="roadmap-grid">
              ${roadmapHtml}
            </div>
          </div>

          ${adminsSectionHtml}
        </section>
      `;
    },

    // Render Watch Party Page
    watchParty(data) {
      const playlists = (data && data.playlists) || [];
      const scheduleConfig = (data && data.scheduleConfig) || {
        startDate: '2026-12-02',
        baseWeeks: 5,
        semesterEndDate: '2027-03-31',
        daysPerWeek: 7,
        maxSessionSeconds: 7200,
        coupleThresholdSeconds: 2400
      };

      // Map playlists for quick lookup
      const playlistMap = {};
      playlists.forEach(p => { playlistMap[p.id] = p; });

      // Build playlist cards HTML
      let playlistCardsHtml = '';
      playlists.forEach(pl => {
        const creditHtml = pl.suggestedBy
          ? `<p class="suggested-credit">Suggested by: <strong>${escapeHTML(pl.suggestedBy)}</strong></p>`
          : '';
        const videoCount = Array.isArray(pl.videos) ? pl.videos.length : 0;
        playlistCardsHtml += `
          <a href="${escapeHTML(pl.url)}" class="wp-playlist-card" data-playlist-id="${escapeHTML(pl.id)}" target="_blank" rel="noopener noreferrer">
            <span class="wp-playlist-tag">${escapeHTML(pl.tag)} • ${videoCount} ${videoCount === 1 ? 'Video' : 'Videos'}</span>
            <h4 class="wp-playlist-name">${escapeHTML(pl.name)}</h4>
            <p class="wp-playlist-author">by ${escapeHTML(pl.author)}</p>
            ${creditHtml}
            <svg class="wp-playlist-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="7" y1="17" x2="17" y2="7"></line>
              <polyline points="7 7 17 7 17 17"></polyline>
            </svg>
          </a>
        `;
      });

      const built = buildWatchPartyWeeks(data, playlistMap, scheduleConfig);
      const weeksToRender = built.weeks;

      let scheduleItemsHtml = '';
      weeksToRender.forEach(weekObj => {
        const statusClass = weekObj.status === 'live' ? 'wp-status-live' : weekObj.status === 'past' ? 'wp-status-past' : 'wp-status-upcoming';
        const statusLabel = weekObj.status === 'live' ? '● Live Now' : weekObj.status === 'past' ? 'Completed' : 'Upcoming';

        let daysHtml = '';
        if (!weekObj.daySessions || weekObj.daySessions.length === 0) {
          daysHtml = '<p class="no-data">All videos in this cycle have been completed.</p>';
        } else {
          weekObj.daySessions.forEach(day => {
            const totalFmt = formatHumanDuration(day.totalSeconds);
            const videosHtml = day.segments.map(seg => {
              const checked = isWatchItemChecked(seg.progressId, seg.parentVideoId);
              const metaLabel = seg.partLabel
                ? `${seg.playlistName} • ${seg.partLabel}`
                : `${seg.playlistName} • ${seg.duration || formatHumanDuration(seg.durationSeconds)}`;
              return `
                <div class="wp-episode-row wp-schedule-video-card">
                  <label class="wp-watch-checkbox-label" title="Mark as watched">
                    <input type="checkbox" class="wp-watch-checkbox"
                      data-progress-type="watch_party"
                      data-progress-id="${escapeHTML(seg.progressId)}"
                      data-progress-title="${escapeHTML(seg.displayTitle)}"
                      ${checked ? 'checked' : ''} />
                    <span class="wp-watch-checkbox-box" aria-hidden="true"></span>
                  </label>
                  <a href="${escapeHTML(seg.videoUrl)}" class="wp-thumbnail-link"
                    data-video-title="${escapeHTML(seg.displayTitle)}"
                    data-video-desc="${escapeHTML(seg.description || '')}"
                    data-video-tag="${escapeHTML(metaLabel)}"
                    data-progress-type="watch_party"
                    data-progress-id="${escapeHTML(seg.progressId)}"
                    target="_blank" rel="noopener noreferrer"
                    aria-label="Watch ${escapeHTML(seg.displayTitle)}">
                    <div class="wp-thumbnail-wrapper">
                      <img class="wp-thumbnail-img" src="${escapeHTML(seg.thumbnailUrl)}" alt="${escapeHTML(seg.displayTitle)} thumbnail" loading="lazy">
                      <div class="wp-play-overlay">
                        <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32">
                          <circle cx="12" cy="12" r="12" fill="rgba(0,0,0,0.6)"/>
                          <polygon points="10 8 18 12 10 16 10 8" fill="white"/>
                        </svg>
                      </div>
                    </div>
                  </a>
                  <div class="wp-episode-info">
                    <div class="wp-episode-meta">
                      <span class="wp-playlist-ref">${escapeHTML(seg.playlistName)}</span>
                      ${seg.partLabel ? `<span class="wp-episode-num">${escapeHTML(seg.partLabel)}</span>` : ''}
                      <span class="wp-duration">${escapeHTML(seg.duration || formatHumanDuration(seg.durationSeconds))}</span>
                    </div>
                    <h4 class="wp-episode-title">
                      <a href="${escapeHTML(seg.videoUrl)}"
                        data-video-title="${escapeHTML(seg.displayTitle)}"
                        data-video-desc="${escapeHTML(seg.description || '')}"
                        data-video-tag="${escapeHTML(metaLabel)}"
                        data-progress-type="watch_party"
                        data-progress-id="${escapeHTML(seg.progressId)}"
                        target="_blank" rel="noopener noreferrer">${escapeHTML(seg.displayTitle)}</a>
                    </h4>
                    ${seg.description ? `<p class="wp-episode-desc">${escapeHTML(seg.description)}</p>` : ''}
                  </div>
                </div>
              `;
            }).join('');

            const isMulti = day.segments.length > 1;
            const firstSeg = day.segments[0];
            const stackLayersCount = Math.min(3, day.segments.length);
            const stackBackCardsHtml = isMulti
              ? Array.from({ length: stackLayersCount - 1 }, (_, idx) => `<div class="wp-mobile-stack-layer layer-${idx + 1}" aria-hidden="true"></div>`).join('')
              : '';

            const mobileStackHtml = isMulti && firstSeg ? `
              <div class="wp-day-mobile-stack" role="button" tabindex="0" aria-label="Expand Day ${day.dayNumber} (${day.segments.length} videos)">
                ${stackBackCardsHtml}
                <div class="wp-mobile-stack-front">
                  <img src="${escapeHTML(firstSeg.thumbnailUrl)}" alt="${escapeHTML(firstSeg.displayTitle)}" class="wp-mobile-stack-thumb" loading="lazy">
                  <div class="wp-mobile-stack-info">
                    <span class="wp-playlist-ref">${day.segments.length} Videos • ${escapeHTML(totalFmt)}</span>
                    <span class="wp-mobile-stack-title">${escapeHTML(firstSeg.displayTitle)}</span>
                    <span class="wp-mobile-stack-hint">+ ${day.segments.length - 1} more • Tap to expand</span>
                  </div>
                </div>
              </div>
            ` : '';

            daysHtml += `
              <div class="wp-day-session${isMulti ? ' is-multi' : ''}">
                <div class="wp-day-session-header${isMulti ? ' wp-day-toggle' : ''}" ${isMulti ? `role="button" tabindex="0" aria-expanded="false"` : ''}>
                  <div class="wp-day-header-left">
                    <span class="wp-day-badge">Day ${day.dayNumber}</span>
                    <span class="wp-day-duration">${escapeHTML(totalFmt)} total • ${day.segments.length} ${day.segments.length === 1 ? 'session' : 'videos'}</span>
                  </div>
                  ${isMulti ? `
                    <div class="wp-day-header-right">
                      <span class="wp-day-summary-label">${escapeHTML(firstSeg ? firstSeg.displayTitle : '')}</span>
                      <svg class="accordion-arrow wp-day-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </div>
                  ` : ''}
                </div>
                ${mobileStackHtml}
                <div class="wp-day-videos${isMulti ? ' wp-day-videos-collapse' : ''}">
                  ${videosHtml}
                </div>
              </div>
            `;
          });
        }

        scheduleItemsHtml += `
          <div class="wp-schedule-item" id="wp-week-${weekObj.week}">
            <div class="wp-week-label">
              <span class="wp-week-num">Week ${weekObj.week}</span>
              <span class="wp-week-date">${escapeHTML(weekObj.date)}</span>
              <span class="wp-status-badge ${statusClass}">${statusLabel}</span>
              ${weekObj.isShuffled ? '<span class="wp-status-badge">Shuffled Unchecked Pool</span>' : ''}
            </div>
            ${weekObj.title ? `<h4 class="wp-week-title">${escapeHTML(weekObj.title)}</h4>` : ''}
            <div class="wp-week-days">
              ${daysHtml}
            </div>
          </div>
        `;
      });

      const cycleControlHtml = !built.isPostBaseCycle
        ? `<button type="button" class="card-btn wp-cycle-toggle-btn" id="wp-toggle-cycle-btn">
             ${watchPartyPreviewShuffled ? 'Back to Weeks 1–5' : 'Preview Shuffled Weeks 6–10'}
           </button>`
        : `<span class="wp-schedule-note">Active Shuffled Cycle (Weeks ${built.cycleStart}–${built.cycleEnd})</span>`;

      return `
        <section class="page-section fade-in" id="watch-party-view">
          <div class="section-header">
            <span class="section-tag">Peer Viewing</span>
            <h2 class="section-title">Watch Party</h2>
            <p class="section-desc">Watch important educational playlists together on a weekly schedule — ~2-hour daily sessions, peer-driven.</p>
          </div>

          <!-- Active Playlists (Collapsible Dropdown) -->
          <div class="wp-playlists-section wp-playlists-dropdown">
            <button type="button" class="wp-playlists-toggle" id="wp-playlists-toggle" aria-expanded="false" aria-controls="wp-playlists-content">
              <span class="wp-playlists-toggle-left">
                <span class="wp-section-heading" style="margin-bottom: 0;">Active Playlists</span>
                <span class="profile-tag-badge">${playlists.length}</span>
              </span>
              <svg class="accordion-arrow wp-playlists-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </button>
            <div class="wp-playlists-content" id="wp-playlists-content">
              <div class="wp-playlists-grid">
                ${playlistCardsHtml}
              </div>
            </div>
          </div>

          <div class="section-divider"></div>

          <!-- Weekly Schedule (sorted Week 1 onwards) -->
          <div class="wp-schedule-section">
            <div class="wp-schedule-header-row">
              <h3 class="wp-section-heading" style="margin-bottom: 0;">Weekly Schedule
                <span class="wp-schedule-note">— sorted Week ${built.cycleStart} to Week ${built.cycleEnd} (~2 hr/day)</span>
              </h3>
              ${cycleControlHtml}
            </div>
            <div class="wp-schedule-timeline">
              ${scheduleItemsHtml}
              <div class="wp-schedule-item wp-schedule-next-teaser" aria-label="Next upcoming week">
                <div class="wp-week-label">
                  <span class="wp-week-num">${escapeHTML(built.nextWeekLabel)}</span>
                  <span class="wp-week-date">${escapeHTML(built.nextWeekDate)}</span>
                  <span class="wp-status-badge wp-status-upcoming">Coming Next</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      `;
    },

    // Render Discussions Page
    discussions(data) {
      const courseData = (data && data.courseData) || { courses: [] };
      const techData = (data && data.techData) || { discussions: [] };
      const clubData = (data && data.clubData) || { discussions: [] };
      const facultyGuidesData = (data && data.facultyGuidesData) || { discussions: [] };

      function collectTopicDiscussions(topics) {
        if (!Array.isArray(topics)) return [];
        return topics.flatMap(t => [
          ...(t.discussions || []),
          ...collectTopicDiscussions(t.subtopics)
        ]);
      }

      const courses = courseData.courses || [];
      const techDiscussions = techData.topics
        ? collectTopicDiscussions(techData.topics)
        : (techData.discussions || []);
      const clubClasses = clubData.topics
        ? collectTopicDiscussions(clubData.topics)
        : (clubData.discussions || []);
      const facultyGuides = facultyGuidesData.topics
        ? collectTopicDiscussions(facultyGuidesData.topics)
        : (facultyGuidesData.discussions || []);

      // Calculate total counts
      let totalCourseLectures = 0;
      courses.forEach(c => { totalCourseLectures += (c.lectures || []).length; });

      const totalTechDiscussions = techDiscussions.length;
      const totalClubClasses = clubClasses.length;
      const totalFacultyGuides = facultyGuides.length;

      // Helper function to build a single discussion item card HTML
      function renderDiscussionCard(item) {
        const notesBtnHtml = renderNotesButtonHtml(item.notesUrl, item.title);

        let descDropdownHtml = '';
        if (item.description) {
          descDropdownHtml = `
            <div class="card-desc-wrapper">
              <button class="card-desc-toggle" aria-expanded="false" aria-controls="desc-${escapeHTML(item.discussionId)}">
                <span>Session Description</span>
                <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
              <div class="card-desc-content" id="desc-${escapeHTML(item.discussionId)}" style="max-height: 0;">
                <p class="card-desc-text">${escapeHTML(item.description)}</p>
              </div>
            </div>
          `;
        }

        const semesterTagHtml = item.semester
          ? `<span class="semester-tag">${escapeHTML(item.semester)}</span>`
          : '';
        const instructorHtml = item.instructor
          ? `<p class="lecture-instructor">Guided by: <strong>${escapeHTML(item.instructor)}</strong></p>`
          : '';
        const backupVideoBtnHtml = item.backupVideoUrl
          ? `<a href="${escapeHTML(item.backupVideoUrl)}" class="card-btn btn-video" data-video-title="${escapeHTML(item.title)} (Backup)" data-video-desc="${escapeHTML(item.description || '')}" data-video-tag="${escapeHTML(item.semester || item.discussionId || 'Backup Video')}" data-progress-type="discussion" data-progress-id="${escapeHTML(item.discussionId)}" target="_blank" rel="noopener noreferrer">
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polygon points="23 7 16 12 23 17 23 7"></polygon>
                      <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                    </svg>
                    <span>Backup Video</span>
                  </a>`
          : '';

        return `
          <div class="discussion-accordion-item" id="discussion-${escapeHTML(item.discussionId)}">
            <div class="discussion-accordion-header-wrapper">
              <button class="discussion-accordion-header" aria-expanded="false" aria-controls="content-discussion-${escapeHTML(item.discussionId)}">
                <div class="discussion-header-meta">
                  ${semesterTagHtml}
                  <span class="id-tag">${escapeHTML(item.discussionId)}</span>
                </div>
                <h4 class="lecture-title">${escapeHTML(item.title)}</h4>
                ${instructorHtml}
                <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
              <button class="btn-copy-id" data-copy-type="discussion" data-copy-id="${escapeHTML(item.discussionId)}" title="Copy Discussion Link">
                <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                </svg>
              </button>
            </div>
            <div class="discussion-accordion-content" id="content-discussion-${escapeHTML(item.discussionId)}" style="max-height: 0;">
              <div class="discussion-card-body">
                ${descDropdownHtml}
                <div class="card-actions">
                  <a href="${escapeHTML(item.videoUrl)}" class="card-btn btn-video" data-video-title="${escapeHTML(item.title)}" data-video-desc="${escapeHTML(item.description || '')}" data-video-tag="${escapeHTML(item.semester || item.discussionId || 'Video Recording')}" data-progress-type="discussion" data-progress-id="${escapeHTML(item.discussionId)}" target="_blank" rel="noopener noreferrer">
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polygon points="23 7 16 12 23 17 23 7"></polygon>
                      <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                    </svg>
                    <span>Video Recording</span>
                  </a>
                  ${backupVideoBtnHtml}
                  ${notesBtnHtml}
                  ${renderProgressButtonsHtml('discussion', item.discussionId, item.title, true)}
                </div>
              </div>
            </div>
          </div>
        `;
      }

      // Helper function to build Topics Accordion (with optional nested subtopics) or flat grid HTML
      function renderTopicsList(topics) {
        let topicItemsHtml = '';
        topics.forEach(topic => {
          const discussions = topic.discussions || [];
          const subtopics = topic.subtopics || [];
          const topicTotalCount = discussions.length + collectTopicDiscussions(subtopics).length;

          let bodyHtml = '';
          if (Array.isArray(topic.links) && topic.links.length > 0) {
            const linksHtml = topic.links.map(link => {
              if (link.modalLinks || link.contacts || link.modalTitle || link.modalDescription) {
                const payload = escapeHTML(JSON.stringify({
                  tag: link.modalTag || 'Work in Progress',
                  title: link.modalTitle || link.label || 'Work in Progress',
                  description: link.modalDescription || '',
                  contacts: link.modalLinks || link.contacts || []
                }));
                return `
                  <button type="button" class="card-btn btn-topic-modal" data-modal-info="${payload}">
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="12" y1="16" x2="12" y2="12"></line>
                      <line x1="12" y1="8" x2="12.01" y2="8"></line>
                    </svg>
                    <span>${escapeHTML(link.label)}</span>
                  </button>
                `;
              }
              return `
                <a href="${escapeHTML(link.url)}" class="card-btn" target="_blank" rel="noopener noreferrer">
                  <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                  <span>${escapeHTML(link.label)}</span>
                </a>
              `;
            }).join('');
            bodyHtml += `<div class="topic-links-bar">${linksHtml}</div>`;
          }
          if (subtopics.length > 0) {
            bodyHtml += `
              <div class="subtopics-container">
                ${renderTopicsList(subtopics)}
              </div>
            `;
          }
          if (discussions.length > 0) {
            let discussionsHtml = '';
            discussions.forEach(item => {
              discussionsHtml += renderDiscussionCard(item);
            });
            bodyHtml += `
              <div class="lectures-grid">
                ${discussionsHtml}
              </div>
            `;
          }
          if (subtopics.length === 0 && discussions.length === 0) {
            bodyHtml = `
              <div class="lectures-grid">
                <p class="no-data">No discussions in this topic.</p>
              </div>
            `;
          }

          topicItemsHtml += `
            <div class="topic-accordion-item" id="topic-${escapeHTML(topic.topicId)}">
              <div style="display: flex; align-items: center; justify-content: space-between; padding-right: 1rem; position: relative;">
                <button class="topic-accordion-header" aria-expanded="false" aria-controls="discussions-${escapeHTML(topic.topicId)}" style="flex: 1; padding-right: 2.2rem; position: relative;">
                  <span class="topic-title-text">${escapeHTML(topic.topicName)}</span>
                  <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span class="lectures-count">${topicTotalCount}</span>
                </button>
                <button class="btn-copy-id" data-copy-type="topic" data-copy-id="${escapeHTML(topic.topicId)}" title="Copy Topic Link" style="flex-shrink: 0; margin-left: 0.5rem;">
                  <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
              <div class="topic-accordion-content" id="discussions-${escapeHTML(topic.topicId)}" style="max-height: 0;">
                ${bodyHtml}
              </div>
            </div>
          `;
        });

        return `
          <div class="topics-accordion">
            ${topicItemsHtml}
          </div>
        `;
      }

      function renderTopicsOrFlat(sectionData, flatItems, emptyMessage) {
        if (flatItems.length === 0) {
          return `<p class="no-data">${emptyMessage}</p>`;
        }
        if (sectionData.topics && sectionData.topics.length > 0) {
          return renderTopicsList(sectionData.topics);
        }

        let cardsHtml = '';
        flatItems.forEach(item => {
          cardsHtml += renderDiscussionCard(item);
        });
        return `
          <div class="lectures-grid">
            ${cardsHtml}
          </div>
        `;
      }

      const techDiscussionsHtml = renderTopicsOrFlat(
        techData,
        techDiscussions,
        'No technical discussions available yet.'
      );
      const clubClassesHtml = renderTopicsOrFlat(
        clubData,
        clubClasses,
        'No classes by the club available yet. Coming soon.'
      );
      const facultyGuidesHtml = renderTopicsOrFlat(
        facultyGuidesData,
        facultyGuides,
        'No faculty guides available yet.'
      );

      // Build Course Discussions Accordion HTML
      let courseAccordionHtml = '';
      if (courses.length === 0) {
        courseAccordionHtml = '<p class="no-data">No recorded peer classes or lectures available yet.</p>';
      } else {
        courses.forEach(course => {
          let lecturesHtml = '';
          const lectures = course.lectures || [];

          if (lectures.length === 0) {
            lecturesHtml = '<p class="no-data">No lectures available for this course.</p>';
          } else {
            lectures.forEach(item => {
              const notesBtnHtml = renderNotesButtonHtml(item.notesUrl, item.title);

              let descDropdownHtml = '';
              if (item.description) {
                descDropdownHtml = `
                  <div class="card-desc-wrapper">
                    <button class="card-desc-toggle" aria-expanded="false" aria-controls="desc-${escapeHTML(item.lectureId)}">
                      <span>Session Description</span>
                      <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </button>
                    <div class="card-desc-content" id="desc-${escapeHTML(item.lectureId)}" style="max-height: 0;">
                      <p class="card-desc-text">${escapeHTML(item.description)}</p>
                    </div>
                  </div>
                `;
              }

              lecturesHtml += `
                <div class="discussion-accordion-item" id="lecture-${escapeHTML(item.lectureId)}">
                  <div class="discussion-accordion-header-wrapper">
                    <button class="discussion-accordion-header" aria-expanded="false" aria-controls="content-lecture-${escapeHTML(item.lectureId)}">
                      <div class="discussion-header-meta">
                        <span class="semester-tag">${escapeHTML(item.semester)}</span>
                        <span class="id-tag">${escapeHTML(item.lectureId)}</span>
                      </div>
                      <h4 class="lecture-title">${escapeHTML(item.title)}</h4>
                      <p class="lecture-instructor">Guided by: <strong>${escapeHTML(item.instructor)}</strong></p>
                      <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </button>
                    <button class="btn-copy-id" data-copy-type="lecture" data-copy-id="${escapeHTML(item.lectureId)}" title="Copy Lecture Link">
                      <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                      </svg>
                    </button>
                  </div>
                  <div class="discussion-accordion-content" id="content-lecture-${escapeHTML(item.lectureId)}" style="max-height: 0;">
                    <div class="discussion-card-body">
                      ${descDropdownHtml}
                      <div class="card-actions">
                        <a href="${escapeHTML(item.videoUrl)}" class="card-btn btn-video" data-video-title="${escapeHTML(item.title)}" data-video-desc="${escapeHTML(item.description || '')}" data-video-tag="${escapeHTML(item.semester || item.lectureId || 'Video Recording')}" data-progress-type="lecture" data-progress-id="${escapeHTML(item.lectureId)}" target="_blank" rel="noopener noreferrer">
                          <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="23 7 16 12 23 17 23 7"></polygon>
                            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                          </svg>
                          <span>Video Recording</span>
                        </a>
                        ${notesBtnHtml}
                        ${renderProgressButtonsHtml('lecture', item.lectureId, item.title, true)}
                      </div>
                    </div>
                  </div>
                </div>
              `;
            });
          }

          courseAccordionHtml += `
            <div class="course-accordion-item" id="course-${escapeHTML(course.courseId)}">
              <div style="display: flex; align-items: center; justify-content: space-between; padding-right: 1rem; position: relative;">
                <button class="course-accordion-header" aria-expanded="false" aria-controls="lectures-${escapeHTML(course.courseId)}" style="flex: 1; padding-right: 2.2rem; position: relative;">
                  <span class="course-title-text">${escapeHTML(course.courseName)}</span>
                  <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span class="lectures-count">${lectures.length}</span>
                </button>
                <button class="btn-copy-id" data-copy-type="course" data-copy-id="${escapeHTML(course.courseId)}" title="Copy Course Link" style="flex-shrink: 0; margin-left: 0.5rem;">
                  <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
              <div class="course-accordion-content" id="lectures-${escapeHTML(course.courseId)}" style="max-height: 0;">
                <div class="lectures-grid">
                  ${lecturesHtml}
                </div>
              </div>
            </div>
          `;
        });
      }

      return `
        <section class="page-section fade-in" id="discussions-view">
          <div class="section-header">
            <span class="section-tag">Peer Learning</span>
            <h2 class="section-title">Peer & Technical Discussions</h2>
            <p class="section-desc">Access direct study session recordings, technical workshops, and co-created lecture notes compiled by seniors.</p>
          </div>

          <div class="root-discussions-container">
            <!-- Root Dropdown Menu 1: Course Discussions -->
            <div class="root-accordion-item" id="root-section-course">
              <div style="display: flex; align-items: center; justify-content: space-between; padding-right: 1rem; position: relative;">
                <button class="root-accordion-header" aria-expanded="false" aria-controls="course-discussions-content" style="flex: 1; padding-right: 2.5rem; position: relative;">
                  <span class="root-title-text">Course Discussions</span>
                  <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span class="root-count">${totalCourseLectures}</span>
                </button>
                <button class="btn-copy-id" data-copy-type="section" data-copy-id="course" title="Copy Course Discussions Link" style="flex-shrink: 0; margin-left: 0.5rem;">
                  <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
              <div class="root-accordion-content" id="course-discussions-content" style="max-height: 0;">
                <div class="courses-accordion">
                  ${courseAccordionHtml}
                </div>
              </div>
            </div>

            <!-- Root Dropdown Menu 2: Technical Discussions -->
            <div class="root-accordion-item" id="root-section-technical">
              <div style="display: flex; align-items: center; justify-content: space-between; padding-right: 1rem; position: relative;">
                <button class="root-accordion-header" aria-expanded="false" aria-controls="tech-discussions-content" style="flex: 1; padding-right: 2.5rem; position: relative;">
                  <span class="root-title-text">Technical Discussions</span>
                  <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span class="root-count">${totalTechDiscussions}</span>
                </button>
                <button class="btn-copy-id" data-copy-type="section" data-copy-id="technical" title="Copy Technical Discussions Link" style="flex-shrink: 0; margin-left: 0.5rem;">
                  <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
              <div class="root-accordion-content" id="tech-discussions-content" style="max-height: 0;">
                ${techDiscussionsHtml}
              </div>
            </div>

            <!-- Root Dropdown Menu 3: Classes by the Club -->
            <div class="root-accordion-item" id="root-section-classes-by-the-club">
              <div style="display: flex; align-items: center; justify-content: space-between; padding-right: 1rem; position: relative;">
                <button class="root-accordion-header" aria-expanded="false" aria-controls="classes-by-the-club-content" style="flex: 1; padding-right: 2.5rem; position: relative;">
                  <span class="root-title-text">Classes by the Club</span>
                  <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span class="root-count">${totalClubClasses}</span>
                </button>
                <button class="btn-copy-id" data-copy-type="section" data-copy-id="classes-by-the-club" title="Copy Classes by the Club Link" style="flex-shrink: 0; margin-left: 0.5rem;">
                  <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
              <div class="root-accordion-content" id="classes-by-the-club-content" style="max-height: 0;">
                ${clubClassesHtml}
              </div>
            </div>

            <!-- Root Dropdown Menu 4: Faculty Guides -->
            <div class="root-accordion-item" id="root-section-faculty-guides">
              <div style="display: flex; align-items: center; justify-content: space-between; padding-right: 1rem; position: relative;">
                <button class="root-accordion-header" aria-expanded="false" aria-controls="faculty-guides-content" style="flex: 1; padding-right: 2.5rem; position: relative;">
                  <span class="root-title-text">Faculty Guides</span>
                  <svg class="accordion-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  <span class="root-count">${totalFacultyGuides}</span>
                </button>
                <button class="btn-copy-id" data-copy-type="section" data-copy-id="faculty-guides" title="Copy Faculty Guides Link" style="flex-shrink: 0; margin-left: 0.5rem;">
                  <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                  </svg>
                </button>
              </div>
              <div class="root-accordion-content" id="faculty-guides-content" style="max-height: 0;">
                ${facultyGuidesHtml}
              </div>
            </div>
          </div>
        </section>
      `;
    },

    // Render Resources Page
    resources(data) {
      const resources = data.resources || [];
      let categoriesHtml = '';

      if (resources.length === 0) {
        categoriesHtml = '<p class="no-data">No resources curated at this moment.</p>';
      } else {
        resources.forEach(category => {
          let itemsHtml = '';
          category.items.forEach(item => {
            let redirectionLinkHtml = '';

            // Normalize relatedLectureId to an array
            const lectureIds = Array.isArray(item.relatedLectureId)
              ? item.relatedLectureId
              : (item.relatedLectureId ? [item.relatedLectureId] : []);

            if (lectureIds.length === 1) {
              redirectionLinkHtml = `
                <a href="#discussions?lecture=${escapeHTML(lectureIds[0])}" class="resource-link related-link">
                  <span>View Related Lecture</span>
                  <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                  </svg>
                </a>
              `;
            } else if (lectureIds.length > 1) {
              redirectionLinkHtml = `
                <button class="resource-link related-link btn-select-lecture" data-lecture-ids="${escapeHTML(lectureIds.join(','))}">
                  <span>View Related Lectures</span>
                  <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                  </svg>
                </button>
              `;
            } else if (item.relatedCourseId) {
              redirectionLinkHtml = `
                <a href="#discussions?course=${escapeHTML(item.relatedCourseId)}" class="resource-link related-link">
                  <span>View Course Lectures</span>
                  <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                  </svg>
                </a>
              `;
            }

            itemsHtml += `
              <div class="resource-card" id="resource-${escapeHTML(item.resourceId)}">
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem; width: 100%;">
                  <h4 class="resource-title" style="margin-bottom: 0; line-height: 1.2;">${escapeHTML(item.title)}</h4>
                  <button class="btn-copy-id" data-copy-type="resource" data-copy-id="${escapeHTML(item.resourceId)}" title="Copy Resource Link" style="margin-left: 0.5rem; flex-shrink: 0;">
                    <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                    </svg>
                  </button>
                </div>
                <p class="resource-desc">${escapeHTML(item.description)}</p>
                ${item.suggestedBy ? `<p class="suggested-credit">Suggested by: <strong>${escapeHTML(item.suggestedBy)}</strong></p>` : ''}
                <div style="display: flex; flex-direction: column; gap: 0.5rem; margin-top: auto;">
                  <a href="${escapeHTML(item.url)}" class="resource-link" target="_blank" rel="noopener noreferrer">
                    <span>Access Resource</span>
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="7" y1="17" x2="17" y2="7"></line>
                      <polyline points="7 7 17 7 17 17"></polyline>
                    </svg>
                  </a>
                  ${redirectionLinkHtml}
                  <div class="resource-progress-actions">
                    ${renderProgressButtonsHtml('resource', item.resourceId, item.title, false)}
                  </div>
                </div>
              </div>
            `;
          });

          categoriesHtml += `
            <div class="resource-category-section">
              <h3 class="category-heading">${escapeHTML(category.category)}</h3>
              <p class="category-desc">${escapeHTML(category.description)}</p>
              <div class="resources-grid">
                ${itemsHtml}
              </div>
            </div>
          `;
        });
      }

      return `
        <section class="page-section fade-in" id="resources-view">
          <div class="section-header">
            <span class="section-tag">Academic Assets</span>
            <h2 class="section-title">Curated Study Resources</h2>
            <p class="section-desc">Hand-picked repositories, toolkits, and academic guides collected for different UITS courses.</p>
          </div>
          <div class="resources-container">
            ${categoriesHtml}
          </div>
        </section>
      `;
    },

    // Render About Us Page
    about(data) {
      const about = data.about || {};
      const features = about.features || [];
      let pointsHtml = '';

      features.forEach(feat => {
        let linksHtml = '';
        if (feat.links && feat.links.length > 0) {
          feat.links.forEach(link => {
            linksHtml += `
              <a href="${escapeHTML(link.url)}" class="card-link" ${link.url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>
                <span>${escapeHTML(link.text)}</span>
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width: 10px; height: 10px; margin-left: 2px;">
                  <line x1="7" y1="17" x2="17" y2="7"></line>
                  <polyline points="7 7 17 7 17 17"></polyline>
                </svg>
              </a>
            `;
          });
        }

        pointsHtml += `
          <div class="about-point-card">
            <h4 class="point-title">${escapeHTML(feat.title)}</h4>
            <p class="point-desc">${escapeHTML(feat.description)}</p>
            ${linksHtml ? `<div class="card-links">${linksHtml}</div>` : ''}
          </div>
        `;
      });

      return `
        <section class="page-section fade-in" id="about-view">
          <div class="section-header">
            <span class="section-tag">Overview</span>
            <h2 class="section-title">${escapeHTML(about.title || 'About UITS Course Mastery')}</h2>
            <p class="section-desc">Understand the academic optimization vision driven by oU1TS.</p>
          </div>
          <div class="about-content">
            <div class="about-vision-block">
              <p class="about-main-desc">${escapeHTML(about.description || '')}</p>
              <a href="${escapeHTML(about.parentPortal)}" class="btn btn-secondary community-link" target="_blank" rel="noopener noreferrer">
                <span>Visit parent community portal (oU1TS)</span>
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <line x1="7" y1="17" x2="17" y2="7"></line>
                  <polyline points="7 7 17 7 17 17"></polyline>
                </svg>
              </a>
            </div>
            
            <div class="about-points-grid">
              ${pointsHtml}
            </div>
          </div>
        </section>
      `;
    },

    // Render Join Us Page
    join(data) {
      const join = data.join || {};
      const instructions = join.instructions || [];
      let instructionsHtml = '';

      instructions.forEach((inst, index) => {
        let linksHtml = '';
        if (inst.links && inst.links.length > 0) {
          inst.links.forEach(link => {
            linksHtml += `
              <a href="${escapeHTML(link.url)}" class="card-link" ${link.url.startsWith('#') ? '' : 'target="_blank" rel="noopener noreferrer"'}>
                <span>${escapeHTML(link.text)}</span>
                <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width: 10px; height: 10px; margin-left: 2px;">
                  <line x1="7" y1="17" x2="17" y2="7"></line>
                  <polyline points="7 7 17 7 17 17"></polyline>
                </svg>
              </a>
            `;
          });
        }

        instructionsHtml += `
          <div class="join-step-card">
            <div class="join-step-number">0${index + 1}</div>
            <div class="join-step-content">
              <h4 class="join-step-title">${escapeHTML(inst.title)}</h4>
              <p class="join-step-desc">${escapeHTML(inst.description)}</p>
              ${linksHtml ? `<div class="card-links">${linksHtml}</div>` : ''}
            </div>
          </div>
        `;
      });

      return `
        <section class="page-section fade-in" id="join-view">
          <div class="section-header">
            <span class="section-tag">Onboarding</span>
            <h2 class="section-title">Join the Collective</h2>
            <p class="section-desc">Follow these clear instructions to connect with peer channels and study groups.</p>
          </div>
          
          <div class="join-container">
            <div class="join-steps-timeline">
              ${instructionsHtml}
              
              <!-- Privacy Policy Box -->
              <div class="privacy-disclaimer">
                <svg class="privacy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <div class="privacy-text">
                  <strong>Student Data Protection Note:</strong> The copy of your Student ID card is used exclusively for one-time verification. It is stored securely and permanently deleted from all chats and devices immediately post-verification. We respect your privacy. For further queries, reach out via the <a href="${escapeHTML(join.facebook ? join.facebook.url : '')}" target="_blank" rel="noopener noreferrer">Facebook Group</a>.
                </div>
              </div>
            </div>
            
            <div class="join-channels-panel">
              <div class="channel-card fb-channel">
                <h3>Community Facebook Group</h3>
                <p>Post queries, request resources, and coordinate with peer maintainers.</p>
                <a href="${escapeHTML(join.facebook ? join.facebook.url : '')}" class="channel-link btn-fb" target="_blank" rel="noopener noreferrer">
                  <span>Join FB Group</span>
                  <svg class="btn-icon" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
              </div>

              <div class="channel-card wa-channel">
                <h3>WhatsApp Community Hub</h3>
                <p>Get real-time updates and join specific active course group channels.</p>
                <a href="${escapeHTML(join.whatsapp ? join.whatsapp.url : '')}" class="channel-link btn-wa" target="_blank" rel="noopener noreferrer">
                  <span>Join Whatsapp Group</span>
                  <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
                  </svg>
                </a>
              </div>

              <div class="channel-card discord-channel">
                <h3>Discord Server</h3>
                <p>Live discussions, direct interactions, and guidance/insight into other initiatives.</p>
                <a href="${escapeHTML(join.discord ? join.discord.url : 'https://discord.gg/weetUpfS5X')}" class="channel-link btn-discord" target="_blank" rel="noopener noreferrer">
                  <span>Join Discord Server</span>
                  <svg class="btn-icon" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.579.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.97.077.077 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.898.077.077 0 0 1-.008-.127c.126-.094.252-.192.375-.292a.077.077 0 0 1 .084-.006c3.84 1.754 7.988 1.754 11.68 0a.077.077 0 0 1 .085.006c.123.1.25.198.376.292a.077.077 0 0 1-.007.127 12.98 12.98 0 0 1-1.873.898.077.077 0 0 0-.04.106c.456.696.953 1.352 1.488 1.97a.077.077 0 0 0 .085.027 19.9 19.9 0 0 0 5.992-3.03.077.077 0 0 0 .032-.057c.484-5.11-1.04-9.52-3.764-13.66a.072.072 0 0 0-.032-.027ZM8.02 15.332c-1.18 0-2.158-1.085-2.158-2.419 0-1.333.955-2.419 2.158-2.419 1.21 0 2.176 1.095 2.158 2.419 0 1.334-.948 2.419-2.158 2.419Zm7.974 0c-1.18 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.158 2.419 0 1.334-.948 2.419-2.158 2.419Z"/>
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </section>
      `;
    },

    // Render Central oU1TS Auth Page (#auth)
    auth(data) {
      const mode = (data && data.mode) || 'login';
      const configured = Boolean(data && data.authConfigured);
      const alertHtml = authFeedback
        ? `<div class="auth-alert ${escapeHTML(authFeedback.type)}" id="auth-alert">${escapeHTML(authFeedback.message)}</div>`
        : '<div class="auth-alert" id="auth-alert" style="display: none;"></div>';
      const configNoticeHtml = !configured
        ? `<div class="auth-alert warning" style="margin-bottom: 1.25rem;">Central database credentials (<code>env-config.js</code>) are not configured in this environment. Set <code>SUPABASE_URL</code> and <code>SUPABASE_ANON_KEY</code> to enable live sign-in.</div>`
        : '';

      const showTabs = mode === 'login' || mode === 'register';

      return `
        <section class="page-section fade-in" id="auth-view">
          <div class="section-header">
            <span class="section-tag">oU1TS Central Identity</span>
            <h2 class="section-title">One account for all of oU1TS</h2>
            <p class="section-desc">oU1TS uses central database for all of its initiatives</p>
          </div>

          <div class="auth-card">
            ${configNoticeHtml}
            ${showTabs ? `
              <div class="auth-tabs">
                <button type="button" class="auth-tab${mode === 'login' ? ' active' : ''}" id="tab-login-btn">Login</button>
                <button type="button" class="auth-tab${mode === 'register' ? ' active' : ''}" id="tab-register-btn">Register</button>
              </div>
            ` : ''}

            ${alertHtml}

            ${mode === 'login' ? `
              <form id="login-form" class="auth-form">
                <div class="form-group">
                  <label for="login-email">Email Address</label>
                  <input type="email" id="login-email" class="auth-input" placeholder="you@uits.edu.bd" required autocomplete="email">
                </div>
                <div class="form-group">
                  <div class="form-label-row">
                    <label for="login-password">Password</label>
                    <button type="button" class="forgot-password-link" id="forgot-password-btn">Forgot Password?</button>
                  </div>
                  <input type="password" id="login-password" class="auth-input" placeholder="••••••••" required autocomplete="current-password">
                </div>
                <button type="submit" class="btn btn-primary auth-submit-btn" id="login-submit-btn">Sign In</button>
              </form>
            ` : ''}

            ${mode === 'register' ? `
              <form id="register-form" class="auth-form">
                <div class="auth-form-grid">
                  <div class="form-group">
                    <label for="register-name">Full Name</label>
                    <input type="text" id="register-name" class="auth-input" placeholder="Your Full Name" required autocomplete="name">
                  </div>
                  <div class="form-group">
                    <label for="register-email">Email Address</label>
                    <input type="email" id="register-email" class="auth-input" placeholder="student@uits.edu.bd" required autocomplete="email">
                  </div>
                  <div class="form-group">
                    <label for="register-password">Password</label>
                    <input type="password" id="register-password" class="auth-input" placeholder="At least 6 characters" required minlength="6" autocomplete="new-password">
                  </div>
                  <div class="form-group">
                    <label for="register-student-id">Student ID</label>
                    <input type="text" id="register-student-id" class="auth-input" placeholder="e.g. 0432410005" required pattern="^[0-9]+$" title="Student ID must contain only digits">
                  </div>
                  <div class="form-group auth-form-full">
                    <label for="register-dept">Department</label>
                    <select id="register-dept" class="auth-input" required>
                      <option value="" disabled selected>Select Department</option>
                      <option value="CSE">Computer Science & Engineering (CSE)</option>
                      <option value="IT">Information Technology (IT)</option>
                      <option value="EEE">Electrical & Electronic Engineering (EEE)</option>
                      <option value="Civil">Civil Engineering</option>
                      <option value="Pharmacy">Pharmacy</option>
                      <option value="BBA">Business Administration (BBA)</option>
                      <option value="English">English</option>
                      <option value="Law">Law</option>
                    </select>
                  </div>
                </div>
                <button type="submit" class="btn btn-primary auth-submit-btn" id="register-submit-btn">Create Account</button>
              </form>
            ` : ''}

            ${mode === 'forgot' ? `
              <form id="forgot-password-form" class="auth-form">
                <div class="auth-subview-header">
                  <h3>Reset Password</h3>
                  <p>Enter your registered email address and we will send you a password recovery link.</p>
                </div>
                <div class="form-group">
                  <label for="forgot-email">Email Address</label>
                  <input type="email" id="forgot-email" class="auth-input" placeholder="you@uits.edu.bd" required autocomplete="email">
                </div>
                <button type="submit" class="btn btn-primary auth-submit-btn" id="send-reset-link-btn" ${resetCooldownSeconds > 0 ? 'disabled' : ''}>
                  ${resetCooldownSeconds > 0 ? `Resend in ${resetCooldownSeconds}s` : 'Send Reset Link'}
                </button>
                <div class="auth-back-wrap">
                  <button type="button" class="forgot-password-link" id="back-to-login-btn">Back to Sign In</button>
                </div>
              </form>
            ` : ''}

            ${mode === 'reset' ? `
              <form id="reset-password-form" class="auth-form">
                <div class="auth-subview-header">
                  <h3>Create New Password</h3>
                  <p>Please enter your new password below.</p>
                </div>
                <div class="form-group">
                  <label for="new-password">New Password</label>
                  <input type="password" id="new-password" class="auth-input" placeholder="At least 6 characters" required minlength="6" autocomplete="new-password">
                </div>
                <div class="form-group">
                  <label for="confirm-new-password">Confirm New Password</label>
                  <input type="password" id="confirm-new-password" class="auth-input" placeholder="Repeat new password" required minlength="6" autocomplete="new-password">
                </div>
                <button type="submit" class="btn btn-primary auth-submit-btn" id="save-new-password-btn">Update Password</button>
              </form>
            ` : ''}

            ${showTabs ? `
              <div class="auth-divider"><span>or continue with</span></div>
              <button type="button" class="btn btn-secondary auth-oauth-btn" id="google-login-btn">
                <svg class="btn-icon" viewBox="0 0 24 24" fill="currentColor" style="width: 16px; height: 16px;">
                  <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"></path>
                </svg>
                <span>Sign In with Google</span>
              </button>
            ` : ''}
          </div>
        </section>
      `;
    },

    // Render Central oU1TS Profile & Course Progress Page (#profile)
    profile(data) {
      const user = data && data.user;
      if (!user) {
        return `
          <section class="page-section fade-in" id="profile-view">
            <div class="section-header">
              <span class="section-tag">oU1TS Central Identity</span>
              <h2 class="section-title">One account for all of oU1TS</h2>
              <p class="section-desc">Loading your central student profile...</p>
            </div>
          </section>
        `;
      }

      const isComplete = isProfileComplete(user);
      const editMode = Boolean(data && data.editMode);
      const tags = Array.isArray(user.project_tags) && user.project_tags.length > 0 ? user.project_tags : ['root'];
      const nameParts = (user.full_name || user.email || 'U').trim().split(/\s+/);
      const initials = nameParts.map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'U';
      const alertHtml = profileFeedback
        ? `<div class="auth-alert ${escapeHTML(profileFeedback.type)}" id="profile-alert">${escapeHTML(profileFeedback.message)}</div>`
        : '<div class="auth-alert" id="profile-alert" style="display: none;"></div>';

      const progressItems = Object.values(courseProgressMap || {});
      const bookmarkedItems = progressItems.filter(p => p.is_bookmarked);
      const completedItems = progressItems.filter(p => p.is_completed);

      function getProgressDeepLink(row) {
        if (row.item_type === 'lecture') return `#discussions?lecture=${encodeURIComponent(row.item_id)}`;
        if (row.item_type === 'discussion') return `#discussions?discussion=${encodeURIComponent(row.item_id)}`;
        if (row.item_type === 'resource') return `#resources?resource=${encodeURIComponent(row.item_id)}`;
        if (row.item_type === 'watch_party') return '#watch-party';
        return '#discussions';
      }

      const trackedRows = progressItems
        .filter(p => p.is_bookmarked || p.is_completed || (p.watched_seconds && p.watched_seconds > 0))
        .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));

      const trackedHtml = trackedRows.length === 0
        ? '<p class="no-data" style="padding: 1.5rem 0;">No saved or completed items yet. Watch a video or use the checkboxes / Save buttons on lectures, discussions, watch party episodes, or resources.</p>'
        : trackedRows.map(row => {
          const pct = (row.duration_seconds && row.duration_seconds > 0)
            ? Math.min(100, Math.round((Number(row.watched_seconds || 0) / row.duration_seconds) * 100))
            : 0;
          const progressBadgeHtml = (!row.is_completed && pct > 0)
            ? `<span class="progress-pill">${pct}% Watched</span>`
            : '';
          return `
              <div class="profile-progress-item">
                <div class="profile-progress-meta">
                  <span class="semester-tag">${escapeHTML(row.item_type.replace('_', ' '))}</span>
                  ${row.is_bookmarked ? '<span class="progress-pill">Saved</span>' : ''}
                  ${row.is_completed ? '<span class="progress-pill completed">Completed</span>' : ''}
                  ${progressBadgeHtml}
                </div>
                <a href="${getProgressDeepLink(row)}" class="profile-progress-title">${escapeHTML(row.item_title || row.item_id)}</a>
              </div>
            `;
        }).join('');

      const socialConfigs = [
        { label: 'Facebook', val: user.social_facebook, type: 'url' },
        { label: 'Instagram', val: user.social_instagram, type: 'url' },
        { label: 'Telegram', val: user.social_telegram, type: 'telegram' },
        { label: 'Discord', val: user.social_discord, type: 'handle' }
      ];

      const socialLinksHtml = socialConfigs.map(sc => {
        const val = (sc.val || '').trim();
        if (!val) {
          return `<span class="profile-social-pill disabled">${escapeHTML(sc.label)} (Not set)</span>`;
        }
        if (sc.type === 'handle') {
          return `<span class="profile-social-pill" title="Discord Handle">${escapeHTML(sc.label)}: ${escapeHTML(val)}</span>`;
        }
        let href = val;
        if (!/^https?:\/\//i.test(href)) {
          href = sc.type === 'telegram'
            ? `https://t.me/${href.replace(/^@/, '')}`
            : `https://${href}`;
        }
        return `<a href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer" class="profile-social-pill active">${escapeHTML(sc.label)}</a>`;
      }).join('');

      const deptOptions = [
        ['CSE', 'Computer Science & Engineering (CSE)'],
        ['IT', 'Information Technology (IT)'],
        ['EEE', 'Electrical & Electronic Engineering (EEE)'],
        ['Civil', 'Civil Engineering'],
        ['Pharmacy', 'Pharmacy'],
        ['BBA', 'Business Administration (BBA)'],
        ['English', 'English'],
        ['Law', 'Law']
      ].map(([val, label]) => `<option value="${val}"${user.department === val ? ' selected' : ''}>${label}</option>`).join('');

      const bloodOptions = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
        .map(bg => `<option value="${bg}"${user.blood_group === bg ? ' selected' : ''}>${bg}</option>`).join('');

      return `
        <section class="page-section fade-in" id="profile-view">
          <div class="section-header">
            <span class="section-tag">oU1TS Central Identity</span>
            <h2 class="section-title">One account for all of oU1TS</h2>
            <p class="section-desc">oU1TS uses central database for all of its initiatives</p>
          </div>

          <div class="profile-card">
            ${!isComplete ? `
              <div class="auth-alert warning" style="margin-bottom: 1.5rem;">
                Your central oU1TS profile is incomplete. Please edit your profile to add your numeric Student ID, Department, Batch, Blood Group, and at least one social link.
              </div>
            ` : ''}

            ${alertHtml}

            ${!editMode ? `
              <div class="profile-header-block">
                <div class="profile-avatar-circle">${escapeHTML(initials)}</div>
                <div class="profile-identity">
                  <h3 class="profile-display-name">${escapeHTML(user.full_name || 'Student')}</h3>
                  <p class="profile-tagline">${escapeHTML(user.department || 'Department N/A')} • Batch ${escapeHTML(user.batch || 'N/A')}</p>
                  <div class="profile-badges-row">
                    ${tags.map(t => `<span class="profile-tag-badge">${escapeHTML(t)}</span>`).join('')}
                  </div>
                </div>
              </div>

              <div class="profile-details-grid">
                <div class="profile-detail-box">
                  <span class="profile-detail-label">Email</span>
                  <span class="profile-detail-value">${escapeHTML(user.email || '—')}</span>
                </div>
                <div class="profile-detail-box">
                  <span class="profile-detail-label">Student ID</span>
                  <span class="profile-detail-value">${escapeHTML(user.student_id || '—')}</span>
                </div>
                <div class="profile-detail-box">
                  <span class="profile-detail-label">Department</span>
                  <span class="profile-detail-value">${escapeHTML(user.department || '—')}</span>
                </div>
                <div class="profile-detail-box">
                  <span class="profile-detail-label">Batch</span>
                  <span class="profile-detail-value">${escapeHTML(user.batch || '—')}</span>
                </div>
                <div class="profile-detail-box">
                  <span class="profile-detail-label">Blood Group</span>
                  <span class="profile-detail-value">${escapeHTML(user.blood_group || '—')}</span>
                </div>
              </div>

              <div class="profile-subsection">
                <h4 class="profile-subsection-title">Social Links</h4>
                <div class="profile-social-grid">${socialLinksHtml}</div>
              </div>

              <div class="profile-actions-row">
                <button type="button" class="btn btn-secondary" id="edit-profile-btn">Edit Profile</button>
                <a href="https://ou1ts.github.io/#profile" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Central oU1TS Portal</a>
                <button type="button" class="btn btn-primary" id="logout-btn">Log Out</button>
              </div>

              <div class="section-divider" style="margin: 2rem 0;"></div>

              <div class="profile-subsection">
                <div class="profile-progress-header">
                  <h4 class="profile-subsection-title" style="margin-bottom: 0;">Course Mastery Activity</h4>
                  <div class="profile-progress-stats">
                    <span class="profile-tag-badge">${bookmarkedItems.length} Saved</span>
                    <span class="profile-tag-badge">${completedItems.length} Completed</span>
                  </div>
                </div>
                <div class="profile-progress-list">
                  ${trackedHtml}
                </div>
              </div>
            ` : `
              <form id="profile-edit-form" class="auth-form">
                <div class="auth-subview-header">
                  <h3>Edit Central Profile</h3>
                  <p>Updates sync across all connected oU1TS initiatives in the central database.</p>
                </div>
                <div class="auth-form-grid">
                  <div class="form-group">
                    <label for="edit-name">Full Name</label>
                    <input type="text" id="edit-name" class="auth-input" value="${escapeHTML(user.full_name || '')}" required autocomplete="name">
                  </div>
                  <div class="form-group">
                    <label for="edit-student-id">Student ID</label>
                    <input type="text" id="edit-student-id" class="auth-input" value="${escapeHTML(user.student_id === 'OAUTH_USER' ? '' : (user.student_id || ''))}" placeholder="Numeric Student ID" required pattern="^[0-9]+$" title="Student ID must contain only digits">
                  </div>
                  <div class="form-group">
                    <label for="edit-dept">Department</label>
                    <select id="edit-dept" class="auth-input" required>
                      <option value="" disabled ${!user.department ? 'selected' : ''}>Select Department</option>
                      ${deptOptions}
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="edit-batch">Batch</label>
                    <input type="text" id="edit-batch" class="auth-input" value="${escapeHTML(user.batch || '')}" placeholder="e.g. 61" required>
                  </div>
                  <div class="form-group auth-form-full">
                    <label for="edit-blood">Blood Group</label>
                    <select id="edit-blood" class="auth-input" required>
                      <option value="" disabled ${!user.blood_group ? 'selected' : ''}>Select Blood Group</option>
                      ${bloodOptions}
                    </select>
                  </div>
                </div>

                <div class="profile-subsection">
                  <h4 class="profile-subsection-title">Social Links / Handles <span class="profile-hint">(At least 1 required)</span></h4>
                  <div class="auth-form-grid">
                    <div class="form-group">
                      <label for="edit-facebook">Facebook Profile URL</label>
                      <input type="url" id="edit-facebook" class="auth-input" value="${escapeHTML(user.social_facebook || '')}" placeholder="https://facebook.com/username">
                    </div>
                    <div class="form-group">
                      <label for="edit-instagram">Instagram Profile URL</label>
                      <input type="url" id="edit-instagram" class="auth-input" value="${escapeHTML(user.social_instagram || '')}" placeholder="https://instagram.com/username">
                    </div>
                    <div class="form-group">
                      <label for="edit-telegram">Telegram Username / Link</label>
                      <input type="text" id="edit-telegram" class="auth-input" value="${escapeHTML(user.social_telegram || '')}" placeholder="e.g. t.me/username or username">
                    </div>
                    <div class="form-group">
                      <label for="edit-discord">Discord Handle</label>
                      <input type="text" id="edit-discord" class="auth-input" value="${escapeHTML(user.social_discord || '')}" placeholder="e.g. username">
                    </div>
                  </div>
                </div>

                <div class="profile-actions-row">
                  <button type="submit" class="btn btn-primary" id="save-profile-btn">Save Changes</button>
                  <button type="button" class="btn btn-secondary" id="cancel-edit-profile-btn">Cancel</button>
                </div>
              </form>
            `}
          </div>
        </section>
      `;
    }
  };

  /* ==========================================================================
     2. Theme Engine (Light / Dark Mode, Default: Dark)
     ========================================================================== */
  function initializeTheme() {
    const storedTheme = localStorage.getItem('theme');
    const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;

    if (storedTheme === 'light' || (!storedTheme && prefersLight)) {
      document.body.classList.add('light-theme');
      updateThemeToggleAccessibility(true);
    } else {
      document.body.classList.remove('light-theme');
      updateThemeToggleAccessibility(false);
    }
  }

  function toggleTheme() {
    const isLightThemeActive = document.body.classList.toggle('light-theme');
    localStorage.setItem('theme', isLightThemeActive ? 'light' : 'dark');
    updateThemeToggleAccessibility(isLightThemeActive);
  }

  function updateThemeToggleAccessibility(isLight) {
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-label', isLight ? 'Switch to Dark Theme' : 'Switch to Light Theme');
    }
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', toggleTheme);
  }

  /* ==========================================================================
     3. Asynchronous Data Fetching & Routing
     ========================================================================== */
  async function fetchAppData(fileName) {
    const cleanName = fileName.replace(/^json\//, '');
    if (cleanName === 'data.json' && appState) return appState;
    if ((cleanName === 'lecture.json' || cleanName === 'course.json') && lecturesState) return lecturesState;
    if (cleanName === 'technical.json' && technicalState) return technicalState;
    if (cleanName === 'resource.json' && resourcesState) return resourcesState;
    if (cleanName === 'admins.json' && adminsState) return adminsState;
    if (cleanName === 'watch_party.json' && watchPartyState) return watchPartyState;
    if (cleanName === 'club_classes.json' && clubClassesState) return clubClassesState;
    if (cleanName === 'faculty_guides.json' && facultyGuidesState) return facultyGuidesState;
    if (isDataLoading) return null;

    isDataLoading = true;
    renderSkeletons();

    try {
      const fetchPath = fileName.startsWith('json/') ? fileName : `json/${fileName}`;
      const response = await fetch(fetchPath, { cache: 'no-cache' });
      if (!response.ok) {
        throw new Error(`Failed to load ${fetchPath} (HTTP ${response.status})`);
      }
      const data = await response.json();
      if (cleanName === 'data.json') appState = data;
      else if (cleanName === 'lecture.json' || cleanName === 'course.json') lecturesState = data;
      else if (cleanName === 'technical.json') technicalState = data;
      else if (cleanName === 'resource.json') resourcesState = data;
      else if (cleanName === 'admins.json') adminsState = data;
      else if (cleanName === 'watch_party.json') watchPartyState = data;
      else if (cleanName === 'club_classes.json') clubClassesState = data;
      else if (cleanName === 'faculty_guides.json') facultyGuidesState = data;
      return data;
    } catch (err) {
      console.error(`Error fetching ${fileName}:`, err);
      renderError(err.message);
      return null;
    } finally {
      isDataLoading = false;
    }
  }

  function renderSkeletons() {
    if (!contentApp) return;
    contentApp.innerHTML = `
      <section class="page-section fade-in">
        <div class="section-header">
          <span class="section-tag">Syncing</span>
          <h2 class="section-title">Loading Application Data</h2>
          <p class="section-desc">Retrieving state variables from central template database...</p>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem; max-width: 1100px; margin: 0 auto;">
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
          <div class="skeleton-card"></div>
        </div>
      </section>
    `;
  }

  function renderError(msg) {
    if (!contentApp) return;
    contentApp.innerHTML = `
      <section class="page-section fade-in" style="text-align: center; padding: 4rem 1.5rem;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 48px; height: 48px; margin: 0 auto 1.5rem auto;">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <h2 class="section-title">Failed to Load Content</h2>
        <p class="section-desc" style="margin-bottom: 2rem;">An error occurred while loading the application: ${msg}</p>
        <button class="btn btn-primary" onclick="window.location.reload()">Retry Connection</button>
      </section>
    `;
  }

  async function routePage() {
    const isOBEPage = !!document.getElementById('obe-app') || window.location.pathname.includes('obe_cracked.html');

    if (isOBEPage) {
      navLinks.forEach(link => {
        const href = link.getAttribute('href') || '';
        if (href.includes('obe_cracked.html')) {
          link.classList.add('active');
          link.setAttribute('aria-current', 'page');
        } else {
          link.classList.remove('active');
          link.removeAttribute('aria-current');
        }
      });
      return;
    }

    let rawHash = window.location.hash || '#home';
    let currentHash = rawHash;
    let queryParams = {};

    // Support query parameters in hash, e.g. #discussions?course=cse-213-dsa
    if (rawHash.includes('?')) {
      const parts = rawHash.split('?');
      currentHash = parts[0];
      const queryStr = parts[1];
      queryStr.split('&').forEach(param => {
        const [key, value] = param.split('=');
        if (key) {
          queryParams[decodeURIComponent(key)] = decodeURIComponent(value || '');
        }
      });
    }

    // Default fallback
    if (!currentHash || !validRoutes[currentHash]) {
      if (window.location.hash.includes('type=recovery')) {
        authMode = 'reset';
        currentHash = '#auth';
      } else if (window.location.search.includes('code=') || window.location.hash.includes('access_token=')) {
        currentHash = '#profile';
      } else {
        currentHash = '#home';
      }
      try {
        history.replaceState(null, null, currentHash);
      } catch (e) { }
    }

    if (authInitialized) {
      if (currentHash === '#auth' && currentSessionUser && authMode !== 'reset') {
        currentHash = '#profile';
        try { history.replaceState(null, null, '#profile'); } catch (e) { }
      } else if (currentHash === '#profile' && !currentSessionUser) {
        const isAuthCallback = window.location.search.includes('code=') || window.location.hash.includes('access_token=');
        if (!isAuthCallback) {
          currentHash = '#auth';
          try { history.replaceState(null, null, '#auth'); } catch (e) { }
        }
      }
    }

    // 1. Sync Active Navbar Link
    navLinks.forEach(link => {
      const href = link.getAttribute('href') || '';
      if (href === currentHash || href.endsWith(currentHash)) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });

    // 2. Fetch data (depending on page/route)
    let data = null;
    const renderKey = validRoutes[currentHash];
    const watchRoomFab = document.getElementById('nav-watch-room-btn');
    if (watchRoomFab && renderKey !== 'watchParty') {
      watchRoomFab.classList.remove('is-visible');
      watchRoomFab.setAttribute('aria-hidden', 'true');
    }
    if (renderKey === 'home') {
      const homeData = await fetchAppData('json/data.json');
      const adminsData = await fetchAppData('json/admins.json');
      data = { homeData, adminsData };
    } else if (renderKey === 'about' || renderKey === 'join') {
      data = await fetchAppData('json/data.json');
    } else if (renderKey === 'discussions') {
      const courseData = await fetchAppData('json/course.json');
      const techData = await fetchAppData('json/technical.json');
      const clubData = await fetchAppData('json/club_classes.json');
      const facultyGuidesData = await fetchAppData('json/faculty_guides.json');
      data = { courseData, techData, clubData, facultyGuidesData };
    } else if (renderKey === 'watchParty') {
      data = await fetchAppData('json/watch_party.json');
    } else if (renderKey === 'resources') {
      data = await fetchAppData('json/resource.json');
    } else if (renderKey === 'auth') {
      data = { mode: authMode, authConfigured: isSupabaseConfigured() };
    } else if (renderKey === 'profile') {
      data = { user: currentSessionUser, editMode: profileEditMode };
    }
    if (!data) return; // Error or loading rendered inside fetchAppData

    // 3. Clear container & Dynamic Render
    closeDiscussionsModal();
    if (contentApp) {
      contentApp.innerHTML = '';
      if (Render[renderKey]) {
        contentApp.innerHTML = Render[renderKey](data);
        setupViewInteractions(renderKey, queryParams);
        if (watchRoomFab && renderKey === 'watchParty') {
          watchRoomFab.setAttribute('aria-hidden', 'false');
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              watchRoomFab.classList.add('is-visible');
            });
          });
        }
      } else {
        renderError(`Renderer for "${renderKey}" is not defined.`);
      }
    }

    // 4. Scroll page to top (if no specific anchor redirection is happening)
    if (!queryParams.course && !queryParams.lecture && !queryParams.resource) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // 5. Close Mobile Sidebar Menu
    closeMobileMenu();
  }

  // Intercept hash change
  window.addEventListener('hashchange', routePage);

  /* ==========================================================================
     3b. Custom Smooth Scroll & Roadmap Section Auto-Bounce
     ========================================================================== */
  let hasBouncedOnPageLoad = false;
  let isAutoScrolling = false;
  let scrollAnimFrameId = null;
  let bounceTimeoutIds = [];

  function cancelAutoScroll() {
    if (!isAutoScrolling) return;
    isAutoScrolling = false;

    // Cancel active animation frame
    if (scrollAnimFrameId) {
      cancelAnimationFrame(scrollAnimFrameId);
      scrollAnimFrameId = null;
    }

    // Clear all pending timeouts
    bounceTimeoutIds.forEach(id => clearTimeout(id));
    bounceTimeoutIds = [];

    // Remove bounce CSS class if active
    const roadmapContainer = document.querySelector('.roadmap-container');
    if (roadmapContainer) {
      roadmapContainer.classList.remove('bounce-active');
    }
  }

  // Listen for manual user input events to immediately cancel auto-scroll animation
  const userScrollEvents = ['wheel', 'touchmove', 'keydown', 'mousedown'];
  userScrollEvents.forEach(eventType => {
    window.addEventListener(eventType, (e) => {
      if (eventType === 'keydown') {
        const scrollKeys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
        if (!scrollKeys.includes(e.key)) return;
      }
      if (isAutoScrolling) {
        cancelAutoScroll();
      }
    }, { passive: true });
  });

  function smoothScrollTo(targetY, duration = 1400, callback) {
    const startY = window.pageYOffset || document.documentElement.scrollTop;
    const distance = targetY - startY;
    let startTime = null;

    function easing(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function step(currentTime) {
      if (!isAutoScrolling) return;

      if (!startTime) startTime = currentTime;
      const timeElapsed = currentTime - startTime;
      const progress = Math.min(timeElapsed / duration, 1);
      const easeProgress = easing(progress);

      window.scrollTo(0, startY + distance * easeProgress);

      if (timeElapsed < duration) {
        scrollAnimFrameId = requestAnimationFrame(step);
      } else {
        scrollAnimFrameId = null;
        if (callback && isAutoScrolling) {
          callback();
        }
      }
    }

    scrollAnimFrameId = requestAnimationFrame(step);
  }

  function triggerRoadmapBounce() {
    if (hasBouncedOnPageLoad) return;

    const roadmapContainer = document.querySelector('.roadmap-container');
    if (!roadmapContainer) return;

    // Do not auto-scroll if user has already scrolled down the page
    if (window.scrollY > 200) return;

    hasBouncedOnPageLoad = true;
    isAutoScrolling = true;

    // Target "Our Study Roadmap" title element specifically
    const titleEl = roadmapContainer.querySelector('.section-title') || roadmapContainer;
    const titleRect = titleEl.getBoundingClientRect();

    // Scroll until "Our Study Roadmap" title reaches top-fifth view
    const targetY = Math.max(0, window.pageYOffset + titleRect.top - (window.innerHeight / 5));

    // Smooth slow scroll down to half-screen view
    smoothScrollTo(targetY, 1400, () => {
      if (!isAutoScrolling) return;
      roadmapContainer.classList.add('bounce-active');

      const t1 = setTimeout(() => {
        if (!isAutoScrolling) return;
        roadmapContainer.classList.remove('bounce-active');

        const t2 = setTimeout(() => {
          if (!isAutoScrolling) return;
          smoothScrollTo(0, 1400, () => {
            isAutoScrolling = false;
          });
        }, 300);
        bounceTimeoutIds.push(t2);
      }, 900);
      bounceTimeoutIds.push(t1);
    });
  }

  // Schedule auto-bounce 5 seconds after initial page load
  setTimeout(triggerRoadmapBounce, 5000);

  /* ==========================================================================
     4. Setup View Interactions (Modal bindings, CTA intercepts)
     ========================================================================== */
  function setupViewInteractions(viewKey, queryParams) {
    // Bind deep-link copy buttons dynamically
    bindCopyButtons();

    if (viewKey === 'home') {
      // Bind Roadmap Block Click Event Listeners
      const roadmapBlocks = document.querySelectorAll('.roadmap-block');
      roadmapBlocks.forEach(block => {
        block.addEventListener('click', () => {
          try {
            const stepIndex = parseInt(block.getAttribute('data-step-index'), 10);
            console.log(`[Roadmap] Block clicked, index: ${stepIndex}`);
            showRoadmapModal(stepIndex);
          } catch (err) {
            console.error('[Roadmap] Error handling block click:', err);
          }
        });

        // Accessibility: Keyboard Enter
        block.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            try {
              const stepIndex = parseInt(block.getAttribute('data-step-index'), 10);
              console.log(`[Roadmap] Block keydown, index: ${stepIndex}`);
              showRoadmapModal(stepIndex);
            } catch (err) {
              console.error('[Roadmap] Error handling block keydown:', err);
            }
          }
        });
      });

      // Bind Department Accordion Toggle Click Handlers (Batchwise Admins)
      const deptHeaders = document.querySelectorAll('.dept-accordion-header');
      deptHeaders.forEach(header => {
        header.addEventListener('click', () => {
          const isExpanded = header.getAttribute('aria-expanded') === 'true';

          // Single-open accordion behavior: Close all other sub-dropdowns first
          deptHeaders.forEach(otherHeader => {
            otherHeader.setAttribute('aria-expanded', 'false');
            const otherItem = otherHeader.closest('.dept-accordion-item');
            if (otherItem) otherItem.classList.remove('expanded');
            const otherContent = otherItem ? otherItem.querySelector('.dept-accordion-content') : null;
            if (otherContent) {
              if (otherContent.style.maxHeight === 'none') {
                otherContent.style.maxHeight = otherContent.scrollHeight + 'px';
                void otherContent.offsetHeight;
              }
              otherContent.style.maxHeight = '0';
            }
          });

          // Expand current if it was closed
          if (!isExpanded) {
            header.setAttribute('aria-expanded', 'true');
            const currentItem = header.closest('.dept-accordion-item');
            if (currentItem) currentItem.classList.add('expanded');
            const currentContent = currentItem ? currentItem.querySelector('.dept-accordion-content') : null;
            if (currentContent) {
              currentContent.style.maxHeight = currentContent.scrollHeight + 'px';
            }
          }
        });
      });

      // Deep-link redirection for admins section or department sub-dropdown
      if (queryParams.admins !== undefined || queryParams.dept) {
        const targetEl = queryParams.dept
          ? document.getElementById(`dept-${queryParams.dept}`)
          : document.getElementById('section-admins');

        if (targetEl) {
          if (queryParams.dept) {
            const deptHeader = targetEl.querySelector('.dept-accordion-header');
            if (deptHeader && deptHeader.getAttribute('aria-expanded') !== 'true') {
              deptHeader.click();
            }
          }
          setTimeout(() => {
            targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            targetEl.classList.add('highlight-flash');
            setTimeout(() => targetEl.classList.remove('highlight-flash'), 2000);
          }, 200);
        }
      }
    } else if (viewKey === 'discussions') {
      function closeSiblingAccordions(item, itemSelector, headerSelector, contentSelector, expandedClass) {
        if (!item || !item.parentElement) return;
        Array.from(item.parentElement.children).forEach(sibling => {
          if (sibling === item || !sibling.matches(itemSelector)) return;
          const sibHeader = sibling.querySelector(headerSelector);
          const sibContent = sibling.querySelector(contentSelector);
          if (sibHeader) sibHeader.setAttribute('aria-expanded', 'false');
          if (expandedClass) sibling.classList.remove(expandedClass);
          if (sibContent) sibContent.style.maxHeight = '0';
        });
      }

      // 1. Bind Root Accordion / Desktop Grid Box Click Handlers
      const rootItems = document.querySelectorAll('.root-accordion-item');
      rootItems.forEach(item => {
        const header = item.querySelector('.root-accordion-header');
        if (!header) return;

        const handleRootActivate = () => {
          if (isDesktopDiscussions()) {
            openDiscussionsModal(item);
            return;
          }
          const isExpanded = header.getAttribute('aria-expanded') === 'true';
          if (!isExpanded) {
            closeSiblingAccordions(item, '.root-accordion-item', '.root-accordion-header', '.root-accordion-content');
          }
          header.setAttribute('aria-expanded', !isExpanded);
          const content = item.querySelector('.root-accordion-content');
          if (content) {
            content.style.maxHeight = !isExpanded ? 'none' : '0';
          }
        };

        header.addEventListener('click', handleRootActivate);

        // Allow clicking anywhere on the desktop grid box (except copy button)
        item.addEventListener('click', (e) => {
          if (!isDesktopDiscussions()) return;
          if (e.target.closest('.root-accordion-header') || e.target.closest('.btn-copy-id') || e.target.closest('.root-accordion-content')) {
            return;
          }
          handleRootActivate();
        });
      });

      // 2. Bind Course & Topic Child Accordion Toggle Handlers
      const childHeaders = document.querySelectorAll('.course-accordion-header, .topic-accordion-header');
      childHeaders.forEach(header => {
        header.addEventListener('click', () => {
          const item = header.closest('.course-accordion-item, .topic-accordion-item');
          const isExpanded = header.getAttribute('aria-expanded') === 'true';

          if (!isExpanded) {
            closeSiblingAccordions(
              item,
              '.course-accordion-item, .topic-accordion-item',
              '.course-accordion-header, .topic-accordion-header',
              '.course-accordion-content, .topic-accordion-content'
            );
          }

          header.setAttribute('aria-expanded', !isExpanded);
          const content = item.querySelector('.course-accordion-content, .topic-accordion-content');
          if (content) {
            content.style.maxHeight = !isExpanded ? 'none' : '0';
          }
        });
      });

      // 3. Bind Item Level Accordion Toggle Handlers
      const itemHeaders = document.querySelectorAll('.discussion-accordion-header');
      itemHeaders.forEach(header => {
        header.addEventListener('click', () => {
          const item = header.closest('.discussion-accordion-item');
          const isExpanded = header.getAttribute('aria-expanded') === 'true';

          if (!isExpanded) {
            closeSiblingAccordions(
              item,
              '.discussion-accordion-item',
              '.discussion-accordion-header',
              '.discussion-accordion-content',
              'expanded'
            );
          }

          header.setAttribute('aria-expanded', !isExpanded);
          if (item) item.classList.toggle('expanded', !isExpanded);
          const content = item.querySelector('.discussion-accordion-content');
          if (content) {
            content.style.maxHeight = !isExpanded ? 'none' : '0';
          }
        });
      });

      // 4. Bind Nested Session Description Toggle Handlers
      const descHeaders = document.querySelectorAll('.card-desc-toggle');
      descHeaders.forEach(header => {
        header.addEventListener('click', (e) => {
          e.stopPropagation();
          const isExpanded = header.getAttribute('aria-expanded') === 'true';
          header.setAttribute('aria-expanded', !isExpanded);
          const content = header.nextElementSibling;
          if (content && content.classList.contains('card-desc-content')) {
            content.style.maxHeight = !isExpanded ? 'none' : '0';
          }
        });
      });

      // 5. Bind Multiple Notes Selection Popups
      const selectNotesBtns = document.querySelectorAll('.btn-select-notes');
      selectNotesBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          try {
            const notesAttr = btn.getAttribute('data-notes') || '[]';
            const notes = JSON.parse(notesAttr);
            const title = btn.getAttribute('data-title') || 'Lecture Notes';
            if (notes.length > 0) {
              openNotesSelectModal(notes, title);
            }
          } catch (err) {
            console.error('Error parsing notes data:', err);
          }
        });
      });

      // Helper functions for auto-expansion
      function expandRootSection(sectionKey) {
        const rootItem = document.getElementById(`root-section-${sectionKey}`);
        if (rootItem) {
          if (isDesktopDiscussions()) {
            openDiscussionsModal(rootItem);
            return;
          }
          const header = rootItem.querySelector('.root-accordion-header');
          const content = rootItem.querySelector('.root-accordion-content');
          if (header && content) {
            header.setAttribute('aria-expanded', 'true');
            content.style.maxHeight = 'none';
          }
        }
      }

      function expandAccordionItem(item) {
        if (item) {
          const header = item.querySelector('.course-accordion-header, .topic-accordion-header');
          const content = item.querySelector('.course-accordion-content, .topic-accordion-content');
          if (header && content) {
            header.setAttribute('aria-expanded', 'true');
            content.style.maxHeight = 'none';
          }
        }
      }

      function expandDiscussionItem(item) {
        if (item) {
          const header = item.querySelector('.discussion-accordion-header');
          const content = item.querySelector('.discussion-accordion-content');
          if (header && content) {
            header.setAttribute('aria-expanded', 'true');
            item.classList.add('expanded');
            content.style.maxHeight = 'none';
          }
        }
      }

      function expandAncestorTopics(el) {
        let current = el ? el.parentElement : null;
        while (current) {
          const parentTopic = current.closest('.topic-accordion-item');
          if (!parentTopic) break;
          expandAccordionItem(parentTopic);
          current = parentTopic.parentElement;
        }
      }

      // 5. Handle redirect query parameters (auto-expand and scroll)
      if (queryParams) {
        if (queryParams.discussion) {
          const discussionCard = document.getElementById(`discussion-${queryParams.discussion}`);
          if (discussionCard) {
            const rootItem = discussionCard.closest('.root-accordion-item');
            expandRootSection(rootItem ? rootItem.id.replace('root-section-', '') : 'technical');
            expandAncestorTopics(discussionCard);
            expandDiscussionItem(discussionCard);
            setTimeout(() => {
              discussionCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
              discussionCard.classList.add('highlight-flash');
              setTimeout(() => discussionCard.classList.remove('highlight-flash'), 2000);
            }, 150);
          }
        } else if (queryParams.topic) {
          const topicItem = document.getElementById(`topic-${queryParams.topic}`);
          if (topicItem) {
            const rootItem = topicItem.closest('.root-accordion-item');
            expandRootSection(rootItem ? rootItem.id.replace('root-section-', '') : 'technical');
            expandAncestorTopics(topicItem);
            expandAccordionItem(topicItem);
            setTimeout(() => {
              topicItem.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
          }
        } else if (queryParams.lecture) {
          expandRootSection('course');
          const lectureCard = document.getElementById(`lecture-${queryParams.lecture}`);
          if (lectureCard) {
            const courseItem = lectureCard.closest('.course-accordion-item');
            if (courseItem) expandAccordionItem(courseItem);
            expandDiscussionItem(lectureCard);
            setTimeout(() => {
              lectureCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
              lectureCard.classList.add('highlight-flash');
              setTimeout(() => lectureCard.classList.remove('highlight-flash'), 2000);
            }, 150);
          }
        } else if (queryParams.course) {
          expandRootSection('course');
          const courseItem = document.getElementById(`course-${queryParams.course}`);
          if (courseItem) {
            expandAccordionItem(courseItem);
            setTimeout(() => {
              courseItem.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
          }
        } else if (queryParams.section) {
          expandRootSection(queryParams.section);
          const rootItem = document.getElementById(`root-section-${queryParams.section}`);
          if (rootItem) {
            setTimeout(() => {
              rootItem.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
          }
        }
      }
    } else if (viewKey === 'resources') {
      // Bind Multiple Lectures Selection Popups
      const selectLectureBtns = document.querySelectorAll('.btn-select-lecture');
      selectLectureBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const idsAttr = btn.getAttribute('data-lecture-ids') || '';
          const ids = idsAttr.split(',').filter(Boolean);
          if (ids.length > 0) {
            openLectureSelectModal(ids);
          }
        });
      });

      // Handle redirect query parameter for resource card deep linking
      if (queryParams && queryParams.resource) {
        const resourceCard = document.getElementById(`resource-${queryParams.resource}`);
        if (resourceCard) {
          setTimeout(() => {
            resourceCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
            resourceCard.classList.add('highlight-flash');
            setTimeout(() => resourceCard.classList.remove('highlight-flash'), 2000);
          }, 150);
        }
      }
    } else if (viewKey === 'watchParty') {
      if (queryParams && queryParams.rooms) {
        setTimeout(() => openWatchRoomModal(), 100);
      }
    } else if (viewKey === 'auth') {
      bindAuthViewHandlers();
    } else if (viewKey === 'profile') {
      bindProfileViewHandlers();
    }
  }

  /* ==========================================================================
     5. Roadmap Modal Controllers
     ========================================================================== */
  function showRoadmapModal(stepIndex) {
    console.log('[Roadmap] showRoadmapModal called for index:', stepIndex);
    if (!appState || !appState.roadmap || !appState.roadmap[stepIndex]) {
      console.warn('[Roadmap] Missing appState or roadmap item at index:', stepIndex);
      return;
    }
    const stepData = appState.roadmap[stepIndex];
    console.log('[Roadmap] Step data retrieved:', stepData);

    if (modalTitle && modalTag && modalDescription && modalOverlay) {
      modalTag.textContent = `Step 0${stepData.step}`;
      modalTitle.textContent = stepData.title;
      modalDescription.textContent = stepData.description;

      // Handle rendering of dynamic step links
      const modalLinksContainer = document.getElementById('modal-links');
      if (modalLinksContainer) {
        modalLinksContainer.innerHTML = '';
        if (stepData.links && stepData.links.length > 0) {
          stepData.links.forEach(link => {
            const a = document.createElement('a');
            a.href = link.url;
            a.className = 'btn btn-primary modal-link';
            if (link.url.startsWith('#')) {
              // SPA link, close modal on navigate
              a.addEventListener('click', () => {
                closeRoadmapModal();
              });
            } else {
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
            }
            a.textContent = link.text;
            modalLinksContainer.appendChild(a);
          });
          modalLinksContainer.style.display = 'flex';
        } else {
          modalLinksContainer.style.display = 'none';
        }
      }

      modalOverlay.classList.add('open');
      modalOverlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden'; // Prevent background scrolling

      // Accessibility focus on close button
      if (modalCloseBtn) modalCloseBtn.focus();
    }
  }

  function closeRoadmapModal() {
    if (modalOverlay) {
      modalOverlay.classList.remove('open');
      modalOverlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = ''; // Restore scroll
    }
  }

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeRoadmapModal);
  }

  if (modalOverlay) {
    // Backdrop click
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        closeRoadmapModal();
      }
    });
  }

  // Keyboard Escape listener
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && modalOverlay.classList.contains('open')) {
      closeRoadmapModal();
    }
  });

  /* ==========================================================================
     5a. Related Lectures Selection Modal & Copy Engines
     ========================================================================== */
  async function openLectureSelectModal(lectureIds) {
    const modal = document.getElementById('lecture-select-modal');
    const list = document.getElementById('lecture-links-list');
    const closeBtn = document.getElementById('lecture-modal-close-btn');

    if (!modal || !list) return;

    // Show loading skeleton
    list.innerHTML = `
      <div class="skeleton-card" style="height: 60px; padding: 0.5rem; border-radius: 4px;"></div>
      <div class="skeleton-card" style="height: 60px; padding: 0.5rem; border-radius: 4px;"></div>
    `;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling

    if (closeBtn) closeBtn.focus();

    // Fetch lectures state if not loaded
    const data = await fetchAppData('lecture.json');
    if (!data || !data.courses) {
      list.innerHTML = '<p class="no-data">Failed to load lecture details.</p>';
      return;
    }

    // Resolve details and build links dynamically
    list.innerHTML = '';
    lectureIds.forEach(id => {
      let foundLecture = null;
      let foundCourse = null;

      data.courses.forEach(course => {
        const match = (course.lectures || []).find(l => l.lectureId === id);
        if (match) {
          foundLecture = match;
          foundCourse = course;
        }
      });

      const a = document.createElement('a');
      a.href = `#discussions?lecture=${id}`;
      a.className = 'select-modal-link';
      a.innerHTML = `
        <span class="lecture-name" title="${escapeHTML(foundLecture ? foundLecture.title : id)}">${escapeHTML(foundLecture ? foundLecture.title : id)}</span>
        <span class="course-name-sub" title="${escapeHTML(foundCourse ? foundCourse.courseName : 'Related Lecture')}">${escapeHTML(foundCourse ? foundCourse.courseName : 'Related Lecture')}</span>
      `;
      a.addEventListener('click', () => {
        closeLectureSelectModal();
      });
      list.appendChild(a);
    });
  }

  function closeLectureSelectModal() {
    const modal = document.getElementById('lecture-select-modal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = ''; // Restore scroll
    }
  }

  const selectCloseBtn = document.getElementById('lecture-modal-close-btn');
  if (selectCloseBtn) {
    selectCloseBtn.addEventListener('click', closeLectureSelectModal);
  }

  const selectModalOverlay = document.getElementById('lecture-select-modal');
  if (selectModalOverlay) {
    selectModalOverlay.addEventListener('click', (e) => {
      if (e.target === selectModalOverlay) {
        closeLectureSelectModal();
      }
    });
  }

  // Keyboard Escape listener for Select Modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && selectModalOverlay && selectModalOverlay.classList.contains('open')) {
      closeLectureSelectModal();
    }
  });

  /* ==========================================================================
     5b. Notes Selection Modal Engine
     ========================================================================== */
  function openNotesSelectModal(notes, itemTitle) {
    const modal = document.getElementById('notes-select-modal');
    const list = document.getElementById('notes-links-list');
    const titleEl = document.getElementById('notes-modal-title');
    const closeBtn = document.getElementById('notes-modal-close-btn');

    if (!modal || !list) return;

    if (titleEl) {
      titleEl.textContent = itemTitle ? `Notes: ${itemTitle}` : 'Select Lecture Notes';
    }

    list.innerHTML = '';
    notes.forEach((note, idx) => {
      const a = document.createElement('a');
      a.href = note.url;
      a.className = 'select-modal-link';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.innerHTML = `
        <span class="lecture-name" title="${escapeHTML(note.title || `Note ${idx + 1}`)}">${escapeHTML(note.title || `Note ${idx + 1}`)}</span>
        <span class="course-name-sub" title="${escapeHTML(note.url)}">${escapeHTML(note.url)}</span>
      `;
      a.addEventListener('click', () => {
        closeNotesSelectModal();
      });
      list.appendChild(a);
    });

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    if (closeBtn) closeBtn.focus();
  }

  function closeNotesSelectModal() {
    const modal = document.getElementById('notes-select-modal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }

  const notesCloseBtn = document.getElementById('notes-modal-close-btn');
  if (notesCloseBtn) {
    notesCloseBtn.addEventListener('click', closeNotesSelectModal);
  }

  const notesModalOverlay = document.getElementById('notes-select-modal');
  if (notesModalOverlay) {
    notesModalOverlay.addEventListener('click', (e) => {
      if (e.target === notesModalOverlay) {
        closeNotesSelectModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && notesModalOverlay && notesModalOverlay.classList.contains('open')) {
      closeNotesSelectModal();
    }
  });

  /* ==========================================================================
     5c. Discussions Desktop Grid Modal Engine
     ========================================================================== */
  let activeDiscussionsModalState = null;
  const desktopDiscussionsMedia = window.matchMedia('(min-width: 769px)');

  function isDesktopDiscussions() {
    return desktopDiscussionsMedia.matches;
  }

  function openDiscussionsModal(rootItem) {
    const modal = document.getElementById('discussions-modal');
    const modalBody = document.getElementById('discussions-modal-body');
    const modalTitleEl = document.getElementById('discussions-modal-title');
    const modalTagEl = document.getElementById('discussions-modal-tag');
    const modalCopyBtn = document.getElementById('discussions-modal-copy-btn');
    const modalCloseBtnEl = document.getElementById('discussions-modal-close-btn');

    if (!modal || !modalBody || !rootItem) return;

    if (activeDiscussionsModalState && activeDiscussionsModalState.rootItem !== rootItem) {
      closeDiscussionsModal();
    }

    const header = rootItem.querySelector('.root-accordion-header');
    const content = rootItem.querySelector('.root-accordion-content');
    if (!header || !content) return;

    const titleEl = rootItem.querySelector('.root-title-text');
    const countEl = rootItem.querySelector('.root-count');
    const copyBtn = rootItem.querySelector('.btn-copy-id');

    if (modalTitleEl && titleEl) {
      modalTitleEl.textContent = titleEl.textContent.trim();
    }
    if (modalTagEl) {
      const countText = countEl ? countEl.textContent.trim() : '';
      const countNum = parseInt(countText, 10);
      if (!Number.isNaN(countNum)) {
        modalTagEl.textContent = `${countNum} ${countNum === 1 ? 'Entry' : 'Entries'}`;
      } else {
        modalTagEl.textContent = 'Discussions';
      }
    }
    if (modalCopyBtn && copyBtn) {
      modalCopyBtn.setAttribute('data-copy-type', copyBtn.getAttribute('data-copy-type') || 'section');
      modalCopyBtn.setAttribute('data-copy-id', copyBtn.getAttribute('data-copy-id') || '');
      modalCopyBtn.setAttribute('title', copyBtn.getAttribute('title') || 'Copy Section Link');
    }

    modalBody.innerHTML = '';
    modalBody.appendChild(content);
    content.style.maxHeight = 'none';
    header.setAttribute('aria-expanded', 'true');
    activeDiscussionsModalState = { rootItem, content, header };

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modalBody.scrollTop = 0;

    if (modalCloseBtnEl) {
      modalCloseBtnEl.focus();
    }
  }

  function closeDiscussionsModal() {
    const modal = document.getElementById('discussions-modal');
    if (activeDiscussionsModalState) {
      const { rootItem, content, header } = activeDiscussionsModalState;
      if (rootItem && content) {
        rootItem.appendChild(content);
        content.style.maxHeight = '0';
      }
      if (header) {
        header.setAttribute('aria-expanded', 'false');
      }
      activeDiscussionsModalState = null;
    }

    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    document.body.style.overflow = '';
  }

  const discussionsModalCloseBtn = document.getElementById('discussions-modal-close-btn');
  if (discussionsModalCloseBtn) {
    discussionsModalCloseBtn.addEventListener('click', closeDiscussionsModal);
  }

  const discussionsModalOverlay = document.getElementById('discussions-modal');
  if (discussionsModalOverlay) {
    discussionsModalOverlay.addEventListener('click', (e) => {
      if (e.target === discussionsModalOverlay) {
        closeDiscussionsModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (watchRoomModalOverlay && watchRoomModalOverlay.classList.contains('open')) return;
    if (videoModalOverlay && videoModalOverlay.classList.contains('open')) return;
    if (wipModalOverlay && wipModalOverlay.classList.contains('open')) return;
    if (notesModalOverlay && notesModalOverlay.classList.contains('open')) return;
    if (selectModalOverlay && selectModalOverlay.classList.contains('open')) return;
    if (discussionsModalOverlay && discussionsModalOverlay.classList.contains('open')) {
      closeDiscussionsModal();
    }
  });

  if (desktopDiscussionsMedia.addEventListener) {
    desktopDiscussionsMedia.addEventListener('change', (e) => {
      if (!e.matches && activeDiscussionsModalState) {
        closeDiscussionsModal();
      }
    });
  }

  /* ==========================================================================
     5d. Bottom-to-Top Built-in Video Player Modal Engine (with Progress Tracking)
     ========================================================================== */
  const videoModalOverlay = document.getElementById('video-player-modal');
  const videoModalCloseBtn = document.getElementById('video-modal-close-btn');
  const videoPlayerMount = document.getElementById('video-player-mount');
  const videoModalTitle = document.getElementById('video-modal-title');
  const videoModalTag = document.getElementById('video-modal-tag');
  const videoModalDescription = document.getElementById('video-modal-description');
  const videoModalYtLink = document.getElementById('video-modal-yt-link');
  const videoModalRoomBtn = document.getElementById('video-modal-room-btn');
  const videoProgressWrap = document.getElementById('video-progress-bar-wrap');
  const videoProgressLabel = document.getElementById('video-progress-label');
  const videoProgressStatus = document.getElementById('video-progress-status');
  const videoProgressFill = document.getElementById('video-progress-fill');

  let activeVideoSession = null; // { videoUrl, title, description, tag, progressType, progressId, videoInfo }
  let ytPlayerInstance = null;
  let ytProgressTimer = null;
  let ytLastPersistTime = 0;
  let ytApiPromise = null;

  function loadYouTubeIframeAPI() {
    if (window.YT && window.YT.Player) return Promise.resolve(true);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise((resolve) => {
      const prevReady = window.onYouTubeIframeAPIReady;
      const timeoutId = setTimeout(() => resolve(false), 5000);
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeoutId);
        if (typeof prevReady === 'function') prevReady();
        resolve(true);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => {
        clearTimeout(timeoutId);
        resolve(false);
      };
      document.head.appendChild(script);
    });
    return ytApiPromise;
  }

  function parseYouTubeTimestampSeconds(rawTime) {
    if (!rawTime) return 0;
    if (/^\d+$/.test(rawTime)) return parseInt(rawTime, 10);
    const match = rawTime.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
    if (!match) return 0;
    const h = parseInt(match[1] || '0', 10);
    const m = parseInt(match[2] || '0', 10);
    const s = parseInt(match[3] || '0', 10);
    return h * 3600 + m * 60 + s;
  }

  function parseYouTubeVideoInfo(rawUrl) {
    if (!rawUrl) return null;
    try {
      const parsed = new URL(rawUrl, window.location.origin);
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
      let videoId = '';

      if (host === 'youtu.be') {
        videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
      } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (parsed.pathname === '/watch') {
          videoId = parsed.searchParams.get('v') || '';
        } else if (parts[0] === 'embed' || parts[0] === 'live' || parts[0] === 'shorts') {
          videoId = parts[1] || '';
        }
      }

      if (!videoId || !/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return null;
      }

      const startSeconds = parseYouTubeTimestampSeconds(
        parsed.searchParams.get('t') || parsed.searchParams.get('start') || ''
      );
      const endSeconds = parseYouTubeTimestampSeconds(
        parsed.searchParams.get('end') || ''
      );
      const startParam = startSeconds > 0 ? `&start=${startSeconds}` : '';
      const endParam = endSeconds > 0 ? `&end=${endSeconds}` : '';
      return {
        videoId,
        startSeconds,
        endSeconds,
        embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&enablejsapi=1${startParam}${endParam}`
      };
    } catch (err) {
      return null;
    }
  }

  function parseYouTubeEmbedUrl(rawUrl) {
    const info = parseYouTubeVideoInfo(rawUrl);
    return info ? info.embedUrl : null;
  }

  function updateVideoProgressUI(watchedSec, totalSec, isCompleted) {
    if (!videoProgressWrap || !videoProgressLabel || !videoProgressFill || !videoProgressStatus) return;
    videoProgressWrap.style.display = 'block';

    const safeTotal = Math.max(1, Math.floor(totalSec || 0));
    const safeWatched = Math.max(0, Math.min(safeTotal, Math.floor(watchedSec || 0)));
    const pct = isCompleted ? 100 : Math.min(100, Math.round((safeWatched / safeTotal) * 100));

    videoProgressFill.style.width = `${pct}%`;
    videoProgressLabel.textContent = totalSec > 0
      ? `Watched: ${formatSecClock(safeWatched)} / ${formatSecClock(safeTotal)} (${pct}%)`
      : 'Ready to track progress';

    if (isCompleted) {
      videoProgressStatus.textContent = 'Completed';
      videoProgressStatus.classList.add('completed');
    } else if (!currentSessionUser) {
      videoProgressStatus.textContent = 'Sign in to save';
      videoProgressStatus.classList.remove('completed');
    } else {
      videoProgressStatus.textContent = pct > 0 ? 'In Progress' : 'Tracking';
      videoProgressStatus.classList.remove('completed');
    }
  }

  function stopVideoProgressPolling(flushPersist = true) {
    if (ytProgressTimer) {
      clearInterval(ytProgressTimer);
      ytProgressTimer = null;
    }
    if (flushPersist && ytPlayerInstance && typeof ytPlayerInstance.getCurrentTime === 'function' && activeVideoSession) {
      try {
        const cur = Math.floor(ytPlayerInstance.getCurrentTime() || 0);
        const dur = Math.floor(ytPlayerInstance.getDuration() || 0);
        if (cur > 0 && dur > 0) {
          persistActiveVideoPlayback(cur, dur, false, true);
        }
      } catch (e) { }
    }
  }

  function persistActiveVideoPlayback(currentSec, totalVideoSec, forceComplete = false, forceSave = false) {
    if (!activeVideoSession || !currentSessionUser) return;
    const { progressType, progressId, title, videoInfo } = activeVideoSession;
    if (!progressType || !progressId) return;

    const segStart = videoInfo.startSeconds || 0;
    const segEnd = videoInfo.endSeconds > segStart ? videoInfo.endSeconds : totalVideoSec;
    const segDuration = Math.max(1, Math.floor((segEnd || totalVideoSec || 0) - segStart));
    const segWatched = Math.max(0, Math.floor(currentSec - segStart));

    const existing = courseProgressMap[`${progressType}:${progressId}`] || {};
    const prevWatched = Number(existing.watched_seconds || 0);
    const maxWatched = Math.min(segDuration, Math.max(prevWatched, segWatched));
    const nearEnd = segDuration > 10 && (segWatched / segDuration >= 0.9 || (segEnd > 0 && currentSec >= segEnd - 5));
    const nextCompleted = Boolean(existing.is_completed || forceComplete || nearEnd);

    updateVideoProgressUI(nextCompleted ? segDuration : maxWatched, segDuration, nextCompleted);

    const nowMs = Date.now();
    const shouldPersist = forceComplete || forceSave || (nextCompleted && !existing.is_completed) || (nowMs - ytLastPersistTime >= 10000);
    if (!shouldPersist) return;

    ytLastPersistTime = nowMs;
    setCourseProgress(progressType, progressId, title, 'is_completed', nextCompleted, {
      watchedSeconds: nextCompleted ? segDuration : maxWatched,
      durationSeconds: segDuration,
      silentAuthRedirect: true
    });
  }

  async function openVideoPlayerModal({ videoUrl, title, description, tag, progressType = null, progressId = null }) {
    const videoInfo = parseYouTubeVideoInfo(videoUrl);
    if (!videoInfo || !videoModalOverlay || !videoPlayerMount) return false;

    stopVideoProgressPolling(false);
    if (ytPlayerInstance && typeof ytPlayerInstance.destroy === 'function') {
      try { ytPlayerInstance.destroy(); } catch (e) { }
      ytPlayerInstance = null;
    }

    const resolvedType = progressType || 'watch_party';
    const resolvedId = progressId || videoInfo.videoId;
    activeVideoSession = {
      videoUrl,
      title: title || 'Session Recording',
      description: description || '',
      tag: tag || 'Video Player',
      progressType: resolvedType,
      progressId: resolvedId,
      videoInfo
    };

    if (videoModalTitle) videoModalTitle.textContent = activeVideoSession.title;
    if (videoModalTag) videoModalTag.textContent = activeVideoSession.tag;
    if (videoModalDescription) {
      const cleanDesc = activeVideoSession.description.trim();
      videoModalDescription.textContent = cleanDesc || 'No description provided for this session.';
      videoModalDescription.style.opacity = cleanDesc ? '1' : '0.65';
    }
    if (videoModalYtLink) {
      videoModalYtLink.href = videoUrl;
    }

    const existing = courseProgressMap[`${resolvedType}:${resolvedId}`] || {};
    const savedWatched = Number(existing.watched_seconds || 0);
    const savedDuration = Number(existing.duration_seconds || 0);
    updateVideoProgressUI(savedWatched, savedDuration, Boolean(existing.is_completed));

    // Resume from last watched position (inside this segment) if not yet completed
    let initialStart = videoInfo.startSeconds || 0;
    if (!existing.is_completed && savedWatched > 5 && (!savedDuration || savedWatched < savedDuration - 10)) {
      initialStart = (videoInfo.startSeconds || 0) + savedWatched;
    }

    // If user is currently hosting a Watch Party room, automatically update the room's current video
    if (activeWatchRoom && currentSessionUser && activeWatchRoom.host_id === currentSessionUser.id) {
      broadcastHostVideoToRoom(activeVideoSession);
    }

    videoModalOverlay.classList.add('open');
    videoModalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const bodyEl = videoModalOverlay.querySelector('.video-modal-body');
    if (bodyEl) bodyEl.scrollTop = 0;
    if (videoModalCloseBtn) videoModalCloseBtn.focus();

    // Mount YT.Player (or fallback iframe if YT API unavailable)
    videoPlayerMount.innerHTML = '<div id="yt-player-target"></div>';
    const apiLoaded = await loadYouTubeIframeAPI();
    if (!activeVideoSession || activeVideoSession.videoInfo.videoId !== videoInfo.videoId) return true;

    if (apiLoaded && window.YT && window.YT.Player) {
      const playerVars = {
        autoplay: 1,
        rel: 0,
        modestbranding: 1
      };
      if (initialStart > 0) playerVars.start = initialStart;
      if (videoInfo.endSeconds > 0) playerVars.end = videoInfo.endSeconds;

      ytLastPersistTime = 0;
      ytPlayerInstance = new window.YT.Player('yt-player-target', {
        videoId: videoInfo.videoId,
        playerVars,
        events: {
          onReady: (ev) => {
            try {
              const dur = Math.floor(ev.target.getDuration() || savedDuration || 0);
              updateVideoProgressUI(savedWatched, dur, Boolean(existing.is_completed));
            } catch (e) { }
          },
          onStateChange: (ev) => {
            if (!window.YT) return;
            if (ev.data === window.YT.PlayerState.PLAYING) {
              if (ytProgressTimer) clearInterval(ytProgressTimer);
              ytProgressTimer = setInterval(() => {
                if (!ytPlayerInstance || typeof ytPlayerInstance.getCurrentTime !== 'function') return;
                const cur = ytPlayerInstance.getCurrentTime() || 0;
                const dur = ytPlayerInstance.getDuration() || 0;
                if (dur > 0) persistActiveVideoPlayback(cur, dur, false, false);
              }, 3000);
            } else if (ev.data === window.YT.PlayerState.PAUSED) {
              stopVideoProgressPolling(true);
            } else if (ev.data === window.YT.PlayerState.ENDED) {
              stopVideoProgressPolling(false);
              const dur = Math.floor(ev.target.getDuration() || savedDuration || 0);
              persistActiveVideoPlayback(videoInfo.endSeconds || dur, dur, true, true);
            }
          }
        }
      });
    } else {
      const startParam = initialStart > 0 ? `&start=${initialStart}` : '';
      const endParam = videoInfo.endSeconds > 0 ? `&end=${videoInfo.endSeconds}` : '';
      videoPlayerMount.innerHTML = `<iframe title="YouTube video player" src="https://www.youtube.com/embed/${videoInfo.videoId}?autoplay=1&rel=0${startParam}${endParam}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
    }
    return true;
  }

  function closeVideoPlayerModal() {
    if (!videoModalOverlay) return;
    stopVideoProgressPolling(true);
    if (ytPlayerInstance && typeof ytPlayerInstance.destroy === 'function') {
      try { ytPlayerInstance.destroy(); } catch (e) { }
      ytPlayerInstance = null;
    }
    if (videoPlayerMount) {
      videoPlayerMount.innerHTML = '';
    }
    activeVideoSession = null;
    videoModalOverlay.classList.remove('open');
    videoModalOverlay.setAttribute('aria-hidden', 'true');
    const anyOtherModalOpen = [discussionsModalOverlay, notesModalOverlay, selectModalOverlay, wipModalOverlay, playlistModalOverlay, watchRoomModalOverlay]
      .some(m => m && m.classList.contains('open'));
    if (!anyOtherModalOpen) {
      document.body.style.overflow = '';
    }
  }

  if (videoModalCloseBtn) {
    videoModalCloseBtn.addEventListener('click', closeVideoPlayerModal);
  }

  if (videoModalRoomBtn) {
    videoModalRoomBtn.addEventListener('click', () => {
      openWatchRoomModal(activeVideoSession);
    });
  }

  if (videoModalOverlay) {
    videoModalOverlay.addEventListener('click', (e) => {
      if (e.target === videoModalOverlay) {
        closeVideoPlayerModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (watchRoomModalOverlay && watchRoomModalOverlay.classList.contains('open')) return;
    if (videoModalOverlay && videoModalOverlay.classList.contains('open')) {
      closeVideoPlayerModal();
    }
  });

  window.addEventListener('hashchange', closeVideoPlayerModal);

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('a.btn-video, a.wp-thumbnail-link, .wp-episode-title a');
    if (!trigger) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const videoUrl = trigger.getAttribute('href');
    if (!parseYouTubeVideoInfo(videoUrl)) return;

    e.preventDefault();
    openVideoPlayerModal({
      videoUrl,
      title: trigger.getAttribute('data-video-title') || trigger.textContent.trim(),
      description: trigger.getAttribute('data-video-desc') || '',
      tag: trigger.getAttribute('data-video-tag') || 'Video Player',
      progressType: trigger.getAttribute('data-progress-type') || 'watch_party',
      progressId: trigger.getAttribute('data-progress-id') || null
    });
  });

  /* ==========================================================================
     5e. Work in Progress / Contact Modal Engine
     ========================================================================== */
  const wipModalOverlay = document.getElementById('wip-info-modal');
  const wipModalCloseBtn = document.getElementById('wip-modal-close-btn');
  const wipModalTag = document.getElementById('wip-modal-tag');
  const wipModalTitle = document.getElementById('wip-modal-title');
  const wipModalDescription = document.getElementById('wip-modal-description');
  const wipModalLinks = document.getElementById('wip-modal-links');

  function openWipInfoModal(info) {
    if (!wipModalOverlay || !info) return;
    if (wipModalTag) wipModalTag.textContent = info.tag || 'Work in Progress';
    if (wipModalTitle) wipModalTitle.textContent = info.title || 'Work in Progress';
    if (wipModalDescription) wipModalDescription.textContent = info.description || '';

    if (wipModalLinks) {
      wipModalLinks.innerHTML = '';
      const contacts = Array.isArray(info.contacts) ? info.contacts : [];
      contacts.forEach(contact => {
        const a = document.createElement('a');
        a.href = contact.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'modal-link-btn';
        a.innerHTML = `
          <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px; flex-shrink: 0;">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
            <polyline points="15 3 21 3 21 9"></polyline>
            <line x1="10" y1="14" x2="21" y2="3"></line>
          </svg>
          <span>${escapeHTML(contact.label || contact.url)}</span>
        `;
        wipModalLinks.appendChild(a);
      });
    }

    wipModalOverlay.classList.add('open');
    wipModalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (wipModalCloseBtn) wipModalCloseBtn.focus();
  }

  function closeWipInfoModal() {
    if (!wipModalOverlay) return;
    wipModalOverlay.classList.remove('open');
    wipModalOverlay.setAttribute('aria-hidden', 'true');
    const anyOtherModalOpen = [discussionsModalOverlay, notesModalOverlay, selectModalOverlay, videoModalOverlay]
      .some(m => m && m.classList.contains('open'));
    if (!anyOtherModalOpen) {
      document.body.style.overflow = '';
    }
  }

  if (wipModalCloseBtn) {
    wipModalCloseBtn.addEventListener('click', closeWipInfoModal);
  }

  if (wipModalOverlay) {
    wipModalOverlay.addEventListener('click', (e) => {
      if (e.target === wipModalOverlay) {
        closeWipInfoModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && wipModalOverlay && wipModalOverlay.classList.contains('open')) {
      closeWipInfoModal();
    }
  });

  window.addEventListener('hashchange', closeWipInfoModal);

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-topic-modal');
    if (!btn) return;
    e.stopPropagation();
    try {
      const info = JSON.parse(btn.getAttribute('data-modal-info') || '{}');
      openWipInfoModal(info);
    } catch (err) {
      console.error('Error parsing topic modal info:', err);
    }
  });

  /* ==========================================================================
     5f. Bottom-to-Top Vertical Playlist Viewer Modal Engine
     ========================================================================== */
  const playlistModalOverlay = document.getElementById('playlist-viewer-modal');
  const playlistModalCloseBtn = document.getElementById('playlist-modal-close-btn');
  const playlistModalTag = document.getElementById('playlist-modal-tag');
  const playlistModalTitle = document.getElementById('playlist-modal-title');
  const playlistModalAuthor = document.getElementById('playlist-modal-author');
  const playlistModalYtLink = document.getElementById('playlist-modal-yt-link');
  const playlistVideosList = document.getElementById('playlist-videos-list');

  function openPlaylistViewerModal(pl) {
    if (!playlistModalOverlay || !pl) return;

    const videos = Array.isArray(pl.videos) ? pl.videos : [];
    if (playlistModalTag) {
      playlistModalTag.textContent = `${pl.tag || 'Playlist'} • ${videos.length} ${videos.length === 1 ? 'Video' : 'Videos'}`;
    }
    if (playlistModalTitle) playlistModalTitle.textContent = pl.name || 'Playlist';
    if (playlistModalAuthor) {
      playlistModalAuthor.textContent = pl.author ? `by ${pl.author}` : '';
    }
    if (playlistModalYtLink) {
      playlistModalYtLink.href = pl.url || '#';
    }

    if (playlistVideosList) {
      if (videos.length === 0) {
        playlistVideosList.innerHTML = '<p class="no-data">No videos listed for this playlist yet. Use the YouTube link above to view the full playlist.</p>';
      } else {
        playlistVideosList.innerHTML = videos.map((v, idx) => {
          const isChecked = isWatchItemChecked(v.videoId);
          return `
            <div class="playlist-video-item" role="button" tabindex="0"
              data-video-url="${escapeHTML(v.videoUrl)}"
              data-video-title="${escapeHTML(v.title)}"
              data-video-desc="${escapeHTML(v.description || '')}"
              data-video-tag="${escapeHTML((pl.name || 'Playlist') + ' • #' + (idx + 1) + (v.duration ? ' (' + v.duration + ')' : ''))}"
              data-progress-type="watch_party"
              data-progress-id="${escapeHTML(v.videoId)}">
              <label class="wp-watch-checkbox-label" title="Mark as watched">
                <input type="checkbox" class="wp-watch-checkbox"
                  data-progress-type="watch_party"
                  data-progress-id="${escapeHTML(v.videoId)}"
                  data-progress-title="${escapeHTML(v.title)}"
                  ${isChecked ? 'checked' : ''} />
                <span class="wp-watch-checkbox-box" aria-hidden="true"></span>
              </label>
              <span class="playlist-video-index">${idx + 1}</span>
              <div class="playlist-video-thumb-wrap">
                <img class="playlist-video-thumb" src="${escapeHTML(v.thumbnailUrl)}" alt="${escapeHTML(v.title)}" loading="lazy">
                <div class="playlist-video-play-badge">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
                    <circle cx="12" cy="12" r="12" fill="rgba(0,0,0,0.65)"/>
                    <polygon points="10 8 18 12 10 16 10 8" fill="white"/>
                  </svg>
                </div>
              </div>
              <div class="playlist-video-info">
                <span class="playlist-video-title">${escapeHTML(v.title)}${v.duration ? ` <span class="playlist-video-duration">(${escapeHTML(v.duration)})</span>` : ''}</span>
                ${v.description ? `<span class="playlist-video-desc">${escapeHTML(v.description)}</span>` : ''}
              </div>
            </div>
          `;
        }).join('');
      }
    }

    playlistModalOverlay.classList.add('open');
    playlistModalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const bodyEl = playlistModalOverlay.querySelector('.playlist-modal-body');
    if (bodyEl) bodyEl.scrollTop = 0;
    if (playlistModalCloseBtn) playlistModalCloseBtn.focus();
  }

  function closePlaylistViewerModal() {
    if (!playlistModalOverlay) return;
    playlistModalOverlay.classList.remove('open');
    playlistModalOverlay.setAttribute('aria-hidden', 'true');
    const anyOtherModalOpen = [discussionsModalOverlay, notesModalOverlay, selectModalOverlay, wipModalOverlay, videoModalOverlay]
      .some(m => m && m.classList.contains('open'));
    if (!anyOtherModalOpen) {
      document.body.style.overflow = '';
    }
  }

  if (playlistModalCloseBtn) {
    playlistModalCloseBtn.addEventListener('click', closePlaylistViewerModal);
  }

  if (playlistModalOverlay) {
    playlistModalOverlay.addEventListener('click', (e) => {
      if (e.target === playlistModalOverlay) {
        closePlaylistViewerModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (watchRoomModalOverlay && watchRoomModalOverlay.classList.contains('open')) return;
    if (videoModalOverlay && videoModalOverlay.classList.contains('open')) return;
    if (playlistModalOverlay && playlistModalOverlay.classList.contains('open')) {
      closePlaylistViewerModal();
    }
  });

  window.addEventListener('hashchange', closePlaylistViewerModal);

  document.addEventListener('click', (e) => {
    const card = e.target.closest('a.wp-playlist-card[data-playlist-id]');
    if (card) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const playlistId = card.getAttribute('data-playlist-id');
      const playlists = (watchPartyState && watchPartyState.playlists) || [];
      const pl = playlists.find(p => p.id === playlistId);
      if (pl) {
        e.preventDefault();
        openPlaylistViewerModal(pl);
      }
      return;
    }

    const videoItemBtn = e.target.closest('.playlist-video-item');
    if (videoItemBtn) {
      if (e.target.closest('.wp-watch-checkbox-label') || e.target.closest('.wp-watch-checkbox')) {
        return;
      }
      const videoUrl = videoItemBtn.getAttribute('data-video-url');
      if (parseYouTubeEmbedUrl(videoUrl)) {
        openVideoPlayerModal({
          videoUrl,
          title: videoItemBtn.getAttribute('data-video-title') || 'Playlist Video',
          description: videoItemBtn.getAttribute('data-video-desc') || '',
          tag: videoItemBtn.getAttribute('data-video-tag') || 'Watch Party',
          progressType: videoItemBtn.getAttribute('data-progress-type') || 'watch_party',
          progressId: videoItemBtn.getAttribute('data-progress-id') || null
        });
      }
      return;
    }

    const cycleBtn = e.target.closest('#wp-toggle-cycle-btn');
    if (cycleBtn) {
      watchPartyPreviewShuffled = !watchPartyPreviewShuffled;
      routePage();
      return;
    }

    const dayToggle = e.target.closest('.wp-day-toggle, .wp-day-mobile-stack');
    if (dayToggle) {
      if (e.target.closest('.wp-watch-checkbox-label') || e.target.closest('a')) return;
      const daySession = dayToggle.closest('.wp-day-session.is-multi');
      if (daySession) {
        const expanded = daySession.classList.toggle('expanded');
        const headerEl = daySession.querySelector('.wp-day-toggle');
        if (headerEl) headerEl.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
      return;
    }

    const playlistsToggle = e.target.closest('#wp-playlists-toggle');
    if (playlistsToggle) {
      const section = playlistsToggle.closest('.wp-playlists-dropdown');
      if (section) {
        const expanded = section.classList.toggle('expanded');
        playlistsToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const dayToggle = e.target.closest('.wp-day-toggle, .wp-day-mobile-stack');
    if (dayToggle) {
      e.preventDefault();
      const daySession = dayToggle.closest('.wp-day-session.is-multi');
      if (daySession) {
        const expanded = daySession.classList.toggle('expanded');
        const headerEl = daySession.querySelector('.wp-day-toggle');
        if (headerEl) headerEl.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      }
      return;
    }
    const videoItemBtn = e.target.closest('.playlist-video-item');
    if (!videoItemBtn || e.target.closest('.wp-watch-checkbox-label')) return;
    e.preventDefault();
    const videoUrl = videoItemBtn.getAttribute('data-video-url');
    if (parseYouTubeEmbedUrl(videoUrl)) {
      openVideoPlayerModal({
        videoUrl,
        title: videoItemBtn.getAttribute('data-video-title') || 'Playlist Video',
        description: videoItemBtn.getAttribute('data-video-desc') || '',
        tag: videoItemBtn.getAttribute('data-video-tag') || 'Watch Party',
        progressType: videoItemBtn.getAttribute('data-progress-type') || 'watch_party',
        progressId: videoItemBtn.getAttribute('data-progress-id') || null
      });
    }
  });

  /* ==========================================================================
     5g. Watch Party Rooms Engine (Host Now-Watching & Own-Pace Co-Watching)
     ========================================================================== */
  const watchRoomModalOverlay = document.getElementById('watch-room-modal');
  const watchRoomModalBody = document.getElementById('watch-room-modal-body');
  const watchRoomCloseBtn = document.getElementById('watch-room-close-btn');
  const navWatchRoomBtn = document.getElementById('nav-watch-room-btn');
  const watchRoomLiveDot = document.getElementById('watch-room-live-dot');

  let activeWatchRoom = null;
  let watchRoomChannel = null;
  let watchRoomPollTimer = null;
  let watchRoomOnlineCount = 1;
  let watchRoomLastKnownVideoUrl = '';
  let watchRoomAlert = null; // { type, message }

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'WP-';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  function updateWatchRoomLiveBadge() {
    if (watchRoomLiveDot) {
      watchRoomLiveDot.style.display = activeWatchRoom ? 'block' : 'none';
    }
  }

  async function ensureWatchPartyPlaylistsLoaded() {
    if (watchPartyState && Array.isArray(watchPartyState.playlists)) return watchPartyState.playlists;
    try {
      const resp = await fetch('json/watch_party.json', { cache: 'no-cache' });
      if (resp.ok) {
        watchPartyState = await resp.json();
        return watchPartyState.playlists || [];
      }
    } catch (e) { }
    return [];
  }

  function buildPlaylistVideoSelectOptions(playlists, selectedUrl = '') {
    let optionsHtml = '<option value="">-- Choose a Watch Party video --</option>';
    playlists.forEach(pl => {
      optionsHtml += `<optgroup label="${escapeHTML(pl.name)}">`;
      (pl.videos || []).forEach(v => {
        const val = JSON.stringify({
          videoUrl: v.videoUrl,
          title: v.title,
          description: v.description || '',
          tag: pl.name
        });
        const sel = selectedUrl && selectedUrl.split('&')[0] === v.videoUrl ? ' selected' : '';
        optionsHtml += `<option value="${escapeHTML(val)}"${sel}>${escapeHTML(v.title)}${v.duration ? ` (${escapeHTML(v.duration)})` : ''}</option>`;
      });
      optionsHtml += '</optgroup>';
    });
    return optionsHtml;
  }

  async function fetchActiveWatchRooms() {
    if (!supabaseClient) return [];
    try {
      const { data, error } = await supabaseClient
        .from('watch_party_rooms')
        .select('*')
        .eq('is_active', true)
        .order('updated_at', { ascending: false })
        .limit(20);
      if (error) return [];
      return data || [];
    } catch (e) {
      return [];
    }
  }

  function teardownRoomSubscription() {
    if (watchRoomPollTimer) {
      clearInterval(watchRoomPollTimer);
      watchRoomPollTimer = null;
    }
    if (watchRoomChannel && supabaseClient) {
      try { supabaseClient.removeChannel(watchRoomChannel); } catch (e) { }
    }
    watchRoomChannel = null;
    watchRoomOnlineCount = 1;
  }

  function subscribeToWatchRoom(room) {
    teardownRoomSubscription();
    if (!supabaseClient || !room) return;
    watchRoomLastKnownVideoUrl = room.video_url || '';

    try {
      const presenceKey = (currentSessionUser && currentSessionUser.id) || getOrCreateAnonShuffleSeed();
      watchRoomChannel = supabaseClient.channel(`watch-room-${room.id}`, {
        config: { presence: { key: presenceKey } }
      });

      watchRoomChannel
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'watch_party_rooms',
          filter: `id=eq.${room.id}`
        }, (payload) => {
          if (payload.eventType === 'DELETE' || (payload.new && payload.new.is_active === false)) {
            watchRoomAlert = { type: 'warning', message: 'The host closed this Watch Party room.' };
            activeWatchRoom = null;
            teardownRoomSubscription();
            updateWatchRoomLiveBadge();
            if (watchRoomModalOverlay && watchRoomModalOverlay.classList.contains('open')) {
              renderWatchRoomModalBody();
            }
            return;
          }
          if (payload.new) {
            activeWatchRoom = payload.new;
            if (watchRoomModalOverlay && watchRoomModalOverlay.classList.contains('open')) {
              renderWatchRoomModalBody();
            }
          }
        })
        .on('presence', { event: 'sync' }, () => {
          try {
            const state = watchRoomChannel.presenceState();
            watchRoomOnlineCount = Math.max(1, Object.keys(state || {}).length);
            const countEl = document.getElementById('watch-room-viewer-count');
            if (countEl) countEl.textContent = `${watchRoomOnlineCount} ${watchRoomOnlineCount === 1 ? 'Viewer' : 'Viewers'} Watching`;
          } catch (e) { }
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            try {
              await watchRoomChannel.track({
                user_id: presenceKey,
                name: (currentSessionUser && currentSessionUser.full_name) || 'Viewer',
                joined_at: new Date().toISOString()
              });
            } catch (e) { }
          }
        });
    } catch (e) {
      console.warn('Realtime subscription fallback to polling:', e);
    }

    // Polling resilience every 8s in case Realtime replication isn't enabled on watch_party_rooms
    watchRoomPollTimer = setInterval(async () => {
      if (!activeWatchRoom || !supabaseClient) return;
      try {
        const { data, error } = await supabaseClient
          .from('watch_party_rooms')
          .select('*')
          .eq('id', activeWatchRoom.id)
          .maybeSingle();
        if (!error && (!data || data.is_active === false)) {
          watchRoomAlert = { type: 'warning', message: 'The host closed this Watch Party room.' };
          activeWatchRoom = null;
          teardownRoomSubscription();
          updateWatchRoomLiveBadge();
          if (watchRoomModalOverlay && watchRoomModalOverlay.classList.contains('open')) {
            renderWatchRoomModalBody();
          }
          return;
        }
        if (!error && data && data.updated_at !== activeWatchRoom.updated_at) {
          activeWatchRoom = data;
          if (watchRoomModalOverlay && watchRoomModalOverlay.classList.contains('open')) {
            renderWatchRoomModalBody();
          }
        }
      } catch (e) { }
    }, 8000);
  }

  async function broadcastHostVideoToRoom(videoSession) {
    if (!supabaseClient || !activeWatchRoom || !currentSessionUser) return;
    if (activeWatchRoom.host_id !== currentSessionUser.id) return;
    if (!videoSession || !videoSession.videoUrl) return;
    try {
      const { data, error } = await supabaseClient
        .from('watch_party_rooms')
        .update({
          video_url: videoSession.videoUrl,
          video_title: videoSession.title || 'Watching Video',
          video_desc: videoSession.description || '',
          video_tag: videoSession.tag || 'Watch Party',
          updated_at: new Date().toISOString()
        })
        .eq('id', activeWatchRoom.id)
        .select()
        .single();
      if (!error && data) {
        activeWatchRoom = data;
      }
    } catch (e) {
      console.warn('Failed to update Watch Party room video:', e);
    }
  }

  async function renderWatchRoomModalBody(prefillSession = null) {
    if (!watchRoomModalBody) return;
    const playlists = await ensureWatchPartyPlaylistsLoaded();
    const alertHtml = watchRoomAlert
      ? `<div class="auth-alert ${escapeHTML(watchRoomAlert.type)}">${escapeHTML(watchRoomAlert.message)}</div>`
      : '';
    const configNotice = !isSupabaseConfigured()
      ? `<div class="auth-alert warning">Central Supabase database credentials (<code>env-config.js</code>) are not configured in this environment. Configure <code>SUPABASE_URL</code>, <code>SUPABASE_ANON_KEY</code>, and run <code>doc/db/course_schema.sql</code> to create and join live rooms.</div>`
      : '';

    if (activeWatchRoom) {
      const isHost = Boolean(currentSessionUser && activeWatchRoom.host_id === currentSessionUser.id);
      const roomVideoInfo = parseYouTubeVideoInfo(activeWatchRoom.video_url || '');
      const thumbUrl = roomVideoInfo ? `https://img.youtube.com/vi/${roomVideoInfo.videoId}/mqdefault.jpg` : '';
      const hostChangedVideo = !isHost && watchRoomLastKnownVideoUrl && activeWatchRoom.video_url && watchRoomLastKnownVideoUrl !== activeWatchRoom.video_url;

      watchRoomModalBody.innerHTML = `
        ${alertHtml}
        <div class="watch-room-active-header">
          <div>
            <div class="watch-room-badges">
              <span class="wp-status-badge wp-status-live">● Live Room</span>
              <span class="profile-tag-badge">${isHost ? 'Host' : 'Viewer'}</span>
              <span class="profile-tag-badge" id="watch-room-viewer-count">${watchRoomOnlineCount} ${watchRoomOnlineCount === 1 ? 'Viewer' : 'Viewers'} Watching</span>
            </div>
            <h4 class="watch-room-name">${escapeHTML(activeWatchRoom.room_name)}</h4>
            <p class="watch-room-meta">Hosted by <strong>${escapeHTML(activeWatchRoom.host_name || 'Student')}</strong> • Code: <strong class="watch-room-code-text">${escapeHTML(activeWatchRoom.room_code)}</strong></p>
          </div>
          <div class="watch-room-header-actions">
            <button type="button" class="card-btn" id="watch-room-copy-code-btn">Copy Code</button>
            <button type="button" class="card-btn" id="watch-room-leave-btn">${isHost ? 'End Room' : 'Leave Room'}</button>
          </div>
        </div>

        ${hostChangedVideo ? `
          <div class="auth-alert success" style="margin-top: 1rem;">
            The host switched to a new video: <strong>${escapeHTML(activeWatchRoom.video_title || 'New Video')}</strong>
          </div>
        ` : ''}

        <div class="watch-room-now-watching">
          <span class="profile-detail-label">Host is Watching Right Now</span>
          ${activeWatchRoom.video_url ? `
            <div class="watch-room-video-preview">
              ${thumbUrl ? `<img src="${escapeHTML(thumbUrl)}" alt="${escapeHTML(activeWatchRoom.video_title || '')}" class="watch-room-thumb">` : ''}
              <div class="watch-room-video-info">
                <span class="wp-playlist-ref">${escapeHTML(activeWatchRoom.video_tag || 'Watch Party')}</span>
                <h5 class="watch-room-video-title">${escapeHTML(activeWatchRoom.video_title || 'Shared Video')}</h5>
                ${activeWatchRoom.video_desc ? `<p class="wp-episode-desc">${escapeHTML(activeWatchRoom.video_desc)}</p>` : ''}
                <div class="watch-room-video-actions">
                  <button type="button" class="btn btn-primary" id="watch-room-launch-player-btn">
                    ${isHost ? 'Watch / Continue Playing' : 'Watch at My Own Pace'}
                  </button>
                  <a href="${escapeHTML(activeWatchRoom.video_url)}" target="_blank" rel="noopener noreferrer" class="card-btn">Open on YouTube</a>
                </div>
              </div>
            </div>
          ` : '<p class="no-data" style="padding: 1rem 0;">The host has not selected a video yet.</p>'}
        </div>

        ${isHost ? `
          <form id="watch-room-switch-form" class="watch-room-form">
            <h5 class="profile-subsection-title">Switch Room Video</h5>
            <div class="form-group">
              <label for="room-switch-select">Pick from Active Playlists</label>
              <select id="room-switch-select" class="auth-input">
                ${buildPlaylistVideoSelectOptions(playlists, activeWatchRoom.video_url || '')}
              </select>
            </div>
            <div class="form-group">
              <label for="room-switch-url">Or Paste Any YouTube URL</label>
              <input type="url" id="room-switch-url" class="auth-input" placeholder="https://www.youtube.com/watch?v=..." value="${escapeHTML(activeWatchRoom.video_url || '')}">
            </div>
            <button type="submit" class="btn btn-secondary">Update Now Watching</button>
          </form>
        ` : `
          <p class="watch-room-pace-note">Your video progress is tracked individually in your own Course Mastery Activity dashboard — pause, rewind, or watch at your own pace while staying in the room.</p>
        `}
      `;

      bindActiveWatchRoomHandlers();
      return;
    }

    // Lobby view (Create or Join a Room)
    watchRoomModalBody.innerHTML = `${configNotice}${alertHtml}<p class="no-data" style="padding: 1.5rem 0;">Loading active Watch Party rooms...</p>`;
    const rooms = await fetchActiveWatchRooms();
    const prefillUrl = (prefillSession && prefillSession.videoUrl) || (activeVideoSession && activeVideoSession.videoUrl) || '';

    const roomsListHtml = rooms.length === 0
      ? '<p class="no-data" style="padding: 1rem 0;">No active Watch Party rooms right now. Create one above to invite friends!</p>'
      : rooms.map(r => `
          <div class="watch-room-list-item">
            <div class="watch-room-list-info">
              <div class="watch-room-badges">
                <span class="profile-tag-badge">${escapeHTML(r.room_code)}</span>
                <span class="wp-playlist-ref">Host: ${escapeHTML(r.host_name || 'Student')}</span>
              </div>
              <h5 class="watch-room-list-title">${escapeHTML(r.room_name)}</h5>
              <p class="watch-room-list-video">Now Watching: <strong>${escapeHTML(r.video_title || 'Selecting video...')}</strong></p>
            </div>
            <button type="button" class="btn btn-primary btn-join-watch-room" data-room-id="${escapeHTML(r.id)}">Join Room</button>
          </div>
        `).join('');

    watchRoomModalBody.innerHTML = `
      ${configNotice}
      ${alertHtml}
      <div class="watch-room-lobby-stack">
        <div class="watch-room-active-list-wrap">
          <div class="profile-progress-header">
            <h4 class="profile-subsection-title" style="margin-bottom: 0;">Active Rooms</h4>
            <button type="button" class="card-btn" id="watch-room-refresh-btn">Refresh</button>
          </div>
          <form id="watch-room-join-code-form" class="watch-room-code-inline">
            <input type="text" id="room-join-code-input" class="auth-input" placeholder="Join by Room Code (e.g. WP-4K9M)" required style="text-transform: uppercase;">
            <button type="submit" class="btn btn-secondary">Join Code</button>
          </form>
          <div class="watch-room-list">
            ${roomsListHtml}
          </div>
        </div>

        <form id="watch-room-create-form" class="watch-room-form">
          <h4 class="profile-subsection-title">Create a Watch Party Room</h4>
          <div class="form-group">
            <label for="room-create-name">Room Name</label>
            <input type="text" id="room-create-name" class="auth-input" placeholder="e.g. CS50x Night Study" required>
          </div>
          <div class="form-group">
            <label for="room-create-select">Select Video</label>
            <select id="room-create-select" class="auth-input">
              ${buildPlaylistVideoSelectOptions(playlists, prefillUrl)}
            </select>
          </div>
          <div class="form-group">
            <label for="room-create-url">Or Paste YouTube URL</label>
            <input type="url" id="room-create-url" class="auth-input" placeholder="https://www.youtube.com/watch?v=..." value="${escapeHTML(prefillUrl)}">
          </div>
          <button type="submit" class="btn btn-primary">Create &amp; Host Room</button>
        </form>
      </div>
    `;

    bindWatchRoomLobbyHandlers(rooms);
  }

  function bindWatchRoomLobbyHandlers(rooms) {
    const createForm = document.getElementById('watch-room-create-form');
    const createSelect = document.getElementById('room-create-select');
    const createUrlInput = document.getElementById('room-create-url');
    const joinCodeForm = document.getElementById('watch-room-join-code-form');
    const refreshBtn = document.getElementById('watch-room-refresh-btn');

    if (createSelect && createUrlInput) {
      createSelect.addEventListener('change', () => {
        if (!createSelect.value) return;
        try {
          const parsed = JSON.parse(createSelect.value);
          createUrlInput.value = parsed.videoUrl || '';
        } catch (e) { }
      });
    }

    if (createForm) {
      createForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        watchRoomAlert = null;
        if (!supabaseClient || !currentSessionUser) {
          closeWatchRoomModal();
          authFeedback = { type: 'warning', message: 'Please sign in to create a Watch Party room.' };
          authMode = 'login';
          window.location.hash = '#auth';
          return;
        }

        const roomName = document.getElementById('room-create-name').value.trim();
        let selectedMeta = null;
        if (createSelect && createSelect.value) {
          try { selectedMeta = JSON.parse(createSelect.value); } catch (err) { }
        }
        const rawUrl = (createUrlInput && createUrlInput.value.trim()) || (selectedMeta && selectedMeta.videoUrl) || '';
        if (!parseYouTubeVideoInfo(rawUrl)) {
          watchRoomAlert = { type: 'error', message: 'Please select a video or paste a valid YouTube video URL.' };
          renderWatchRoomModalBody();
          return;
        }

        const roomCode = generateRoomCode();
        const videoTitle = (selectedMeta && selectedMeta.videoUrl === rawUrl && selectedMeta.title)
          || (activeVideoSession && activeVideoSession.videoUrl === rawUrl && activeVideoSession.title)
          || 'Watch Party Session';
        const videoDesc = (selectedMeta && selectedMeta.videoUrl === rawUrl && selectedMeta.description)
          || (activeVideoSession && activeVideoSession.videoUrl === rawUrl && activeVideoSession.description)
          || '';
        const videoTag = (selectedMeta && selectedMeta.videoUrl === rawUrl && selectedMeta.tag)
          || (activeVideoSession && activeVideoSession.videoUrl === rawUrl && activeVideoSession.tag)
          || 'Watch Party';

        try {
          const { data, error } = await supabaseClient
            .from('watch_party_rooms')
            .insert({
              room_code: roomCode,
              room_name: roomName,
              host_id: currentSessionUser.id,
              host_name: currentSessionUser.full_name || currentSessionUser.email || 'Host',
              video_url: rawUrl,
              video_title: videoTitle,
              video_desc: videoDesc,
              video_tag: videoTag,
              is_active: true
            })
            .select()
            .single();

          if (error) throw error;
          activeWatchRoom = data;
          updateWatchRoomLiveBadge();
          subscribeToWatchRoom(data);
          renderWatchRoomModalBody();
        } catch (err) {
          watchRoomAlert = { type: 'error', message: err.message || 'Could not create room. Ensure doc/db/course_schema.sql has been applied.' };
          renderWatchRoomModalBody();
        }
      });
    }

    if (joinCodeForm) {
      joinCodeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        watchRoomAlert = null;
        if (!supabaseClient) {
          watchRoomAlert = { type: 'error', message: 'Database connection not configured.' };
          renderWatchRoomModalBody();
          return;
        }
        const code = document.getElementById('room-join-code-input').value.trim().toUpperCase();
        try {
          const { data, error } = await supabaseClient
            .from('watch_party_rooms')
            .select('*')
            .eq('room_code', code)
            .eq('is_active', true)
            .maybeSingle();
          if (error || !data) {
            watchRoomAlert = { type: 'error', message: `No active Watch Party room found with code "${code}".` };
            renderWatchRoomModalBody();
            return;
          }
          activeWatchRoom = data;
          updateWatchRoomLiveBadge();
          subscribeToWatchRoom(data);
          renderWatchRoomModalBody();
        } catch (err) {
          watchRoomAlert = { type: 'error', message: err.message || 'Failed to join room.' };
          renderWatchRoomModalBody();
        }
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        watchRoomAlert = null;
        renderWatchRoomModalBody();
      });
    }

    document.querySelectorAll('.btn-join-watch-room').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-room-id');
        const room = rooms.find(r => String(r.id) === String(id));
        if (!room) return;
        watchRoomAlert = null;
        activeWatchRoom = room;
        updateWatchRoomLiveBadge();
        subscribeToWatchRoom(room);
        renderWatchRoomModalBody();
      });
    });
  }

  function bindActiveWatchRoomHandlers() {
    const copyCodeBtn = document.getElementById('watch-room-copy-code-btn');
    const leaveBtn = document.getElementById('watch-room-leave-btn');
    const launchPlayerBtn = document.getElementById('watch-room-launch-player-btn');
    const switchForm = document.getElementById('watch-room-switch-form');
    const switchSelect = document.getElementById('room-switch-select');
    const switchUrlInput = document.getElementById('room-switch-url');

    if (copyCodeBtn && activeWatchRoom) {
      copyCodeBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(activeWatchRoom.room_code).then(() => {
          copyCodeBtn.textContent = 'Copied!';
          setTimeout(() => { copyCodeBtn.textContent = 'Copy Code'; }, 1500);
        });
      });
    }

    if (leaveBtn && activeWatchRoom) {
      leaveBtn.addEventListener('click', async () => {
        const isHost = Boolean(currentSessionUser && activeWatchRoom.host_id === currentSessionUser.id);
        const roomId = activeWatchRoom.id;
        teardownRoomSubscription();
        activeWatchRoom = null;
        updateWatchRoomLiveBadge();
        if (isHost && supabaseClient) {
          try {
            await supabaseClient
              .from('watch_party_rooms')
              .update({ is_active: false, updated_at: new Date().toISOString() })
              .eq('id', roomId);
          } catch (e) { }
        }
        watchRoomAlert = null;
        renderWatchRoomModalBody();
      });
    }

    if (launchPlayerBtn && activeWatchRoom && activeWatchRoom.video_url) {
      launchPlayerBtn.addEventListener('click', () => {
        watchRoomLastKnownVideoUrl = activeWatchRoom.video_url;
        const info = parseYouTubeVideoInfo(activeWatchRoom.video_url);
        closeWatchRoomModal();
        openVideoPlayerModal({
          videoUrl: activeWatchRoom.video_url,
          title: activeWatchRoom.video_title || 'Watch Party Video',
          description: activeWatchRoom.video_desc || '',
          tag: `${activeWatchRoom.room_name} • ${activeWatchRoom.video_tag || 'Watch Room'}`,
          progressType: 'watch_party',
          progressId: info ? info.videoId : null
        });
      });
    }

    if (switchSelect && switchUrlInput) {
      switchSelect.addEventListener('change', () => {
        if (!switchSelect.value) return;
        try {
          const parsed = JSON.parse(switchSelect.value);
          switchUrlInput.value = parsed.videoUrl || '';
        } catch (e) { }
      });
    }

    if (switchForm && activeWatchRoom) {
      switchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        let selectedMeta = null;
        if (switchSelect && switchSelect.value) {
          try { selectedMeta = JSON.parse(switchSelect.value); } catch (err) { }
        }
        const rawUrl = (switchUrlInput && switchUrlInput.value.trim()) || (selectedMeta && selectedMeta.videoUrl) || '';
        if (!parseYouTubeVideoInfo(rawUrl)) {
          watchRoomAlert = { type: 'error', message: 'Please enter a valid YouTube video URL.' };
          renderWatchRoomModalBody();
          return;
        }
        await broadcastHostVideoToRoom({
          videoUrl: rawUrl,
          title: (selectedMeta && selectedMeta.videoUrl === rawUrl && selectedMeta.title) || 'Shared Watch Party Video',
          description: (selectedMeta && selectedMeta.videoUrl === rawUrl && selectedMeta.description) || '',
          tag: (selectedMeta && selectedMeta.videoUrl === rawUrl && selectedMeta.tag) || 'Watch Party'
        });
        watchRoomAlert = { type: 'success', message: 'Updated Now Watching for everyone in the room.' };
        renderWatchRoomModalBody();
      });
    }
  }

  function openWatchRoomModal(prefillSession = null) {
    if (!watchRoomModalOverlay) return;
    watchRoomAlert = null;
    watchRoomModalOverlay.classList.add('open');
    watchRoomModalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    renderWatchRoomModalBody(prefillSession);
    if (watchRoomCloseBtn) watchRoomCloseBtn.focus();
  }

  function closeWatchRoomModal() {
    if (!watchRoomModalOverlay) return;
    watchRoomModalOverlay.classList.remove('open');
    watchRoomModalOverlay.setAttribute('aria-hidden', 'true');
    const anyOtherModalOpen = [discussionsModalOverlay, notesModalOverlay, selectModalOverlay, wipModalOverlay, playlistModalOverlay, videoModalOverlay]
      .some(m => m && m.classList.contains('open'));
    if (!anyOtherModalOpen) {
      document.body.style.overflow = '';
    }
  }

  if (navWatchRoomBtn) {
    navWatchRoomBtn.addEventListener('click', () => openWatchRoomModal());
  }
  if (watchRoomCloseBtn) {
    watchRoomCloseBtn.addEventListener('click', closeWatchRoomModal);
  }
  if (watchRoomModalOverlay) {
    watchRoomModalOverlay.addEventListener('click', (e) => {
      if (e.target === watchRoomModalOverlay) closeWatchRoomModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && watchRoomModalOverlay && watchRoomModalOverlay.classList.contains('open')) {
      closeWatchRoomModal();
    }
  });

  // Link copy click handler binder
  function bindCopyButtons() {
    const copyButtons = document.querySelectorAll('.btn-copy-id');
    copyButtons.forEach(btn => {
      if (btn.dataset.copyBound === 'true') return;
      btn.dataset.copyBound = 'true';
      btn.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent accordion toggling or other triggers
        const type = btn.getAttribute('data-copy-type');
        const id = btn.getAttribute('data-copy-id');
        copyLinkToClipboard(type, id, btn);
      });
    });
  }

  function copyLinkToClipboard(type, id, button) {
    const baseUrl = window.location.origin + window.location.pathname;
    let url = '';
    if (type === 'admins') {
      url = `${baseUrl}#home?admins`;
    } else if (type === 'dept') {
      url = `${baseUrl}#home?dept=${id}`;
    } else if (type === 'section') {
      url = `${baseUrl}#discussions?section=${id}`;
    } else if (type === 'topic') {
      url = `${baseUrl}#discussions?topic=${id}`;
    } else if (type === 'discussion') {
      url = `${baseUrl}#discussions?discussion=${id}`;
    } else if (type === 'course') {
      url = `${baseUrl}#discussions?course=${id}`;
    } else if (type === 'lecture') {
      url = `${baseUrl}#discussions?lecture=${id}`;
    } else if (type === 'resource') {
      url = `${baseUrl}#resources?resource=${id}`;
    }

    navigator.clipboard.writeText(url).then(() => {
      const originalHtml = button.innerHTML;
      button.innerHTML = `
        <svg class="copy-icon success" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      `;
      button.classList.add('copy-success');
      setTimeout(() => {
        button.innerHTML = originalHtml;
        button.classList.remove('copy-success');
      }, 1500);
    }).catch(err => {
      console.error('Failed to copy link to clipboard:', err);
    });
  }

  /* ==========================================================================
     6. Mobile Navigation Sidebar
     ========================================================================== */
  function toggleMobileMenu() {
    const isOpen = mainNav.classList.toggle('open');
    mobileToggle.classList.toggle('open');
    mobileToggle.setAttribute('aria-expanded', isOpen);
  }

  function closeMobileMenu() {
    if (mainNav && mobileToggle) {
      mainNav.classList.remove('open');
      mobileToggle.classList.remove('open');
      mobileToggle.setAttribute('aria-expanded', 'false');
    }
  }

  if (mobileToggle) {
    mobileToggle.addEventListener('click', toggleMobileMenu);
  }

  // Close when clicking outside header area
  document.addEventListener('click', (e) => {
    const header = document.querySelector('.header');
    if (header && !header.contains(e.target)) {
      closeMobileMenu();
    }
  });

  /* ==========================================================================
     7. Run Application
     ========================================================================== */
  initializeTheme();
  routePage();
  initAuthSystem();

  /* ==========================================================================
     7a. Desktop Priority+ Overflow Hamburger Menu
     ========================================================================== */
  (function initDesktopPriorityNav() {
    const headerContainer = document.querySelector('.header-container');
    const nav = document.getElementById('main-nav');
    const moreWrap = document.getElementById('nav-more-wrap');
    const moreBtn = document.getElementById('nav-more-btn');
    const moreMenu = document.getElementById('nav-more-menu');
    const logo = document.querySelector('.header .logo');
    const themeBtn = document.getElementById('theme-toggle-btn');

    if (!headerContainer || !nav || !moreWrap || !moreBtn || !moreMenu) return;

    const allLinks = Array.from(nav.querySelectorAll('.nav-link'));

    function closeMoreMenu() {
      moreMenu.classList.remove('open');
      moreBtn.setAttribute('aria-expanded', 'false');
    }

    function updateDesktopNavOverflow() {
      closeMoreMenu();

      // On mobile (<= 768px), restore all links to #main-nav for the mobile drawer
      if (window.innerWidth <= 768) {
        moreWrap.style.display = 'none';
        allLinks.forEach(link => nav.appendChild(link));
        moreMenu.innerHTML = '';
        return;
      }

      moreWrap.style.display = 'flex';
      const alwaysOverflow = [];
      const primaryLinks = [];

      allLinks.forEach(link => {
        if (link.getAttribute('data-nav-overflow') === 'always') {
          alwaysOverflow.push(link);
        } else {
          primaryLinks.push(link);
          nav.appendChild(link);
        }
      });

      moreMenu.innerHTML = '';
      alwaysOverflow.forEach(link => moreMenu.appendChild(link));

      const logoW = logo ? logo.offsetWidth : 0;
      const themeW = themeBtn ? themeBtn.offsetWidth : 0;
      const moreW = moreWrap.offsetWidth || 40;
      const availableWidth = Math.max(120, headerContainer.clientWidth - logoW - themeW - moreW - 64);

      // Hide lower-priority links (right-to-left, keeping Home & Login/Profile last) as width shrinks
      const movable = primaryLinks.filter((link, idx) =>
        idx > 0 && link.getAttribute('data-nav-priority') !== 'keep'
      );

      while (nav.scrollWidth > availableWidth && movable.length > 0) {
        const linkToHide = movable.pop();
        moreMenu.insertBefore(linkToHide, moreMenu.firstChild);
      }

      // If still overflowing at very narrow desktop widths, also tuck Login/Profile if needed
      if (nav.scrollWidth > availableWidth) {
        const keepLinks = primaryLinks.filter(link => link.getAttribute('data-nav-priority') === 'keep');
        while (nav.scrollWidth > availableWidth && keepLinks.length > 0) {
          const linkToHide = keepLinks.pop();
          moreMenu.insertBefore(linkToHide, moreMenu.firstChild);
        }
      }

      moreWrap.style.display = moreMenu.children.length > 0 ? 'flex' : 'none';
    }

    moreBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = moreMenu.classList.toggle('open');
      moreBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    moreMenu.addEventListener('click', (e) => {
      if (e.target.closest('.nav-link')) {
        closeMoreMenu();
      }
    });

    document.addEventListener('click', (e) => {
      if (!moreWrap.contains(e.target)) {
        closeMoreMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMoreMenu();
    });

    window.addEventListener('resize', updateDesktopNavOverflow);
    window.addEventListener('load', updateDesktopNavOverflow);
    updateDesktopNavOverflow();
  })();

  /* ==========================================================================
     8. OBE Cracked Controller
     ========================================================================== */
  let obeDataState = null;
  let selectedOBECourse = null;
  let selectedOBECategory = 'all';

  async function initOBECracked() {
    const obeApp = document.getElementById('obe-app');
    if (!obeApp) return;

    const courseSelect = document.getElementById('obe-course-select');
    const cardsGrid = document.getElementById('obe-outcome-cards-grid');

    if (cardsGrid) {
      cardsGrid.innerHTML = '<div class="skeleton-card" style="height: 200px; grid-column: 1 / -1;"></div>';
    }

    try {
      const response = await fetch('json/obe_data.json');
      if (!response.ok) throw new Error('Failed to fetch json/obe_data.json');
      obeDataState = await response.json();
    } catch (err) {
      console.error('OBE Cracked error:', err);
      if (cardsGrid) {
        cardsGrid.innerHTML = '<p class="no-data">Failed to load OBE outcome data. Please check json/obe_data.json.</p>';
      }
      return;
    }

    if (!obeDataState || !obeDataState.courses || obeDataState.courses.length === 0) {
      if (cardsGrid) {
        cardsGrid.innerHTML = '<p class="no-data">No course outcomes available.</p>';
      }
      return;
    }

    // Populate course select dropdown
    if (courseSelect) {
      courseSelect.innerHTML = obeDataState.courses.map(c => `
        <option value="${escapeHTML(c.course_code)}">${escapeHTML(c.course_code)}: ${escapeHTML(c.course_name)}</option>
      `).join('');

      selectedOBECourse = obeDataState.courses[0].course_code;

      courseSelect.addEventListener('change', (e) => {
        selectedOBECourse = e.target.value;
        renderOBECards();
      });
    }

    // Category Filter Tabs
    const filterTabs = document.querySelectorAll('.obe-filter-tab');
    filterTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        filterTabs.forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        selectedOBECategory = tab.getAttribute('data-category') || 'all';
        renderOBECards();
      });
    });

    renderOBECards();
    initOBESandbox();
    initNarrativeCarousel();
  }

  function initNarrativeCarousel() {
    const box = document.getElementById('obe-narrative-box');
    const contextEl = document.getElementById('obe-narrative-context');
    const academicEl = document.getElementById('obe-academic-text');
    const engineeringEl = document.getElementById('obe-engineering-text');
    const counterEl = document.getElementById('obe-narrative-counter');
    const hintEl = document.getElementById('obe-cycle-hint');

    if (!box || !obeDataState || !obeDataState.narrative_comparisons || obeDataState.narrative_comparisons.length === 0) {
      return;
    }

    const items = obeDataState.narrative_comparisons;
    let currentNarrativeIndex = 0;
    let narrativeTimer = null;
    let isPaused = false;

    function updateNarrative(index, animated = true) {
      const item = items[index];
      if (!item) return;

      if (!animated) {
        if (contextEl) contextEl.textContent = item.course_context || '';
        if (academicEl) academicEl.textContent = item.academic_text || '';
        if (engineeringEl) engineeringEl.textContent = item.engineering_text || '';
        if (counterEl) counterEl.textContent = `${index + 1} / ${items.length}`;
        return;
      }

      // Add cycling class to trigger fade-out & shift
      if (contextEl) contextEl.classList.add('cycling');
      if (academicEl) academicEl.classList.add('cycling');
      if (engineeringEl) engineeringEl.classList.add('cycling');

      setTimeout(() => {
        if (contextEl) contextEl.textContent = item.course_context || '';
        if (academicEl) academicEl.textContent = item.academic_text || '';
        if (engineeringEl) engineeringEl.textContent = item.engineering_text || '';
        if (counterEl) counterEl.textContent = `${index + 1} / ${items.length}`;

        // Remove cycling class to fade back in smoothly
        if (contextEl) contextEl.classList.remove('cycling');
        if (academicEl) academicEl.classList.remove('cycling');
        if (engineeringEl) engineeringEl.classList.remove('cycling');
      }, 180);
    }

    function nextNarrative() {
      currentNarrativeIndex = (currentNarrativeIndex + 1) % items.length;
      updateNarrative(currentNarrativeIndex, true);
    }

    function startTimer() {
      if (isPaused) return;
      stopTimer();
      if (hintEl) hintEl.textContent = 'Auto 7s | Click/Tap to cycle';
      narrativeTimer = setInterval(() => {
        nextNarrative();
      }, 7000);
    }

    function stopTimer() {
      if (narrativeTimer) {
        clearInterval(narrativeTimer);
        narrativeTimer = null;
      }
      if (isPaused && hintEl) {
        hintEl.textContent = 'Paused | Click/Tap to cycle';
      }
    }

    function pauseCycle() {
      isPaused = true;
      stopTimer();
    }

    function resumeCycle() {
      isPaused = false;
      startTimer();
    }

    function handleUserClick(e) {
      if (e && e.type === 'touchstart') {
        e.preventDefault();
      }
      nextNarrative();
    }

    // Initial render without animation
    updateNarrative(currentNarrativeIndex, false);
    startTimer();

    // Interaction bindings: Click, Hover, Focus, Touch
    box.addEventListener('click', handleUserClick);
    box.addEventListener('mouseenter', pauseCycle);
    box.addEventListener('mouseleave', resumeCycle);
    box.addEventListener('focusin', pauseCycle);
    box.addEventListener('focusout', resumeCycle);

    box.addEventListener('touchstart', () => {
      pauseCycle();
      nextNarrative();
    }, { passive: true });

    box.addEventListener('touchend', () => {
      // Resume timer after a short buffer on touch release
      setTimeout(resumeCycle, 3000);
    });

    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleUserClick(e);
      }
    });
  }

  function renderOBECards() {
    const cardsGrid = document.getElementById('obe-outcome-cards-grid');
    const countEl = document.getElementById('obe-cards-count');
    if (!cardsGrid || !obeDataState) return;

    const courseObj = obeDataState.courses.find(c => c.course_code === selectedOBECourse);
    if (!courseObj || !courseObj.outcomes) {
      cardsGrid.innerHTML = '<p class="no-data">No outcomes found for this course.</p>';
      if (countEl) countEl.textContent = 'Showing 0 outcomes';
      return;
    }

    let outcomes = courseObj.outcomes;
    if (selectedOBECategory !== 'all') {
      outcomes = outcomes.filter(o => o.category === selectedOBECategory || o.po === selectedOBECategory);
    }

    if (countEl) {
      countEl.textContent = `Showing ${outcomes.length} outcome${outcomes.length === 1 ? '' : 's'}`;
    }

    if (outcomes.length === 0) {
      cardsGrid.innerHTML = '<p class="no-data">No matching outcomes found for the selected category filter.</p>';
      return;
    }

    cardsGrid.innerHTML = outcomes.map(o => {
      const categoryClass = (o.category || 'po1').toLowerCase();
      return `
        <article class="obe-card">
          <div class="obe-card-header">
            <div class="obe-card-badge-group">
              <span class="obe-tag obe-tag-co">${escapeHTML(o.co)}</span>
              <span class="obe-tag obe-tag-${categoryClass}">${escapeHTML(o.po)}</span>
            </div>
            <span class="obe-bloom-tag">Bloom Level: ${escapeHTML(o.bloom_level)}</span>
          </div>

          <div class="obe-card-block">
            <span class="obe-block-label">Formal Outline Text</span>
            <p class="obe-formal-text">"${escapeHTML(o.formal_desc)}"</p>
          </div>

          <div class="obe-card-block">
            <span class="obe-block-label">Plain-English Translation</span>
            <p class="obe-practical-text">${escapeHTML(o.practical_translation)}</p>
          </div>

          <div class="obe-card-block">
            <span class="obe-block-label">Applied Evidence / Task</span>
            <p class="obe-applied-text">${escapeHTML(o.applied_task)}</p>
          </div>

          <div class="obe-resume-box">
            <span class="obe-block-label" style="color: #2563eb;">Resume Bullet Suggestion</span>
            <p class="obe-resume-text">${escapeHTML(o.resume_impact)}</p>
          </div>
        </article>
      `;
    }).join('');
  }

  function initOBESandbox() {
    const checklistContainer = document.getElementById('obe-sandbox-checklist');
    if (!checklistContainer || !obeDataState || !obeDataState.sandbox_tasks) return;

    checklistContainer.innerHTML = obeDataState.sandbox_tasks.map(task => `
      <label class="obe-task-item" for="${escapeHTML(task.id)}">
        <input type="checkbox" id="${escapeHTML(task.id)}" class="obe-task-checkbox" data-task-id="${escapeHTML(task.id)}">
        <div class="obe-task-content">
          <span class="obe-task-title">${escapeHTML(task.title)}</span>
          <span class="obe-task-desc">${escapeHTML(task.desc)}</span>
        </div>
      </label>
    `).join('');

    const checkboxes = checklistContainer.querySelectorAll('.obe-task-checkbox');
    checkboxes.forEach(cb => {
      cb.addEventListener('change', updateOBESandbox);
    });

    updateOBESandbox();
  }

  function updateOBESandbox() {
    if (!obeDataState || !obeDataState.sandbox_tasks) return;

    const checkboxes = document.querySelectorAll('.obe-task-checkbox:checked');
    const checkedTaskIds = Array.from(checkboxes).map(cb => cb.getAttribute('data-task-id'));

    const satisfiedPOs = new Set();
    const poLogs = [];

    checkedTaskIds.forEach(id => {
      const task = obeDataState.sandbox_tasks.find(t => t.id === id);
      if (task) {
        (task.satisfied_pos || []).forEach(po => satisfiedPOs.add(po));
        if (task.po_breakdown) {
          Object.entries(task.po_breakdown).forEach(([poKey, exp]) => {
            poLogs.push(`<strong>[${escapeHTML(poKey)}]</strong> ${escapeHTML(exp)}`);
          });
        }
      }
    });

    // Update PO Status Cards
    const poCards = document.querySelectorAll('.obe-po-status-card');
    poCards.forEach(card => {
      const poCode = card.getAttribute('data-po');
      const indicator = card.querySelector('.obe-po-status-indicator');
      if (satisfiedPOs.has(poCode)) {
        card.classList.add('active');
        if (indicator) indicator.textContent = 'Satisfied';
      } else {
        card.classList.remove('active');
        if (indicator) indicator.textContent = 'Inactive';
      }
    });

    // Update Log Box
    const logContainer = document.getElementById('obe-sandbox-log-content');
    if (logContainer) {
      if (poLogs.length === 0) {
        logContainer.innerHTML = '<p class="obe-log-empty">Select one or more developer actions above to see live outcome breakdowns.</p>';
      } else {
        logContainer.innerHTML = poLogs.map(log => `
          <div class="obe-log-item">${log}</div>
        `).join('');
      }
    }
  }

  /* ==========================================================================
     8. Central Database, Supabase Auth & Course Progress Engine
     ========================================================================== */
  function loadEnvConfig() {
    return new Promise((resolve) => {
      if (window.__ENV) {
        resolve();
        return;
      }
      if (document.querySelector('script[src*="env-config.js"]')) {
        window.__ENV = window.__ENV || null;
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = 'env-config.js';
      script.onload = () => resolve();
      script.onerror = () => {
        window.__ENV = window.__ENV || null;
        resolve();
      };
      document.head.appendChild(script);
    });
  }

  function loadSupabaseScript() {
    return new Promise((resolve) => {
      if (window.supabase && window.supabase.createClient) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      script.onload = () => resolve();
      script.onerror = () => {
        console.error('Failed to load Supabase SDK from CDN.');
        resolve();
      };
      document.head.appendChild(script);
    });
  }

  function isSupabaseConfigured() {
    return Boolean(
      window.__ENV &&
      window.__ENV.SUPABASE_URL &&
      window.__ENV.SUPABASE_ANON_KEY &&
      window.__ENV.SUPABASE_URL.trim() !== '' &&
      window.__ENV.SUPABASE_ANON_KEY.trim() !== '' &&
      !window.__ENV.SUPABASE_URL.includes('your-supabase-project') &&
      !window.__ENV.SUPABASE_ANON_KEY.includes('your-anon-key')
    );
  }

  function isProfileComplete(profile) {
    if (!profile) return false;
    const studentId = String(profile.student_id || '').trim();
    const hasValidStudentId = /^[0-9]+$/.test(studentId) && studentId !== 'OAUTH_USER';
    const hasDept = Boolean(profile.department && profile.department.trim() !== '');
    const hasBatch = Boolean(profile.batch && String(profile.batch).trim() !== '');
    const validBlood = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const hasBlood = Boolean(profile.blood_group && validBlood.includes(profile.blood_group));
    const hasSocial = Boolean(
      (profile.social_facebook && profile.social_facebook.trim() !== '') ||
      (profile.social_instagram && profile.social_instagram.trim() !== '') ||
      (profile.social_telegram && profile.social_telegram.trim() !== '') ||
      (profile.social_discord && profile.social_discord.trim() !== '')
    );
    return hasValidStudentId && hasDept && hasBatch && hasBlood && hasSocial;
  }

  function updateNavAuthLink(isLoggedIn) {
    const navAuthLink = document.getElementById('nav-auth-link');
    if (!navAuthLink) return;
    const isOBE = !!document.getElementById('obe-app') || window.location.pathname.includes('obe_cracked.html');
    const prefix = isOBE ? 'index.html' : '';
    if (isLoggedIn) {
      navAuthLink.textContent = 'Profile';
      navAuthLink.setAttribute('href', `${prefix}#profile`);
      navAuthLink.setAttribute('data-section', 'profile');
    } else {
      navAuthLink.textContent = 'Login';
      navAuthLink.setAttribute('href', `${prefix}#auth`);
      navAuthLink.setAttribute('data-section', 'auth');
    }
  }

  async function ensureCourseProjectTag(profile) {
    if (!supabaseClient) return profile;
    const tags = Array.isArray(profile && profile.project_tags) ? profile.project_tags : ['root'];
    if (tags.includes(COURSE_PROJECT_TAG)) return profile;
    try {
      const { error } = await supabaseClient.rpc('add_project_tag', { tag: COURSE_PROJECT_TAG });
      if (!error && profile) {
        profile.project_tags = [...tags, COURSE_PROJECT_TAG];
      }
    } catch (err) {
      console.warn('Could not auto-append course project tag:', err);
    }
    return profile;
  }

  async function getCurrentUser(sessionOverride = null) {
    if (!supabaseClient) return null;
    try {
      let user = null;
      if (sessionOverride && sessionOverride.user) {
        user = sessionOverride.user;
      } else {
        const { data: sessionData } = await supabaseClient.auth.getSession();
        if (sessionData && sessionData.session && sessionData.session.user) {
          user = sessionData.session.user;
        } else {
          const { data: { user: authUser }, error: authError } = await supabaseClient.auth.getUser();
          if (authError || !authUser) return null;
          user = authUser;
        }
      }
      if (!user) return null;

      const metadata = user.user_metadata || {};
      let profile = null;
      try {
        const { data, error: profileError } = await supabaseClient
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        if (!profileError && data) {
          profile = await ensureCourseProjectTag(data);
        }
      } catch (pe) {
        console.warn('Could not retrieve profile record:', pe);
      }

      return {
        id: user.id,
        email: user.email,
        full_name: (profile && profile.full_name) || metadata.full_name || metadata.name || '',
        student_id: (profile && profile.student_id) || metadata.student_id || '',
        department: (profile && profile.department) || metadata.department || '',
        batch: (profile && profile.batch) || metadata.batch || '',
        blood_group: (profile && profile.blood_group) || metadata.blood_group || '',
        social_facebook: (profile && profile.social_facebook) || '',
        social_instagram: (profile && profile.social_instagram) || '',
        social_telegram: (profile && profile.social_telegram) || '',
        social_discord: (profile && profile.social_discord) || '',
        project_tags: (profile && profile.project_tags) || ['root']
      };
    } catch (err) {
      console.error('Error retrieving user session:', err);
      return null;
    }
  }

  async function loadCourseProgress(userId) {
    courseProgressMap = {};
    if (!supabaseClient || !userId) {
      syncProgressButtonsUI();
      return;
    }
    try {
      const { data, error } = await supabaseClient
        .from('course_progress')
        .select('*')
        .eq('user_id', userId);
      if (!error && Array.isArray(data)) {
        data.forEach(row => {
          courseProgressMap[`${row.item_type}:${row.item_id}`] = row;
        });
      }
    } catch (err) {
      console.warn('Course progress table unavailable yet:', err);
    }
    syncProgressButtonsUI();
  }

  function syncProgressButtonsUI() {
    const buttons = document.querySelectorAll('.btn-progress-toggle');
    buttons.forEach(btn => {
      const type = btn.getAttribute('data-progress-type');
      const id = btn.getAttribute('data-progress-id');
      const field = btn.getAttribute('data-progress-field');
      const row = courseProgressMap[`${type}:${id}`] || {};
      const active = Boolean(row[field]);

      btn.classList.toggle('active', active);
      const labelSpan = btn.querySelector('span');
      const svgEl = btn.querySelector('svg');
      if (field === 'is_bookmarked') {
        if (labelSpan) labelSpan.textContent = active ? 'Saved' : 'Save';
        if (svgEl) svgEl.setAttribute('fill', active ? 'currentColor' : 'none');
        btn.setAttribute('title', active ? 'Remove bookmark' : 'Bookmark for later');
      } else if (field === 'is_completed') {
        if (labelSpan) labelSpan.textContent = active ? 'Completed' : 'Mark Done';
        btn.setAttribute('title', active ? 'Mark as not completed' : 'Mark as completed');
      }
    });

    const checkboxes = document.querySelectorAll('.wp-watch-checkbox');
    checkboxes.forEach(cb => {
      const id = cb.getAttribute('data-progress-id');
      const parentId = id && id.includes('__p') ? id.split('__p')[0] : null;
      cb.checked = isWatchItemChecked(id, parentId);
    });
  }

  async function setCourseProgress(itemType, itemId, itemTitle, field, explicitValue = null, extra = {}) {
    if (!supabaseClient || !currentSessionUser) {
      if (!extra.silentAuthRedirect) {
        authFeedback = {
          type: 'warning',
          message: 'Please sign in with your oU1TS account to save bookmarks and track completed sessions.'
        };
        authMode = 'login';
        closePlaylistViewerModal();
        closeVideoPlayerModal();
        window.location.hash = '#auth';
      }
      return false;
    }

    const key = `${itemType}:${itemId}`;
    const existing = courseProgressMap[key] || {
      user_id: currentSessionUser.id,
      item_type: itemType,
      item_id: itemId,
      item_title: itemTitle,
      is_completed: false,
      is_bookmarked: false,
      watched_seconds: 0,
      duration_seconds: 0
    };

    const nextVal = explicitValue !== null ? Boolean(explicitValue) : !existing[field];
    const nextWatched = typeof extra.watchedSeconds === 'number'
      ? Math.max(Number(existing.watched_seconds || 0), Math.floor(extra.watchedSeconds))
      : Number(existing.watched_seconds || 0);
    const nextDuration = typeof extra.durationSeconds === 'number' && extra.durationSeconds > 0
      ? Math.floor(extra.durationSeconds)
      : Number(existing.duration_seconds || 0);

    const nextRow = {
      ...existing,
      item_title: itemTitle || existing.item_title || itemId,
      [field]: nextVal,
      watched_seconds: nextWatched,
      duration_seconds: nextDuration,
      updated_at: new Date().toISOString()
    };

    courseProgressMap[key] = nextRow;
    syncProgressButtonsUI();

    const basePayload = {
      user_id: currentSessionUser.id,
      item_type: itemType,
      item_id: itemId,
      item_title: nextRow.item_title,
      is_completed: Boolean(nextRow.is_completed),
      is_bookmarked: Boolean(nextRow.is_bookmarked),
      updated_at: nextRow.updated_at
    };

    try {
      const { error } = await supabaseClient
        .from('course_progress')
        .upsert({
          ...basePayload,
          watched_seconds: nextRow.watched_seconds,
          duration_seconds: nextRow.duration_seconds
        }, { onConflict: 'user_id,item_type,item_id' });
      if (error) {
        // Graceful fallback if watched_seconds/duration_seconds columns haven't been added yet
        const { error: fallbackErr } = await supabaseClient
          .from('course_progress')
          .upsert(basePayload, { onConflict: 'user_id,item_type,item_id' });
        if (fallbackErr) {
          console.warn('Failed to persist course progress:', fallbackErr.message);
        }
      }
    } catch (err) {
      console.warn('Error persisting course progress:', err);
    }

    if ((window.location.hash || '').split('?')[0] === '#profile') {
      routePage();
    }
    return true;
  }

  async function toggleCourseProgress(itemType, itemId, itemTitle, field) {
    return setCourseProgress(itemType, itemId, itemTitle, field, null);
  }

  document.addEventListener('click', (e) => {
    const label = e.target.closest('.wp-watch-checkbox-label');
    if (label) {
      e.stopPropagation();
      return;
    }
    const progressBtn = e.target.closest('.btn-progress-toggle');
    if (!progressBtn) return;
    e.stopPropagation();
    const itemType = progressBtn.getAttribute('data-progress-type');
    const itemId = progressBtn.getAttribute('data-progress-id');
    const itemTitle = progressBtn.getAttribute('data-progress-title') || itemId;
    const field = progressBtn.getAttribute('data-progress-field');
    if (itemType && itemId && field) {
      toggleCourseProgress(itemType, itemId, itemTitle, field);
    }
  });

  document.addEventListener('change', async (e) => {
    const cb = e.target.closest('.wp-watch-checkbox');
    if (!cb) return;
    e.stopPropagation();
    const itemType = cb.getAttribute('data-progress-type') || 'watch_party';
    const itemId = cb.getAttribute('data-progress-id');
    const itemTitle = cb.getAttribute('data-progress-title') || itemId;
    const desired = cb.checked;
    if (itemType && itemId) {
      const ok = await setCourseProgress(itemType, itemId, itemTitle, 'is_completed', desired);
      if (!ok) {
        cb.checked = !desired;
      }
    }
  });

  async function signUpUser(email, password, fullName, studentId, department) {
    if (!/^[0-9]+$/.test(studentId)) {
      throw new Error('Student ID must contain only digits.');
    }
    if (!supabaseClient) {
      throw new Error('Unable to register: Database connection not configured.');
    }
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          student_id: studentId,
          department
        }
      }
    });
    if (error) throw error;
    return data;
  }

  async function signInUser(email, password) {
    if (!supabaseClient) {
      throw new Error('Unable to log in: Database connection not configured.');
    }
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function updateProfile(profileData) {
    const studentId = String(profileData.student_id || '').trim();
    if (!studentId || !/^[0-9]+$/.test(studentId) || studentId === 'OAUTH_USER') {
      throw new Error('Student ID is required and must contain only digits.');
    }
    if (!profileData.department || profileData.department.trim() === '') {
      throw new Error('Department selection is required.');
    }
    if (!profileData.batch || String(profileData.batch).trim() === '') {
      throw new Error('Batch is required.');
    }
    const validBlood = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    if (!profileData.blood_group || !validBlood.includes(profileData.blood_group)) {
      throw new Error('A valid Blood Group is required.');
    }
    const hasSocial = Boolean(
      (profileData.social_facebook && profileData.social_facebook.trim() !== '') ||
      (profileData.social_instagram && profileData.social_instagram.trim() !== '') ||
      (profileData.social_telegram && profileData.social_telegram.trim() !== '') ||
      (profileData.social_discord && profileData.social_discord.trim() !== '')
    );
    if (!hasSocial) {
      throw new Error('Please provide at least one social media link (Facebook, Instagram, Telegram, or Discord).');
    }
    if (!supabaseClient) {
      throw new Error('Unable to update profile: Database connection not configured.');
    }

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) throw new Error('No authenticated session found. Please log in.');

    const existingTags = (currentSessionUser && Array.isArray(currentSessionUser.project_tags))
      ? currentSessionUser.project_tags
      : ['root'];
    const mergedTags = existingTags.includes(COURSE_PROJECT_TAG)
      ? existingTags
      : [...existingTags, COURSE_PROJECT_TAG];

    const { error } = await supabaseClient.from('profiles').upsert({
      id: user.id,
      email: user.email,
      full_name: profileData.full_name,
      student_id: studentId,
      department: profileData.department,
      batch: profileData.batch,
      blood_group: profileData.blood_group,
      social_facebook: profileData.social_facebook,
      social_instagram: profileData.social_instagram,
      social_telegram: profileData.social_telegram,
      social_discord: profileData.social_discord,
      project_tags: mergedTags,
      updated_at: new Date().toISOString()
    });
    if (error) throw error;
  }

  async function signOutUser() {
    if (supabaseClient) {
      const { error } = await supabaseClient.auth.signOut();
      if (error) throw error;
    }
    currentSessionUser = null;
    courseProgressMap = {};
    profileEditMode = false;
    syncProgressButtonsUI();
  }

  function showInlineAlert(elId, message, type = 'error') {
    const el = document.getElementById(elId);
    if (!el) return;
    el.className = `auth-alert ${type}`;
    el.textContent = message;
    el.style.display = 'block';
  }

  function bindAuthViewHandlers() {
    const tabLoginBtn = document.getElementById('tab-login-btn');
    const tabRegisterBtn = document.getElementById('tab-register-btn');
    const forgotBtn = document.getElementById('forgot-password-btn');
    const backBtn = document.getElementById('back-to-login-btn');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const forgotForm = document.getElementById('forgot-password-form');
    const resetForm = document.getElementById('reset-password-form');
    const googleBtn = document.getElementById('google-login-btn');

    if (tabLoginBtn) {
      tabLoginBtn.addEventListener('click', () => {
        authMode = 'login';
        authFeedback = null;
        routePage();
      });
    }
    if (tabRegisterBtn) {
      tabRegisterBtn.addEventListener('click', () => {
        authMode = 'register';
        authFeedback = null;
        routePage();
      });
    }
    if (forgotBtn) {
      forgotBtn.addEventListener('click', () => {
        authMode = 'forgot';
        authFeedback = null;
        routePage();
      });
    }
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        authMode = 'login';
        authFeedback = null;
        routePage();
      });
    }

    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        authFeedback = null;
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const submitBtn = document.getElementById('login-submit-btn');
        const origText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Signing In...';
        try {
          const result = await signInUser(email, password);
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
          await syncAuthStatus('#profile', result && result.session ? result.session : null);
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
          showInlineAlert('auth-alert', err.message || 'Login failed. Check your credentials.', 'error');
        }
      });
    }

    if (registerForm) {
      registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        authFeedback = null;
        const fullName = document.getElementById('register-name').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const password = document.getElementById('register-password').value;
        const studentId = document.getElementById('register-student-id').value.trim();
        const dept = document.getElementById('register-dept').value;
        const submitBtn = document.getElementById('register-submit-btn');
        const origText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Registering...';
        try {
          const result = await signUpUser(email, password, fullName, studentId, dept);
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
          if (result && result.session) {
            await syncAuthStatus('#profile', result.session);
          } else {
            showInlineAlert('auth-alert', 'Registration successful! Please check your email inbox to confirm your account, or sign in.', 'success');
          }
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
          showInlineAlert('auth-alert', err.message || 'Registration failed. Try again.', 'error');
        }
      });
    }

    if (googleBtn) {
      googleBtn.addEventListener('click', async () => {
        if (!supabaseClient) {
          showInlineAlert('auth-alert', 'Unable to sign in with Google: Database connection not configured.', 'error');
          return;
        }
        try {
          const redirectUrl = window.location.origin + window.location.pathname;
          const { error } = await supabaseClient.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: redirectUrl }
          });
          if (error) throw error;
        } catch (err) {
          showInlineAlert('auth-alert', err.message || 'Google sign in failed.', 'error');
        }
      });
    }

    if (forgotForm) {
      forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value.trim();
        if (!supabaseClient) {
          showInlineAlert('auth-alert', 'Unable to send recovery email: Database connection not configured.', 'error');
          return;
        }
        const submitBtn = document.getElementById('send-reset-link-btn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending Link...';
        try {
          const redirectUrl = window.location.origin + window.location.pathname;
          const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: redirectUrl });
          if (error) {
            const msg = (error.status === 429 || (error.message && error.message.toLowerCase().includes('rate limit')))
              ? 'Email rate limit reached. Please wait a few minutes before trying again.'
              : (error.message || 'Failed to send reset link.');
            showInlineAlert('auth-alert', msg, 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Send Reset Link';
            return;
          }
          showInlineAlert('auth-alert', 'Password recovery link sent! Please check your email inbox.', 'success');
          resetCooldownSeconds = 60;
          if (resetCooldownInterval) clearInterval(resetCooldownInterval);
          resetCooldownInterval = setInterval(() => {
            resetCooldownSeconds--;
            const btnEl = document.getElementById('send-reset-link-btn');
            if (resetCooldownSeconds > 0) {
              if (btnEl) {
                btnEl.disabled = true;
                btnEl.textContent = `Resend in ${resetCooldownSeconds}s`;
              }
            } else {
              clearInterval(resetCooldownInterval);
              resetCooldownInterval = null;
              if (btnEl) {
                btnEl.disabled = false;
                btnEl.textContent = 'Send Reset Link';
              }
            }
          }, 1000);
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send Reset Link';
          showInlineAlert('auth-alert', err.message || 'An unexpected error occurred.', 'error');
        }
      });
    }

    if (resetForm) {
      resetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newPassword = document.getElementById('new-password').value;
        const confirmPassword = document.getElementById('confirm-new-password').value;
        if (newPassword.length < 6) {
          showInlineAlert('auth-alert', 'Password must be at least 6 characters long.', 'error');
          return;
        }
        if (newPassword !== confirmPassword) {
          showInlineAlert('auth-alert', 'Passwords do not match. Please re-enter.', 'error');
          return;
        }
        if (!supabaseClient) {
          showInlineAlert('auth-alert', 'Database connection not configured.', 'error');
          return;
        }
        const submitBtn = document.getElementById('save-new-password-btn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Updating Password...';
        try {
          const { error } = await supabaseClient.auth.updateUser({ password: newPassword });
          if (error) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Update Password';
            showInlineAlert('auth-alert', error.message || 'Failed to update password.', 'error');
            return;
          }
          authMode = 'login';
          authFeedback = { type: 'success', message: 'Password updated successfully!' };
          await syncAuthStatus('#profile');
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Update Password';
          showInlineAlert('auth-alert', err.message || 'An unexpected error occurred.', 'error');
        }
      });
    }
  }

  function bindProfileViewHandlers() {
    const editBtn = document.getElementById('edit-profile-btn');
    const cancelBtn = document.getElementById('cancel-edit-profile-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const editForm = document.getElementById('profile-edit-form');

    if (editBtn) {
      editBtn.addEventListener('click', () => {
        profileEditMode = true;
        profileFeedback = null;
        routePage();
      });
    }
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        profileEditMode = false;
        profileFeedback = null;
        routePage();
      });
    }
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        try {
          await signOutUser();
          await syncAuthStatus('#home');
        } catch (err) {
          showInlineAlert('profile-alert', 'Failed to log out: ' + err.message, 'error');
        }
      });
    }
    if (editForm) {
      editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        profileFeedback = null;
        const submitBtn = document.getElementById('save-profile-btn');
        const origText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving...';
        try {
          await updateProfile({
            full_name: document.getElementById('edit-name').value.trim(),
            student_id: document.getElementById('edit-student-id').value.trim(),
            department: document.getElementById('edit-dept').value,
            batch: document.getElementById('edit-batch').value.trim(),
            blood_group: document.getElementById('edit-blood').value,
            social_facebook: document.getElementById('edit-facebook').value.trim(),
            social_instagram: document.getElementById('edit-instagram').value.trim(),
            social_telegram: document.getElementById('edit-telegram').value.trim(),
            social_discord: document.getElementById('edit-discord').value.trim()
          });
          profileEditMode = false;
          profileFeedback = { type: 'success', message: 'Profile updated across the oU1TS central database!' };
          await syncAuthStatus('#profile');
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = origText;
          showInlineAlert('profile-alert', err.message || 'Failed to update profile details.', 'error');
        }
      });
    }
  }

  async function syncAuthStatus(redirectHash = null, sessionOverride = null) {
    try {
      currentSessionUser = await getCurrentUser(sessionOverride);
      const isLoggedIn = Boolean(currentSessionUser);
      updateNavAuthLink(isLoggedIn);

      if (isLoggedIn) {
        await loadCourseProgress(currentSessionUser.id);
      } else {
        courseProgressMap = {};
        syncProgressButtonsUI();
      }

      const isOBE = !!document.getElementById('obe-app') || window.location.pathname.includes('obe_cracked.html');
      if (isOBE) return;

      const baseHash = (window.location.hash || '#home').split('?')[0];
      if (redirectHash) {
        if (window.location.hash !== redirectHash) {
          window.location.hash = redirectHash;
        } else {
          routePage();
        }
        return;
      }

      if (baseHash === '#auth' || baseHash === '#profile') {
        routePage();
      }
    } catch (err) {
      console.error('Error syncing auth status:', err);
    }
  }

  async function initAuthSystem() {
    await loadEnvConfig();

    if (isSupabaseConfigured()) {
      try {
        await loadSupabaseScript();
        if (window.supabase && window.supabase.createClient) {
          supabaseClient = window.supabase.createClient(
            window.__ENV.SUPABASE_URL,
            window.__ENV.SUPABASE_ANON_KEY,
            {
              auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true,
                flowType: 'pkce'
              }
            }
          );

          // Synchronous listener with setTimeout(0) deferral to prevent Supabase JS v2 event deadlocks
          supabaseClient.auth.onAuthStateChange((event, session) => {
            if (event === 'PASSWORD_RECOVERY') {
              authMode = 'reset';
              authFeedback = { type: 'success', message: 'You can now enter and save your new password.' };
              setTimeout(() => {
                window.location.hash = '#auth';
                routePage();
              }, 0);
              return;
            }

            const handleAuthSession = (activeSession) => {
              const isAuthCallback = window.location.search.includes('code=') || window.location.hash.includes('access_token=');
              if (window.location.search.includes('code=')) {
                try {
                  window.history.replaceState(null, document.title, window.location.pathname + '#profile');
                } catch (e) { }
              }
              const baseHash = (window.location.hash || '').split('?')[0];
              const target = (isAuthCallback || baseHash === '#auth' || baseHash === '#profile') ? '#profile' : null;
              setTimeout(() => syncAuthStatus(target, activeSession), 0);
            };

            if (event === 'SIGNED_IN') {
              handleAuthSession(session);
            } else if (event === 'INITIAL_SESSION') {
              authInitialized = true;
              if (session && session.user) {
                handleAuthSession(session);
              } else {
                setTimeout(() => syncAuthStatus(null, null), 0);
              }
            } else if (event === 'SIGNED_OUT') {
              setTimeout(() => syncAuthStatus('#home', null), 0);
            } else {
              setTimeout(() => syncAuthStatus(null, session), 0);
            }
          });

          try {
            const { data: initialData } = await supabaseClient.auth.getSession();
            authInitialized = true;
            if (initialData && initialData.session) {
              const baseHash = (window.location.hash || '').split('?')[0];
              const target = (baseHash === '#profile' || baseHash === '#auth') ? '#profile' : null;
              await syncAuthStatus(target, initialData.session);
            } else {
              await syncAuthStatus();
            }
          } catch (sessErr) {
            authInitialized = true;
            console.warn('Error checking initial session:', sessErr);
            await syncAuthStatus();
          }
        } else {
          authInitialized = true;
        }
      } catch (err) {
        authInitialized = true;
        console.error('Error initializing Supabase client:', err);
      }
    } else {
      authInitialized = true;
      await syncAuthStatus();
    }

    if (window.location.hash.includes('type=recovery')) {
      authMode = 'reset';
      window.location.hash = '#auth';
    }
  }

  // Run OBE Initialization if on OBE Cracked page
  initOBECracked();
});
