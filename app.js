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
    '#join': 'join'
  };

  // State Variables
  let appState = null;       // Holds json/data.json content
  let lecturesState = null;  // Holds json/course.json / json/lecture.json content
  let technicalState = null; // Holds json/technical.json content
  let resourcesState = null; // Holds json/resource.json content
  let adminsState = null;    // Holds json/admins.json content
  let watchPartyState = null; // Holds json/watch_party.json content
  let clubClassesState = null; // Holds json/club_classes.json content
  let isDataLoading = false;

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
      const channels = (data && data.channels) || [];
      const schedule = (data && data.schedule) || [];

      // Map playlists for quick lookup
      const playlistMap = {};
      playlists.forEach(p => { playlistMap[p.id] = p; });

      // Build playlist cards HTML
      let playlistCardsHtml = '';
      playlists.forEach(pl => {
        const creditHtml = pl.suggestedBy
          ? `<p class="suggested-credit">Suggested by: <strong>${escapeHTML(pl.suggestedBy)}</strong></p>`
          : '';
        playlistCardsHtml += `
          <a href="${escapeHTML(pl.url)}" class="wp-playlist-card" data-playlist-id="${escapeHTML(pl.id)}" target="_blank" rel="noopener noreferrer">
            <span class="wp-playlist-tag">${escapeHTML(pl.tag)}</span>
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

      // Build recommended channels & platforms HTML
      let channelsSectionHtml = '';
      if (channels.length > 0) {
        let channelCardsHtml = '';
        channels.forEach(ch => {
          const creditHtml = ch.suggestedBy
            ? `<p class="suggested-credit">Suggested by: <strong>${escapeHTML(ch.suggestedBy)}</strong></p>`
            : '';
          channelCardsHtml += `
            <div class="wp-channel-card">
              <span class="wp-playlist-tag">${escapeHTML(ch.tag)}</span>
              <h4 class="wp-playlist-name">${escapeHTML(ch.name)}</h4>
              <p class="wp-channel-desc">${escapeHTML(ch.description)}</p>
              ${creditHtml}
              <div class="wp-channel-actions">
                ${ch.youtubeUrl ? `
                  <a href="${escapeHTML(ch.youtubeUrl)}" class="card-btn" target="_blank" rel="noopener noreferrer">
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polygon points="23 7 16 12 23 17 23 7"></polygon>
                      <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                    </svg>
                    <span>YouTube Channel</span>
                  </a>
                ` : ''}
                ${ch.websiteUrl ? `
                  <a href="${escapeHTML(ch.websiteUrl)}" class="card-btn" target="_blank" rel="noopener noreferrer">
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                      <polyline points="15 3 21 3 21 9"></polyline>
                      <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                    <span>Website</span>
                  </a>
                ` : ''}
              </div>
            </div>
          `;
        });

        channelsSectionHtml = `
          <div class="section-divider"></div>

          <!-- Recommended Channels & Platforms -->
          <div class="wp-channels-section">
            <h3 class="wp-section-heading">Recommended Channels &amp; Platforms</h3>
            <div class="wp-channels-grid">
              ${channelCardsHtml}
            </div>
          </div>
        `;
      }

      // Build schedule items (displayed bottom-to-top via CSS flex-column-reverse)
      let scheduleItemsHtml = '';
      schedule.forEach(item => {
        const pl = playlistMap[item.playlist];
        const statusClass = item.status === 'live' ? 'wp-status-live' : item.status === 'past' ? 'wp-status-past' : 'wp-status-upcoming';
        const statusLabel = item.status === 'live' ? '● Live Now' : item.status === 'past' ? 'Completed' : 'Upcoming';
        scheduleItemsHtml += `
          <div class="wp-schedule-item" id="wp-week-${item.week}">
            <div class="wp-week-label">
              <span class="wp-week-num">Week ${item.week}</span>
              <span class="wp-week-date">${escapeHTML(item.date)}</span>
              <span class="wp-status-badge ${statusClass}">${statusLabel}</span>
            </div>
            <div class="wp-episode-row">
              <a href="${escapeHTML(item.videoUrl)}" class="wp-thumbnail-link" data-video-title="${escapeHTML(item.episodeTitle)}" data-video-desc="${escapeHTML(item.description || '')}" data-video-tag="${escapeHTML((pl ? pl.name + ' • ' : '') + (item.episodeNum || 'Watch Party'))}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${escapeHTML(item.episodeTitle)}">
                <div class="wp-thumbnail-wrapper">
                  <img class="wp-thumbnail-img" src="${escapeHTML(item.thumbnailUrl)}" alt="${escapeHTML(item.episodeTitle)} thumbnail" loading="lazy">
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
                  ${pl ? `<span class="wp-playlist-ref">${escapeHTML(pl.name)}</span>` : ''}
                  <span class="wp-episode-num">${escapeHTML(item.episodeNum)}</span>
                  <span class="wp-duration">${escapeHTML(item.duration)}</span>
                </div>
                <h3 class="wp-episode-title">
                  <a href="${escapeHTML(item.videoUrl)}" data-video-title="${escapeHTML(item.episodeTitle)}" data-video-desc="${escapeHTML(item.description || '')}" data-video-tag="${escapeHTML((pl ? pl.name + ' • ' : '') + (item.episodeNum || 'Watch Party'))}" target="_blank" rel="noopener noreferrer">${escapeHTML(item.episodeTitle)}</a>
                </h3>
                <p class="wp-episode-desc">${escapeHTML(item.description)}</p>
              </div>
            </div>
          </div>
        `;
      });

      return `
        <section class="page-section fade-in" id="watch-party-view">
          <div class="section-header">
            <span class="section-tag">Peer Viewing</span>
            <h2 class="section-title">Watch Party</h2>
            <p class="section-desc">Watch important educational playlists together on a weekly schedule — one episode at a time, peer-driven.</p>
          </div>

          <!-- Active Playlists -->
          <div class="wp-playlists-section">
            <h3 class="wp-section-heading">Active Playlists</h3>
            <div class="wp-playlists-grid">
              ${playlistCardsHtml}
            </div>
          </div>

          ${channelsSectionHtml}

          <div class="section-divider"></div>

          <!-- Weekly Schedule (bottom-to-top: oldest at bottom, newest at top) -->
          <div class="wp-schedule-section">
            <h3 class="wp-section-heading">Weekly Schedule
              <span class="wp-schedule-note">— newest at top, scroll down for history</span>
            </h3>
            <div class="wp-schedule-timeline">
              ${scheduleItemsHtml}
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

      // Calculate total counts
      let totalCourseLectures = 0;
      courses.forEach(c => { totalCourseLectures += (c.lectures || []).length; });

      const totalTechDiscussions = techDiscussions.length;
      const totalClubClasses = clubClasses.length;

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
                  <a href="${escapeHTML(item.videoUrl)}" class="card-btn btn-video" data-video-title="${escapeHTML(item.title)}" data-video-desc="${escapeHTML(item.description || '')}" data-video-tag="${escapeHTML(item.semester || item.discussionId || 'Video Recording')}" target="_blank" rel="noopener noreferrer">
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polygon points="23 7 16 12 23 17 23 7"></polygon>
                      <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                    </svg>
                    <span>Video Recording</span>
                  </a>
                  ${notesBtnHtml}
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
                        <a href="${escapeHTML(item.videoUrl)}" class="card-btn btn-video" data-video-title="${escapeHTML(item.title)}" data-video-desc="${escapeHTML(item.description || '')}" data-video-tag="${escapeHTML(item.semester || item.lectureId || 'Video Recording')}" target="_blank" rel="noopener noreferrer">
                          <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="23 7 16 12 23 17 23 7"></polygon>
                            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                          </svg>
                          <span>Video Recording</span>
                        </a>
                        ${notesBtnHtml}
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
      currentHash = '#home';
      history.replaceState(null, null, currentHash);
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
      data = { courseData, techData, clubData };
    } else if (renderKey === 'watchParty') {
      data = await fetchAppData('json/watch_party.json');
    } else if (renderKey === 'resources') {
      data = await fetchAppData('json/resource.json');
    }
    if (!data) return; // Error or loading rendered inside fetchAppData

    // 3. Clear container & Dynamic Render
    closeDiscussionsModal();
    if (contentApp) {
      contentApp.innerHTML = '';
      if (Render[renderKey]) {
        contentApp.innerHTML = Render[renderKey](data);
        setupViewInteractions(renderKey, queryParams);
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
            const otherContent = otherHeader.nextElementSibling;
            if (otherContent) otherContent.style.maxHeight = '0';
          });

          // Expand current if it was closed
          if (!isExpanded) {
            header.setAttribute('aria-expanded', 'true');
            const currentItem = header.closest('.dept-accordion-item');
            if (currentItem) currentItem.classList.add('expanded');
            const currentContent = header.nextElementSibling;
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
     5d. Bottom-to-Top Built-in Video Player Modal Engine
     ========================================================================== */
  const videoModalOverlay = document.getElementById('video-player-modal');
  const videoModalCloseBtn = document.getElementById('video-modal-close-btn');
  const videoPlayerIframe = document.getElementById('video-player-iframe');
  const videoModalTitle = document.getElementById('video-modal-title');
  const videoModalTag = document.getElementById('video-modal-tag');
  const videoModalDescription = document.getElementById('video-modal-description');
  const videoModalYtLink = document.getElementById('video-modal-yt-link');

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

  function parseYouTubeEmbedUrl(rawUrl) {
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
      const startParam = startSeconds > 0 ? `&start=${startSeconds}` : '';
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0${startParam}`;
    } catch (err) {
      return null;
    }
  }

  function openVideoPlayerModal({ videoUrl, title, description, tag }) {
    const embedUrl = parseYouTubeEmbedUrl(videoUrl);
    if (!embedUrl || !videoModalOverlay || !videoPlayerIframe) return false;

    if (videoModalTitle) videoModalTitle.textContent = title || 'Session Recording';
    if (videoModalTag) videoModalTag.textContent = tag || 'Video Player';
    if (videoModalDescription) {
      const cleanDesc = (description || '').trim();
      videoModalDescription.textContent = cleanDesc || 'No description provided for this session.';
      videoModalDescription.style.opacity = cleanDesc ? '1' : '0.65';
    }
    if (videoModalYtLink) {
      videoModalYtLink.href = videoUrl;
    }

    videoPlayerIframe.src = embedUrl;
    videoModalOverlay.classList.add('open');
    videoModalOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const bodyEl = videoModalOverlay.querySelector('.video-modal-body');
    if (bodyEl) bodyEl.scrollTop = 0;
    if (videoModalCloseBtn) videoModalCloseBtn.focus();
    return true;
  }

  function closeVideoPlayerModal() {
    if (!videoModalOverlay) return;
    videoModalOverlay.classList.remove('open');
    videoModalOverlay.setAttribute('aria-hidden', 'true');
    if (videoPlayerIframe) {
      videoPlayerIframe.src = '';
    }
    const anyOtherModalOpen = [discussionsModalOverlay, notesModalOverlay, selectModalOverlay, wipModalOverlay, playlistModalOverlay]
      .some(m => m && m.classList.contains('open'));
    if (!anyOtherModalOpen) {
      document.body.style.overflow = '';
    }
  }

  if (videoModalCloseBtn) {
    videoModalCloseBtn.addEventListener('click', closeVideoPlayerModal);
  }

  if (videoModalOverlay) {
    videoModalOverlay.addEventListener('click', (e) => {
      if (e.target === videoModalOverlay) {
        closeVideoPlayerModal();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && videoModalOverlay && videoModalOverlay.classList.contains('open')) {
      closeVideoPlayerModal();
    }
  });

  window.addEventListener('hashchange', closeVideoPlayerModal);

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('a.btn-video, a.wp-thumbnail-link, .wp-episode-title a');
    if (!trigger) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    const videoUrl = trigger.getAttribute('href');
    if (!parseYouTubeEmbedUrl(videoUrl)) return;

    e.preventDefault();
    openVideoPlayerModal({
      videoUrl,
      title: trigger.getAttribute('data-video-title') || trigger.textContent.trim(),
      description: trigger.getAttribute('data-video-desc') || '',
      tag: trigger.getAttribute('data-video-tag') || 'Video Player'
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
        playlistVideosList.innerHTML = videos.map((v, idx) => `
          <button type="button" class="playlist-video-item"
            data-video-url="${escapeHTML(v.videoUrl)}"
            data-video-title="${escapeHTML(v.title)}"
            data-video-desc="${escapeHTML(v.description || '')}"
            data-video-tag="${escapeHTML((pl.name || 'Playlist') + ' • #' + (idx + 1))}">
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
              <span class="playlist-video-title">${escapeHTML(v.title)}</span>
              ${v.description ? `<span class="playlist-video-desc">${escapeHTML(v.description)}</span>` : ''}
            </div>
          </button>
        `).join('');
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
      const videoUrl = videoItemBtn.getAttribute('data-video-url');
      if (parseYouTubeEmbedUrl(videoUrl)) {
        openVideoPlayerModal({
          videoUrl,
          title: videoItemBtn.getAttribute('data-video-title') || 'Playlist Video',
          description: videoItemBtn.getAttribute('data-video-desc') || '',
          tag: videoItemBtn.getAttribute('data-video-tag') || 'Watch Party'
        });
      }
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

  /* ==========================================================================
     7a. Navbar Auto-Scroll Banner (Desktop only, only when links overflow)
     ========================================================================== */
  (function initNavAutoScroll() {
    const nav = document.getElementById('main-nav');
    if (!nav) return;

    let scrollDir = 1;        // 1 = scroll right, -1 = scroll left
    let rafId = null;
    let isScrolling = false;
    const SPEED = 0.5;        // px per animation frame (~30px/s at 60fps)
    const PAUSE_MS = 1800;    // pause at each end before reversing

    function getIsOverflowing() {
      // Only active on desktop (nav not in mobile slide-out mode)
      if (window.innerWidth <= 768) return false;
      return nav.scrollWidth > nav.clientWidth + 2;
    }

    function scrollStep() {
      if (!isScrolling) return;

      const maxScroll = nav.scrollWidth - nav.clientWidth;
      nav.scrollLeft += SPEED * scrollDir;

      // Hit right edge → pause then reverse
      if (scrollDir === 1 && nav.scrollLeft >= maxScroll - 1) {
        nav.scrollLeft = maxScroll;
        isScrolling = false;
        setTimeout(() => {
          scrollDir = -1;
          isScrolling = true;
          rafId = requestAnimationFrame(scrollStep);
        }, PAUSE_MS);
        return;
      }

      // Hit left edge → pause then reverse
      if (scrollDir === -1 && nav.scrollLeft <= 1) {
        nav.scrollLeft = 0;
        isScrolling = false;
        setTimeout(() => {
          scrollDir = 1;
          isScrolling = true;
          rafId = requestAnimationFrame(scrollStep);
        }, PAUSE_MS);
        return;
      }

      rafId = requestAnimationFrame(scrollStep);
    }

    function startScroll() {
      if (!getIsOverflowing()) return;
      if (isScrolling) return;
      isScrolling = true;
      rafId = requestAnimationFrame(scrollStep);
    }

    function stopScroll() {
      isScrolling = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    }

    // Pause on hover/focus so users can click links comfortably
    nav.addEventListener('mouseenter', stopScroll);
    nav.addEventListener('mouseleave', () => { if (getIsOverflowing()) startScroll(); });
    nav.addEventListener('focusin', stopScroll);
    nav.addEventListener('focusout', () => { if (getIsOverflowing()) startScroll(); });

    // Re-evaluate on resize
    window.addEventListener('resize', () => {
      stopScroll();
      if (getIsOverflowing()) {
        setTimeout(startScroll, 500);
      }
    });

    // Kick off after a short delay to let the page settle
    setTimeout(() => {
      if (getIsOverflowing()) startScroll();
    }, 1200);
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

  // Run OBE Initialization if on OBE Cracked page
  initOBECracked();
});
