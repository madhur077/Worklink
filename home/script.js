// =========================================
// WorkLink — Shared Frontend Logic
// =========================================

const STORAGE_KEYS = {
  savedJobs: "worklink_saved_jobs_v1",
  appliedJobs: "worklink_applied_jobs_v1",
  users: "worklink_users_v1",
  session: "worklink_session_v1",
};

const JOB_DETAILS = {
  "Delivery Assistant": {
    role: "Delivery Assistant",
    company: "Coastal Parcel & Grocery",
    type: "Part-Time",
    category: "Delivery",
    location: "Mangalore",
    hours: "4 hrs/day (Evening slot)",
    pay: "₹500 / day",
    summary:
      "Pick up and deliver local parcels and daily essentials within assigned city zones. Ideal for students looking for predictable evening earnings.",
    requirements: [
      "Valid two-wheeler license or comfortable cycling in local routes",
      "Smartphone with navigation/maps access",
      "Punctual and polite customer handoffs",
    ],
  },
  "Store Assistant": {
    role: "Store Assistant",
    company: "Campus Mart & Books",
    type: "Daily",
    category: "Retail",
    location: "Ujire",
    hours: "5 hrs/day",
    pay: "₹600 / day",
    summary:
      "Assist with shelf restocking, product labeling, billing queue support, and keeping store aisles organized during peak hours.",
    requirements: [
      "Friendly attitude and basic arithmetic accuracy",
      "Comfortable standing for multi-hour shifts",
      "No prior retail experience required",
    ],
  },
  "Event Coordinator": {
    role: "Event Coordinator",
    company: "StageCraft Live Crew",
    type: "Hourly",
    category: "Events",
    location: "Bangalore",
    hours: "Flexible (Weekend & event days)",
    pay: "₹150 / hour",
    summary:
      "Support registration desks, crowd flow, backstage coordination, and vendor check-ins at workshops, concerts, and exhibitions.",
    requirements: [
      "Clear communication and calm problem-solving",
      "Ability to work in fast-paced event venues",
      "Flexible availability on event dates",
    ],
  },
  "Evening Math Tutor": {
    role: "Evening Math Tutor",
    company: "BrightPath Learning Hub",
    type: "Part-Time",
    category: "Tutoring",
    location: "Mysore",
    hours: "3 hrs/day (5 PM – 8 PM)",
    pay: "₹450 / day",
    summary:
      "Guide high-school and undergraduate learners through core algebra, geometry, and exam problem-solving in small groups.",
    requirements: [
      "Strong command of foundational mathematics",
      "Patient explanation style and structured notes",
      "Consistent weekday evening availability",
    ],
  },
  "Weekend Barista Helper": {
    role: "Weekend Barista Helper",
    company: "Roast & Co. Cafe",
    type: "Daily",
    category: "Hospitality",
    location: "Mangalore",
    hours: "5 hrs/day (Sat – Sun)",
    pay: "₹550 / day",
    summary:
      "Prep ingredients, maintain counter cleanliness, serve orders to tables, and assist baristas during busy weekend rushes.",
    requirements: [
      "Enthusiastic hospitality mindset",
      "Attention to hygiene and quick turnaround",
      "Available on Saturdays and Sundays",
    ],
  },
  "Catalog Data Associate": {
    role: "Catalog Data Associate",
    company: "ShopGrid Operations",
    type: "Hourly",
    category: "Data Entry",
    location: "Bangalore",
    hours: "Flexible (20 hrs/week)",
    pay: "₹180 / hour",
    summary:
      "Verify product specifications, standardize category tags, and audit spreadsheet listings for accuracy before publishing.",
    requirements: [
      "Solid typing speed and attention to detail",
      "Familiarity with spreadsheets (Excel or Google Sheets)",
      "Reliable daily check-ins for quality review",
    ],
  },
};

let activeTypeFilter = "All";
let activeModalJob = null;
let selectedLoginRole = "Job Seeker";
let selectedRegisterRole = "Job Seeker";

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

function readSet(key) {
  const arr = readJSON(key, []);
  return new Set(Array.isArray(arr) ? arr : []);
}

function writeSet(key, setObj) {
  writeJSON(key, [...setObj]);
}

const savedJobs = readSet(STORAGE_KEYS.savedJobs);
const appliedJobs = readSet(STORAGE_KEYS.appliedJobs);

// Toast notification helper
let toastTimer = null;
function showMessage(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2700);
}

// =========================================
// Auth & Session Management (Login & Register)
// =========================================

function getSession() {
  return readJSON(STORAGE_KEYS.session, null);
}

function logoutUser() {
  try {
    localStorage.removeItem(STORAGE_KEYS.session);
  } catch {
    // Ignore storage errors
  }
  renderAuthNavbar();
  showMessage("You have been logged out.");
}

function renderAuthNavbar() {
  const authArea = document.getElementById("authArea");
  if (!authArea) return;

  const session = getSession();
  if (session && session.user) {
    const displayName = session.name || session.user;
    authArea.innerHTML = `
      <span class="user-pill">${displayName} · ${session.role}</span>
      <button type="button" class="logout-btn" onclick="logoutUser()">Log out</button>
    `;
  } else {
    authArea.innerHTML = `
      <a href="login.html" class="login">Log in</a>
      <a href="register.html" class="signup">Get Started ↗</a>
    `;
  }
}

function selectLoginRole(button) {
  selectedLoginRole = button.dataset.role;
  document.querySelectorAll(".role-switch .role-btn").forEach((btn) => {
    btn.classList.toggle("active", btn === button);
  });

  const subtitle = document.getElementById("loginRoleSubtitle");
  if (subtitle) {
    subtitle.innerHTML =
      selectedLoginRole === "Employer"
        ? "Signing in as <strong>Employer</strong> to manage listings and applicants."
        : "Signing in as <strong>Job Seeker</strong> to explore local part-time shifts.";
  }
}

function onLoginFormSubmit(event) {
  event.preventDefault();
  const identifier = document.getElementById("loginEmail")?.value.trim() || "";
  const password = document.getElementById("loginPassword")?.value || "";

  if (!identifier || password.length < 4) {
    showMessage("Please enter your email/phone and a password (4+ characters).");
    return;
  }

  const users = readJSON(STORAGE_KEYS.users, []);
  const matchedUser = users.find(
    (u) => u.identifier.toLowerCase() === identifier.toLowerCase()
  );

  const session = {
    name: matchedUser?.name || identifier,
    user: identifier,
    role: matchedUser?.role || selectedLoginRole,
    loggedInAt: new Date().toISOString(),
  };

  writeJSON(STORAGE_KEYS.session, session);
  renderAuthNavbar();
  showMessage(`Welcome back, ${session.name}! Redirecting to WorkLink...`);

  setTimeout(() => {
    window.location.href = "index.html";
  }, 850);
}

function selectRegisterRole(button) {
  selectedRegisterRole = button.dataset.role;
  document.querySelectorAll(".role-switch .role-btn").forEach((btn) => {
    btn.classList.toggle("active", btn === button);
  });

  const subtitle = document.getElementById("registerRoleSubtitle");
  const orgGroup = document.getElementById("employerOrgGroup");
  const catGroup = document.getElementById("seekerCategoryGroup");

  if (selectedRegisterRole === "Employer") {
    if (subtitle) {
      subtitle.innerHTML =
        "Registering as an <strong>Employer</strong> to post flexible local shifts.";
    }
    if (orgGroup) orgGroup.style.display = "block";
    if (catGroup) catGroup.style.display = "none";
  } else {
    if (subtitle) {
      subtitle.innerHTML =
        "Registering as a <strong>Job Seeker</strong> to find flexible work near you.";
    }
    if (orgGroup) orgGroup.style.display = "none";
    if (catGroup) catGroup.style.display = "block";
  }
}

function onRegisterFormSubmit(event) {
  event.preventDefault();

  const name = document.getElementById("regName")?.value.trim() || "";
  const city = document.getElementById("regCity")?.value.trim() || "";
  const company = document.getElementById("regCompany")?.value.trim() || "";
  const category = document.getElementById("regCategory")?.value || "Delivery";
  const identifier = document.getElementById("regEmail")?.value.trim() || "";
  const password = document.getElementById("regPassword")?.value || "";
  const confirmPassword = document.getElementById("regConfirmPassword")?.value || "";
  const termsChecked = Boolean(document.getElementById("regTerms")?.checked);

  if (!name || !city || !identifier) {
    showMessage("Please fill out your name, city, and email or phone.");
    return;
  }

  if (password.length < 6) {
    showMessage("Password must be at least 6 characters long.");
    return;
  }

  if (password !== confirmPassword) {
    showMessage("Passwords do not match.");
    return;
  }

  if (!termsChecked) {
    showMessage("Please accept the flexible shift guidelines to continue.");
    return;
  }

  const users = readJSON(STORAGE_KEYS.users, []);
  const newAccount = {
    name,
    city,
    role: selectedRegisterRole,
    company: selectedRegisterRole === "Employer" ? company : "",
    preferredCategory: selectedRegisterRole === "Job Seeker" ? category : "",
    identifier,
    createdAt: new Date().toISOString(),
  };

  users.push(newAccount);
  writeJSON(STORAGE_KEYS.users, users);

  const session = {
    name,
    user: identifier,
    role: selectedRegisterRole,
    city,
    loggedInAt: new Date().toISOString(),
  };
  writeJSON(STORAGE_KEYS.session, session);

  renderAuthNavbar();
  showMessage(`Account created for ${name} (${selectedRegisterRole})! Taking you home...`);

  setTimeout(() => {
    window.location.href = "index.html";
  }, 900);
}

// =========================================
// Job Cards, Search & Filters (index.html)
// =========================================

function syncCardStates() {
  const cards = document.querySelectorAll(".job-card");
  cards.forEach((card) => {
    const titleEl = card.querySelector("h3");
    const saveBtn = card.querySelector(".save-btn");
    const applyBtn = card.querySelector(".job-bottom button");
    const jobTitle = titleEl ? titleEl.textContent.trim() : "";

    if (saveBtn && jobTitle) {
      const isSaved = savedJobs.has(jobTitle);
      saveBtn.classList.toggle("saved", isSaved);
      saveBtn.textContent = isSaved ? "♥" : "♡";
      saveBtn.setAttribute("aria-pressed", String(isSaved));
      saveBtn.setAttribute(
        "aria-label",
        isSaved ? `Remove ${jobTitle} from saved jobs` : `Save ${jobTitle} job`
      );
    }

    if (applyBtn && jobTitle) {
      const isApplied = appliedJobs.has(jobTitle);
      applyBtn.textContent = isApplied ? "Applied ✓" : "View Job ↗";
    }
  });
}

function updateJobVisibility({ scrollToJobs = false } = {}) {
  const keywordInput = document.getElementById("jobSearch");
  const locationInput = document.getElementById("locationSearch");
  const messageEl = document.getElementById("searchMessage");

  const cards = document.querySelectorAll(".job-card");
  if (!cards.length) return;

  const keyword = keywordInput ? keywordInput.value.toLowerCase().trim() : "";
  const location = locationInput ? locationInput.value.toLowerCase().trim() : "";

  let visibleCount = 0;

  cards.forEach((card) => {
    const cardType = card.dataset.type || "";
    const cardText = card.textContent.toLowerCase();

    const matchesType = activeTypeFilter === "All" || cardType === activeTypeFilter;
    const matchesKeyword = !keyword || cardText.includes(keyword);
    const matchesLocation = !location || cardText.includes(location);

    const show = matchesType && matchesKeyword && matchesLocation;
    card.style.display = show ? "flex" : "none";
    if (show) visibleCount += 1;
  });

  if (messageEl) {
    if (visibleCount === 0) {
      messageEl.textContent =
        "No matching jobs found. Try clearing a filter or searching another city or role.";
    } else {
      const filterLabel =
        activeTypeFilter === "All" ? "all types" : activeTypeFilter.toLowerCase();
      messageEl.textContent = `Showing ${visibleCount} job(s) (${filterLabel}) • ${savedJobs.size} saved • ${appliedJobs.size} applied.`;
    }
  }

  if (scrollToJobs) {
    const jobsSection = document.getElementById("jobs");
    if (jobsSection) {
      jobsSection.scrollIntoView({ behavior: "smooth" });
    }
  }
}

function searchJobs() {
  updateJobVisibility({ scrollToJobs: true });
}

function quickSearch(category) {
  const jobInput = document.getElementById("jobSearch");
  const locInput = document.getElementById("locationSearch");
  if (jobInput) jobInput.value = category;
  if (locInput) locInput.value = "";
  updateJobVisibility({ scrollToJobs: true });
}

function filterJobs(type, button) {
  activeTypeFilter = type;

  document.querySelectorAll(".filter").forEach((btn) => {
    btn.classList.remove("active");
  });
  if (button) {
    button.classList.add("active");
  }

  updateJobVisibility({ scrollToJobs: false });
}

function clearSearch() {
  const jobInput = document.getElementById("jobSearch");
  const locInput = document.getElementById("locationSearch");
  if (jobInput) jobInput.value = "";
  if (locInput) locInput.value = "";

  activeTypeFilter = "All";
  document.querySelectorAll(".filter").forEach((btn, idx) => {
    btn.classList.toggle("active", idx === 0);
  });

  updateJobVisibility({ scrollToJobs: false });
  showMessage("Filters reset — showing available jobs.");
}

function saveJob(button) {
  const card = button.closest(".job-card");
  const titleEl = card ? card.querySelector("h3") : null;
  const jobTitle = titleEl ? titleEl.textContent.trim() : "Job";

  if (savedJobs.has(jobTitle)) {
    savedJobs.delete(jobTitle);
    showMessage(`Removed "${jobTitle}" from saved jobs.`);
  } else {
    savedJobs.add(jobTitle);
    showMessage(`Saved "${jobTitle}" (${savedJobs.size} total saved).`);
  }

  writeSet(STORAGE_KEYS.savedJobs, savedJobs);
  syncCardStates();
  updateJobVisibility({ scrollToJobs: false });
}

// =========================================
// Job Details & Application Modal
// =========================================

function ensureModalExists() {
  if (document.getElementById("jobModal")) return;

  const style = document.createElement("style");
  style.id = "worklink-modal-styles";
  style.textContent = `
    .wl-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 200;
      background: rgba(4, 7, 13, 0.78);
      backdrop-filter: blur(8px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .wl-modal-backdrop.open {
      display: flex;
    }
    .wl-modal {
      width: min(100%, 540px);
      background: #0f1624;
      color: #f8fafc;
      border: 1px solid rgba(163, 230, 53, 0.35);
      border-radius: 22px;
      padding: 28px;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.75);
    }
    .wl-modal-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
    }
    .wl-modal-badge {
      display: inline-block;
      font-size: 0.7rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #a3e635;
      background: rgba(163, 230, 53, 0.12);
      padding: 5px 11px;
      border-radius: 999px;
    }
    .wl-modal-close {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: rgba(255, 255, 255, 0.05);
      color: #f8fafc;
      font-size: 1.1rem;
      display: grid;
      place-items: center;
    }
    .wl-modal-close:hover {
      border-color: #a3e635;
      color: #a3e635;
    }
    .wl-modal h2 {
      margin: 12px 0 4px;
      font-size: 1.5rem;
      letter-spacing: -0.02em;
    }
    .wl-modal-company {
      color: #94a3b8;
      font-size: 0.9rem;
    }
    .wl-modal-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin: 18px 0;
      padding: 12px 14px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(148, 163, 184, 0.16);
      font-size: 0.85rem;
      color: #e2e8f0;
    }
    .wl-modal-meta strong {
      color: #fbbf24;
    }
    .wl-modal-summary {
      color: #cbd5e1;
      font-size: 0.92rem;
      line-height: 1.65;
      margin-bottom: 16px;
    }
    .wl-modal-reqs {
      margin: 0 0 22px 18px;
      color: #94a3b8;
      font-size: 0.86rem;
      line-height: 1.6;
    }
    .wl-modal-reqs li {
      margin-bottom: 6px;
    }
    .wl-modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .wl-btn-secondary {
      border: 1px solid rgba(148, 163, 184, 0.25);
      background: transparent;
      color: #e2e8f0;
      padding: 11px 18px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 0.86rem;
    }
    .wl-btn-primary {
      border: none;
      background: #a3e635;
      color: #090d16;
      padding: 11px 20px;
      border-radius: 10px;
      font-weight: 800;
      font-size: 0.86rem;
    }
    .wl-btn-primary:hover {
      background: #bef264;
    }
    .wl-btn-applied {
      background: rgba(163, 230, 53, 0.18);
      color: #a3e635;
      border: 1px solid rgba(163, 230, 53, 0.45);
    }
  `;
  document.head.appendChild(style);

  const backdrop = document.createElement("div");
  backdrop.id = "jobModal";
  backdrop.className = "wl-modal-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "wlModalTitle");

  backdrop.innerHTML = `
    <div class="wl-modal">
      <div class="wl-modal-top">
        <span id="wlModalBadge" class="wl-modal-badge">PART-TIME</span>
        <button type="button" id="wlModalClose" class="wl-modal-close" aria-label="Close job details">✕</button>
      </div>
      <h2 id="wlModalTitle"></h2>
      <p id="wlModalCompany" class="wl-modal-company"></p>
      <div class="wl-modal-meta">
        <span id="wlModalLocation"></span>
        <span id="wlModalHours"></span>
        <span>Pay: <strong id="wlModalPay"></strong></span>
      </div>
      <p id="wlModalSummary" class="wl-modal-summary"></p>
      <ul id="wlModalReqs" class="wl-modal-reqs"></ul>
      <div class="wl-modal-actions">
        <button type="button" id="wlModalDismiss" class="wl-btn-secondary">Close</button>
        <button type="button" id="wlModalApply" class="wl-btn-primary">Apply Now →</button>
      </div>
    </div>
  `;

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeJobModal();
  });

  document.body.appendChild(backdrop);

  document.getElementById("wlModalClose").addEventListener("click", closeJobModal);
  document.getElementById("wlModalDismiss").addEventListener("click", closeJobModal);
  document.getElementById("wlModalApply").addEventListener("click", () => {
    if (!activeModalJob) return;
    if (!appliedJobs.has(activeModalJob)) {
      appliedJobs.add(activeModalJob);
      writeSet(STORAGE_KEYS.appliedJobs, appliedJobs);
      showMessage(`Application submitted for "${activeModalJob}"!`);
    } else {
      showMessage(`You already applied to "${activeModalJob}".`);
    }
    syncCardStates();
    updateJobVisibility({ scrollToJobs: false });
    refreshModalApplyButton();
  });
}

function refreshModalApplyButton() {
  const applyBtn = document.getElementById("wlModalApply");
  if (!applyBtn || !activeModalJob) return;
  const isApplied = appliedJobs.has(activeModalJob);
  applyBtn.textContent = isApplied ? "Applied ✓" : "Apply Now →";
  applyBtn.classList.toggle("wl-btn-applied", isApplied);
}

function applyJob(jobName) {
  ensureModalExists();
  activeModalJob = jobName;

  const fallbackCard = [...document.querySelectorAll(".job-card")].find((card) => {
    const h3 = card.querySelector("h3");
    return h3 && h3.textContent.trim() === jobName;
  });

  const info = JOB_DETAILS[jobName] || {
    role: jobName,
    company: fallbackCard?.querySelector(".company")?.textContent.trim() || "Local Employer",
    type: fallbackCard?.dataset.type || "Flexible",
    location: fallbackCard?.querySelector(".job-info span")?.textContent.trim() || "Local Area",
    hours: "Flexible schedule",
    pay: fallbackCard?.querySelector(".job-bottom strong")?.textContent.trim() || "Competitive",
    summary:
      "Flexible local opportunity matched to your availability. Connect with the employer once backend applications are enabled.",
    requirements: [
      "Reliable attendance for scheduled shifts",
      "Clear communication with the hiring team",
    ],
  };

  document.getElementById("wlModalBadge").textContent = info.type.toUpperCase();
  document.getElementById("wlModalTitle").textContent = info.role;
  document.getElementById("wlModalCompany").textContent = info.company;
  document.getElementById("wlModalLocation").textContent = info.location.startsWith("📍")
    ? info.location
    : `📍 ${info.location}`;
  document.getElementById("wlModalHours").textContent = info.hours.startsWith("◷")
    ? info.hours
    : `◷ ${info.hours}`;
  document.getElementById("wlModalPay").textContent = info.pay;
  document.getElementById("wlModalSummary").textContent = info.summary;

  const reqList = document.getElementById("wlModalReqs");
  reqList.innerHTML = info.requirements.map((item) => `<li>${item}</li>`).join("");

  refreshModalApplyButton();

  const modal = document.getElementById("jobModal");
  modal.classList.add("open");
  document.getElementById("wlModalClose").focus();
}

function closeJobModal() {
  const modal = document.getElementById("jobModal");
  if (modal) modal.classList.remove("open");
  activeModalJob = null;
}

document.addEventListener("DOMContentLoaded", () => {
  renderAuthNavbar();
  ensureModalExists();
  syncCardStates();
  updateJobVisibility({ scrollToJobs: false });

  const jobInput = document.getElementById("jobSearch");
  const locInput = document.getElementById("locationSearch");

  const onType = () => updateJobVisibility({ scrollToJobs: false });
  const onEnter = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      searchJobs();
    }
  };

  if (jobInput) {
    jobInput.addEventListener("input", onType);
    jobInput.addEventListener("keydown", onEnter);
  }
  if (locInput) {
    locInput.addEventListener("input", onType);
    locInput.addEventListener("keydown", onEnter);
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeJobModal();
  });
});