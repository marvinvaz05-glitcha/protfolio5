/* ==========================================================================
   Le Petit Bistro — script.js
   Vanilla JavaScript frontend for the restaurant booking system.
   Features: menu rendering/filtering/search, reservation flow with live
   availability checking, booking confirmation modal, contact/newsletter forms,
   dark/light mode, toast notifications, and a full embedded admin dashboard.
   All booking reads/writes go through the Express REST API (no localStorage
   is used as the reservation database).
   ========================================================================== */
"use strict";

const API_BASE = ""; // Same-origin API (Express serves frontend + API)
const ADMIN_TOKEN_KEY = "lpb_admin_token";

/* --------------------------------------------------------------------------
   1. MENU DATA (local array — could be replaced by /api/menu endpoint)
   -------------------------------------------------------------------------- */
const MENU_ITEMS = [
  { id: 1, name: "Truffle Arancini", category: "starters", price: 14, description: "Crispy risotto balls with black truffle, parmesan, and herb aioli.", image: "https://images.unsplash.com/photo-1601051134830-291026722991?auto=format&fit=crop&w=600&q=80" },
  { id: 2, name: "Beef Tartare", category: "starters", price: 18, description: "Hand-cut prime beef, capers, shallots, quail yolk, and toasted sourdough.", image: "https://images.unsplash.com/photo-1582219422910-93f1b8a44e03?auto=format&fit=crop&w=600&q=80" },
  { id: 3, name: "Roasted Duck Breast", category: "main", price: 34, description: "Cherry-glazed duck with sweet potato purée, seasonal greens, and red wine jus.", image: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=600&q=80" },
  { id: 4, name: "Pan-Seared Salmon", category: "main", price: 32, description: "Atlantic salmon with lemon beurre blanc, asparagus, and baby potatoes.", image: "https://images.unsplash.com/photo-1467003909585-2f8a7270028d?auto=format&fit=crop&w=600&q=80" },
  { id: 5, name: "Wild Mushroom Risotto", category: "main", price: 26, description: "Carnaroli rice, wild mushrooms, truffle oil, and aged parmesan.", image: "https://images.unsplash.com/photo-1477059972312-c0237738a2b3?auto=format&fit=crop&w=600&q=80" },
  { id: 6, name: "Chocolate Fondant", category: "desserts", price: 12, description: "Warm chocolate center with vanilla bean ice cream and raspberry coulis.", image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80" },
  { id: 7, name: "Crème Brûlée", category: "desserts", price: 10, description: "Classic vanilla custard with caramelized sugar crust.", image: "https://images.unsplash.com/photo-1552517287-d11657202084?auto=format&fit=crop&w=600&q=80" },
  { id: 8, name: "Signature Cocktail", category: "beverages", price: 13, description: "House-made gin cocktail with elderflower, lemon, and prosecco.", image: "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=600&q=80" },
  { id: 9, name: "Chef's Tasting Menu", category: "special", price: 65, description: "Five-course chef's selection with wine pairings. 48-hour notice required.", image: "https://images.unsplash.com/photo-1544035201-7d57d62bc60e?auto=format&fit=crop&w=600&q=80" },
];

const CATEGORY_LABELS = {
  starters: "Starters",
  main: "Main Course",
  desserts: "Desserts",
  beverages: "Beverages",
  special: "Chef's Specials",
  all: "All",
};

/* --------------------------------------------------------------------------
   2. INIT & GLOBAL STATE
   -------------------------------------------------------------------------- */
let currentFilter = "all";
let currentSearch = "";
let adminToken = localStorage.getItem(ADMIN_TOKEN_KEY) || null;
let currentReservation = null; // holds the latest booking for the modal

document.addEventListener("DOMContentLoaded", () => {
  initPreloader();
  initTheme();
  initMobileNav();
  initSmoothScroll();
  initReveal();
  initBackToTop();

  // Page-specific init
  renderMenu();
  initMenuFilters();
  initReservationForm();
  initContactForm();
  initNewsletterForm();
  initBookingModal();
  initAdmin();
  initYear();

  // Close modals when clicking backdrop
  document.querySelectorAll(".modal-backdrop").forEach((el) => {
    el.addEventListener("click", (e) => { if (e.target === el) closeModal(el); });
  });
});

/* --------------------------------------------------------------------------
   3. PRELOADER
   -------------------------------------------------------------------------- */
function initPreloader() {
  const preloader = $("#preloader");
  window.addEventListener("load", () => {
    setTimeout(() => preloader.classList.add("done"), 500);
  });
  setTimeout(() => preloader.classList.add("done"), 2500); // safety fallback
}

/* --------------------------------------------------------------------------
   4. THEME TOGGLE
   -------------------------------------------------------------------------- */
function initTheme() {
  const btn = $("#themeToggle");
  const icon = $("#themeIcon");
  const saved = localStorage.getItem("lpb_theme");
  if (saved) {
    document.body.setAttribute("data-theme", saved);
    updateThemeIcon(saved);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    document.body.setAttribute("data-theme", "dark");
    updateThemeIcon("dark");
  }

  btn.addEventListener("click", () => {
    const isDark = document.body.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    document.body.setAttribute("data-theme", next);
    localStorage.setItem("lpb_theme", next);
    updateThemeIcon(next);
    showToast(next === "dark" ? "Dark mode enabled" : "Light mode enabled");
  });
}

function updateThemeIcon(theme) {
  const icon = $("#themeIcon");
  if (theme === "dark") {
    icon.innerHTML = '<circle cx="12" cy="12" r="4"/><path d="M2 12h2M20 12h2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41M12 2v2M12 20v2"/>';
  } else {
    icon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
  }
}

/* --------------------------------------------------------------------------
   5. MOBILE NAVIGATION
   -------------------------------------------------------------------------- */
function initMobileNav() {
  const toggle = $("#navToggle");
  const links = $("#navLinks");
  const navLinks = $$(".nav-link");

  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("mobile-open");
    toggle.setAttribute("aria-expanded", open);
  });

  navLinks.forEach((a) => a.addEventListener("click", () => links.classList.remove("mobile-open")));

  // Desktop book button scroll
  const bookBtn = $(".nav-book");
  if (bookBtn) bookBtn.addEventListener("click", (e) => {
    e.preventDefault();
    document.getElementById("reservation").scrollIntoView({ behavior: "smooth" });
    links.classList.remove("mobile-open");
  });
}

/* --------------------------------------------------------------------------
   6. MENU RENDERING + FILTER + SEARCH
   -------------------------------------------------------------------------- */
function renderMenu() {
  const grid = $("#menuGrid");
  const countEl = $("#menuCount");
  const lower = currentSearch.toLowerCase();

  const filtered = MENU_ITEMS.filter((item) =>
    (currentFilter === "all" || item.category === currentFilter) &&
    (item.name.toLowerCase().includes(lower) || item.description.toLowerCase().includes(lower))
  );

  countEl.textContent = filtered.length === MENU_ITEMS.length
    ? `Showing all ${filtered.length} dishes`
    : `Showing ${filtered.length} of ${MENU_ITEMS.length} dishes`;

  grid.innerHTML = filtered.map((item) => `
    <div class="menu-card reveal">
      <div class="menu-card-img">
        <img src="${item.image}" alt="${item.name}" loading="lazy" />
      </div>
      <div class="menu-card-body">
        <span class="menu-cat">${CATEGORY_LABELS[item.category]}</span>
        <h3 class="menu-name">${escapeHtml(item.name)}</h3>
        <p class="menu-desc">${escapeHtml(item.description)}</p>
        <div class="menu-price">$${item.price.toFixed(2)}</div>
      </div>
    </div>
  `).join("");

  // Re-observe new cards for reveal animation
  $$("#menuGrid .menu-card").forEach((el) => observeReveal(el));
}

function initMenuFilters() {
  $$(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.category;
      renderMenu();
    });
  });

  const searchInput = $("#menuSearch");
  searchInput.addEventListener("input", (e) => {
    currentSearch = e.target.value.trim();
    renderMenu();
  });
}

/* --------------------------------------------------------------------------
   7. RESERVATION FORM
   -------------------------------------------------------------------------- */
function initReservationForm() {
  const form = $("#reservationForm");
  const dateInput = $("#resDate");
  const timeSelect = $("#resTime");
  const guestsSelect = $("#resGuests");
  const submitBtn = $("#resSubmitBtn");

  // Set min date to today, max to 30 days ahead
  const today = new Date().toISOString().split("T")[0];
  const maxDate = new Date(Date.now() + 30 * 86400000).toISOString().split("T")[0];
  dateInput.min = today;
  dateInput.max = maxDate;
  dateInput.value = today;

  // Time slots (populated dynamically from API on date change)
  let timeSlots = [];

  function loadTimeSlots() {
    fetch(`${API_BASE}/api/time-slots`)
      .then((r) => r.json())
      .then((data) => {
        timeSlots = data.time_slots || [];
        populateTimeSelect();
      })
      .catch(() => {
        // Fallback static slots
        timeSlots = [
          { start_time: "12:00", end_time: "15:00" },
          { start_time: "18:00", end_time: "22:00" },
        ];
        populateTimeSelect();
      });
  }

  function populateTimeSelect() {
    const date = dateInput.value;
    timeSelect.innerHTML = '<option value="">Select time</option>';

    // Generate 30-minute slots within active windows
    timeSlots.forEach((slot) => {
      const start = slot.start_time.split(":").map(Number);
      const end = slot.end_time.split(":").map(Number);
      let t = new Date(0, 0, 0, start[0], start[1]);
      const endTime = new Date(0, 0, 0, end[0], end[1]);

      while (t < endTime) {
        const hh = String(t.getHours()).padStart(2, "0");
        const mm = String(t.getMinutes()).padStart(2, "0");
        const option = document.createElement("option");
        option.value = `${hh}:${mm}`;
        option.textContent = `${hh}:${mm}`;
        timeSelect.appendChild(option);
        t = new Date(t.getTime() + 30 * 60000);
      }
    });
  }

  dateInput.addEventListener("change", populateTimeSelect);
  loadTimeSlots();

  // Form validation + submit
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validateReservationForm()) return;

    const payload = {
      customer_name: $("#resName").value.trim(),
      customer_email: $("#resEmail").value.trim(),
      customer_phone: $("#resPhone").value.trim(),
      reservation_date: dateInput.value,
      reservation_time: timeSelect.value,
      number_of_guests: parseInt(guestsSelect.value, 10),
      special_requests: $("#resSpecial").value.trim(),
    };

    setLoading(submitBtn, true);

    try {
      // 1. Check availability first
      const availResp = await fetch(`${API_BASE}/api/reservations/availability?date=${payload.reservation_date}&time=${payload.reservation_time}&guests=${payload.number_of_guests}`);
      const availData = await availResp.json();

      if (!availData.available_tables || availData.available_tables.length === 0) {
        showToast("No tables available for this date, time, and party size.", "error");
        setLoading(submitBtn, false);
        return;
      }

      // 2. Create reservation (server assigns best-fit table automatically)
      const createResp = await fetch(`${API_BASE}/api/reservations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const createData = await createResp.json();

      if (!createResp.ok) {
        showToast(createData.error || "Failed to create reservation", "error");
        setLoading(submitBtn, false);
        return;
      }

      currentReservation = createData.reservation;
      setLoading(submitBtn, false);
      showBookingModal(currentReservation);
      form.reset();
      dateInput.value = today;
      timeSelect.innerHTML = '<option value="">Select time</option>';
    } catch (err) {
      console.error(err);
      showToast("Something went wrong. Please try again.", "error");
      setLoading(submitBtn, false);
    }
  });
}

function validateReservationForm() {
  const fields = {
    resName: { val: $("#resName").value.trim(), rule: (v) => v.length >= 2, msg: "Please enter your full name." },
    resEmail: { val: $("#resEmail").value.trim(), rule: isValidEmail, msg: "Please enter a valid email." },
    resPhone: { val: $("#resPhone").value.trim(), rule: (v) => v.length >= 7, msg: "Please enter a valid phone number." },
    resDate: { val: $("#resDate").value, rule: (v) => !!v, msg: "Please select a date." },
    resTime: { val: $("#resTime").value, rule: (v) => !!v, msg: "Please select a time." },
    resGuests: { val: $("#resGuests").value, rule: (v) => parseInt(v, 10) >= 1, msg: "Please select guest count." },
  };

  let valid = true;
  Object.entries(fields).forEach(([id, { val, rule, msg }]) => {
    const input = $("#" + id);
    const err = $("#err" + id.charAt(2).toUpperCase() + id.slice(3));
    const ok = rule(val);
    input.classList.toggle("invalid", !ok);
    err.textContent = ok ? "" : msg;
    if (!ok) valid = false;
  });
  return valid;
}

/* --------------------------------------------------------------------------
   8. BOOKING CONFIRMATION MODAL
   -------------------------------------------------------------------------- */
function initBookingModal() {
  const modal = $("#bookingModal");
  const closeBtn = $("#bookingCloseBtn");
  const doneBtn = $("#bookingDoneBtn");
  const cancelBtn = $("#bookingCancelBtn");

  closeBtn.addEventListener("click", () => closeModal(modal));
  doneBtn.addEventListener("click", () => closeModal(modal));

  cancelBtn.addEventListener("click", async () => {
    if (!currentReservation) return;
    if (!confirm("Are you sure you want to cancel this reservation?")) return;

    try {
      const resp = await fetch(`${API_BASE}/api/reservations/${currentReservation.id}`, {
        method: "DELETE",
      });
      const data = await resp.json();

      if (resp.ok) {
        showToast("Reservation cancelled successfully");
        closeModal(modal);
        currentReservation = null;
        // Refresh admin if open
        if ($("#adminDashboard").classList.contains("hidden") === false) {
          const section = document.querySelector(".admin-section.active");
          if (section.id === "adminReservationsSection") loadAdminReservations();
          if (section.id === "adminDashboardSection") loadAdminStats();
        }
      } else {
        showToast(data.error || "Failed to cancel", "error");
      }
    } catch (err) {
      showToast("Failed to cancel reservation", "error");
    }
  });
}

function showBookingModal(res) {
  const modal = $("#bookingModal");
  $("#bookingId").textContent = res.reservation_id;
  $("#bookingName").textContent = res.customer_name;
  $("#bookingDate").textContent = res.reservation_date;
  $("#bookingTime").textContent = res.reservation_time;
  $("#bookingGuests").textContent = res.number_of_guests;
  $("#bookingTable").textContent = `Table ${res.table_number}`;
  $("#bookingStatus").textContent = res.status;
  openModal(modal);
}

/* --------------------------------------------------------------------------
   9. CONTACT FORM
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = $("#contactForm");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let valid = true;

    const name = $("#ctName").value.trim();
    const email = $("#ctEmail").value.trim();
    const msg = $("#ctMessage").value.trim();

    [$("#ctName"), $("#ctEmail"), $("#ctMessage")].forEach((f) => f.classList.remove("invalid"));
    [$("#errCtName"), $("#errCtEmail"), $("#errCtMessage")].forEach((f) => (f.textContent = ""));

    if (name.length < 2) { showFieldError($("#ctName"), $("#errCtName"), "Please enter your name."); valid = false; }
    if (!isValidEmail(email)) { showFieldError($("#ctEmail"), $("#errCtEmail"), "Please enter a valid email."); valid = false; }
    if (msg.length < 5) { showFieldError($("#ctMessage"), $("#errCtMessage"), "Please write a message."); valid = false; }

    if (!valid) { showToast("Please fix the highlighted fields", "error"); return; }

    showToast("Message sent! We'll get back to you soon.");
    form.reset();
  });
}

/* --------------------------------------------------------------------------
   10. NEWSLETTER FORM
   -------------------------------------------------------------------------- */
function initNewsletterForm() {
  const form = $("#newsletterForm");
  const input = $("#newsletterEmail");
  const msg = $("#newsletterMsg");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isValidEmail(input.value.trim())) {
      msg.textContent = "Please enter a valid email.";
      showToast("That email doesn't look right", "error");
      return;
    }
    msg.textContent = "Thanks for subscribing!";
    msg.style.color = "var(--brand)";
    showToast("Subscribed successfully!");
    form.reset();
  });
}

/* --------------------------------------------------------------------------
   11. TOAST NOTIFICATIONS
   -------------------------------------------------------------------------- */
function showToast(message, type = "success") {
  const container = $("#toastContainer");
  const toast = document.createElement("div");
  toast.className = "toast" + (type === "error" ? " error" : "");
  toast.innerHTML = `<span class="t-icon">${type === "error" ? "!" : "✓"}</span><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  btn.textContent = loading ? "Processing…" : (btn.dataset.originalText || "Check Availability & Reserve");
  if (!loading && !btn.dataset.originalText) btn.dataset.originalText = btn.textContent;
}

/* --------------------------------------------------------------------------
   12. UTILITIES
   -------------------------------------------------------------------------- */
function $(sel) { return document.querySelector(sel); }
function $$(sel) { return [...document.querySelectorAll(sel)]; }
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email); }
function escapeHtml(text) {
  if (!text) return "";
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
function showFieldError(input, errEl, msg) {
  input.classList.add("invalid");
  errEl.textContent = msg;
}

function openModal(modal) {
  modal.classList.remove("hidden");
  requestAnimationFrame(() => modal.classList.add("open"));
  document.body.classList.add("no-scroll");
}
function closeModal(modal) {
  modal.classList.remove("open");
  setTimeout(() => modal.classList.add("hidden"), 300);
  document.body.classList.remove("no-scroll");
}

/* --------------------------------------------------------------------------
   13. SMOOTH SCROLL + REVEAL + BACK TO TOP
   -------------------------------------------------------------------------- */
function initSmoothScroll() {
  $$('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const target = document.querySelector(anchor.getAttribute("href"));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });
}

function initReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("visible");
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });

  $$(".reveal").forEach((el) => observer.observe(el));
}
function observeReveal(el) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visible"); observer.unobserve(e.target); } });
  }, { threshold: 0.12 });
  observer.observe(el);
}

function initBackToTop() {
  const btn = document.createElement("button");
  btn.className = "btn btn-primary back-top hidden";
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="18 6 12 12 6 6"/></svg>';
  btn.setAttribute("aria-label", "Back to top");
  document.body.appendChild(btn);

  window.addEventListener("scroll", () => {
    btn.classList.toggle("hidden", window.scrollY < 400);
  });
  btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

function initYear() {
  $("#year").textContent = new Date().getFullYear();
}

/* --------------------------------------------------------------------------
   14. ADMIN DASHBOARD
   -------------------------------------------------------------------------- */
function initAdmin() {
  const adminLink = document.querySelector('a[href="#admin"]');
  const loginModal = $("#adminLoginModal");
  const dashboard = $("#adminDashboard");
  const loginForm = $("#adminLoginForm");
  const logoutBtn = $("#adminLogoutBtn");
  const navItems = $$(".admin-nav-item");
  const sections = $$(".admin-section");

  // Open login from footer
  if (adminLink) {
    adminLink.addEventListener("click", (e) => {
      e.preventDefault();
      if (adminToken) {
        openDashboard();
      } else {
        openModal(loginModal);
      }
    });
  }

  // Login
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("#adminEmail").value.trim();
    const password = $("#adminPassword").value;

    [$("#adminEmail"), $("#adminPassword")].forEach((f) => f.classList.remove("invalid"));
    [$("#errAdminEmail"), $("#errAdminPassword")].forEach((f) => (f.textContent = ""));

    try {
      const resp = await fetch(`${API_BASE}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await resp.json();

      if (resp.ok) {
        adminToken = data.token;
        localStorage.setItem(ADMIN_TOKEN_KEY, adminToken);
        closeModal(loginModal);
        loginForm.reset();
        openDashboard();
        showToast("Welcome back");
      } else {
        showFieldError($("#adminEmail"), $("#errAdminEmail"), data.error || "Invalid credentials");
        showFieldError($("#adminPassword"), $("#errAdminPassword"), data.error || "Invalid credentials");
        showToast(data.error || "Login failed", "error");
      }
    } catch (err) {
      showToast("Login failed", "error");
    }
  });

  // Logout
  logoutBtn.addEventListener("click", () => {
    adminToken = null;
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    dashboard.classList.add("hidden");
    document.body.classList.remove("no-scroll-admin");
    showToast("Logged out");
  });

  // Nav switching
  navItems.forEach((item) => {
    item.addEventListener("click", () => {
      navItems.forEach((i) => i.classList.remove("active"));
      item.classList.add("active");
      const section = item.dataset.section;
      sections.forEach((s) => s.classList.toggle("hidden", s.id !== "admin" + section.charAt(0).toUpperCase() + section.slice(1) + "Section"));

      // Load data for section
      if (section === "dashboard") loadAdminStats();
      if (section === "reservations") loadAdminReservations();
      if (section === "tables") loadAdminTables();
      if (section === "timeslots") loadAdminTimeSlots();
      if (section === "settings") loadAdminSettings();
    });
  });

  // Reservation filters
  $("#adminResSearch").addEventListener("input", loadAdminReservations);
  $("#adminResStatusFilter").addEventListener("change", loadAdminReservations);
  $("#adminResDateFilter").addEventListener("change", loadAdminReservations);

  // Table actions (delegated)
  $("#adminTablesBody").addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const id = btn.dataset.id;

    if (btn.classList.contains("btn-delete-table")) {
      if (!confirm("Delete this table?")) return;
      await apiRequest(`/api/admin/tables/${id}`, "DELETE", null, true);
      loadAdminTables();
    } else if (btn.classList.contains("btn-edit-table")) {
      const row = btn.closest("tr");
      const capacity = prompt("New capacity:", row.children[1].textContent);
      const status = prompt("Status (available/reserved/unavailable):", row.children[2].textContent);
      if (capacity !== null || status !== null) {
        await apiRequest(`/api/admin/tables/${id}`, "PUT", { capacity, status }, true);
        loadAdminTables();
      }
    }
  });

  $("#adminTimeSlotsBody").addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const id = btn.dataset.id;

    if (btn.classList.contains("btn-delete-slot")) {
      if (!confirm("Delete this time slot?")) return;
      await apiRequest(`/api/admin/time-slots/${id}`, "DELETE", null, true);
      loadAdminTimeSlots();
    } else if (btn.classList.contains("btn-toggle-slot")) {
      const active = btn.dataset.active === "1";
      await apiRequest(`/api/admin/time-slots/${id}`, "PUT", { is_active: active ? 0 : 1 }, true);
      loadAdminTimeSlots();
    }
  });

  // Add table
  $("#adminAddTableBtn").addEventListener("click", async () => {
    const num = prompt("Table number (e.g., T9):");
    const cap = prompt("Capacity (e.g., 4):");
    if (!num || !cap) return;
    await apiRequest("/api/admin/tables", "POST", { table_number: num, capacity: parseInt(cap, 10) }, true);
    loadAdminTables();
  });

  // Add time slot
  $("#adminAddSlotBtn").addEventListener("click", async () => {
    const start = prompt("Start time (HH:MM):");
    const end = prompt("End time (HH:MM):");
    if (!start || !end) return;
    await apiRequest("/api/admin/time-slots", "POST", { start_time: start, end_time: end, is_active: 1 }, true);
    loadAdminTimeSlots();
  });

  // Settings form
  $("#adminSettingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = {
      opening_time: $("#settingOpen").value,
      closing_time: $("#settingClose").value,
      reservation_duration: parseInt($("#settingDuration").value, 10),
      max_party_size: parseInt($("#settingMaxParty").value, 10),
      advance_booking_days: parseInt($("#settingAdvance").value, 10),
      min_advance_hours: parseInt($("#settingMinAdvance").value, 10),
      buffer_between_bookings: parseInt($("#settingBuffer").value, 10),
    };
    await apiRequest("/api/admin/settings", "PUT", body, true);
    showToast("Settings saved");
  });
}

function openDashboard() {
  $("#adminDashboard").classList.remove("hidden");
  document.body.classList.add("no-scroll-admin");
  loadAdminStats();
  $$(".admin-nav-item")[0].click();
}

/* ---------- Admin: API helper ---------- */
async function apiRequest(path, method = "GET", body = null, auth = false) {
  const headers = { "Content-Type": "application/json" };
  if (auth && adminToken) headers["Authorization"] = "Bearer " + adminToken;

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const resp = await fetch(`${API_BASE}${path}`, opts);
  return resp;
}

/* ---------- Admin: load data ---------- */
async function loadAdminStats() {
  try {
    const resp = await apiRequest("/api/admin/stats", "GET", null, true);
    const data = await resp.json();
    if (resp.ok) {
      $("#statTotal").textContent = data.stats.total_reservations;
      $("#statToday").textContent = data.stats.today_reservations;
      $("#statPending").textContent = data.stats.pending_reservations;
      $("#statAvailable").textContent = data.stats.available_tables;
    }
  } catch (e) { console.error(e); }
}

async function loadAdminReservations() {
  try {
    const search = $("#adminResSearch").value;
    const status = $("#adminResStatusFilter").value;
    const date = $("#adminResDateFilter").value;

    let url = "/api/admin/reservations?";
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (status) url += `&status=${status}`;
    if (date) url += `&date=${date}`;

    const resp = await apiRequest(url, "GET", null, true);
    const data = await resp.json();
    if (!resp.ok) return;

    const tbody = $("#adminReservationsBody");
    tbody.innerHTML = data.reservations.map((r) => `
      <tr>
        <td><strong>${r.reservation_id}</strong></td>
        <td>${escapeHtml(r.customer_name)}</td>
        <td>${escapeHtml(r.customer_email)}</td>
        <td>${escapeHtml(r.customer_phone)}</td>
        <td>${r.reservation_date}</td>
        <td>${r.reservation_time}</td>
        <td>${r.number_of_guests}</td>
        <td>Table ${r.table_number}</td>
        <td><span class="status-badge status-${r.status}">${r.status}</span></td>
        <td>
          <button class="btn-res-status" data-id="${r.id}" data-status="${r.status === 'cancelled' ? 'confirmed' : 'cancelled'}">
            ${r.status === 'cancelled' ? 'Restore' : 'Cancel'}
          </button>
        </td>
      </tr>
    `).join("");

    // Status change delegation
    tbody.addEventListener("click", async (e) => {
      const btn = e.target.closest(".btn-res-status");
      if (!btn) return;
      const id = btn.dataset.id;
      const newStatus = btn.dataset.status;
      await apiRequest(`/api/admin/reservations/${id}/status`, "PUT", { status: newStatus }, true);
      loadAdminReservations();
      loadAdminStats();
    });
  } catch (e) { console.error(e); }
}

async function loadAdminTables() {
  try {
    const resp = await apiRequest("/api/admin/tables", "GET", null, true);
    const data = await resp.json();
    if (!resp.ok) return;
    $("#adminTablesBody").innerHTML = data.tables.map((t) => `
      <tr>
        <td>${escapeHtml(t.table_number)}</td>
        <td>${t.capacity}</td>
        <td><span class="status-badge status-${t.status}">${t.status}</span></td>
        <td>${escapeHtml(t.description || "")}</td>
        <td>
          <button class="btn-edit-table" data-id="${t.id}">Edit</button>
          <button class="btn-delete-table" data-id="${t.id}">Delete</button>
        </td>
      </tr>
    `).join("");
  } catch (e) { console.error(e); }
}

async function loadAdminTimeSlots() {
  try {
    const resp = await apiRequest("/api/admin/time-slots", "GET", null, true);
    const data = await resp.json();
    if (!resp.ok) return;
    $("#adminTimeSlotsBody").innerHTML = data.time_slots.map((s) => `
      <tr>
        <td>${s.start_time}</td>
        <td>${s.end_time}</td>
        <td>${s.is_active ? '<span class="status-badge status-available">Active</span>' : '<span class="status-badge status-cancelled">Inactive</span>'}</td>
        <td>
          <button class="btn-toggle-slot" data-id="${s.id}" data-active="${s.is_active}">
            ${s.is_active ? 'Deactivate' : 'Activate'}
          </button>
          <button class="btn-delete-slot" data-id="${s.id}">Delete</button>
        </td>
      </tr>
    `).join("");
  } catch (e) { console.error(e); }
}

async function loadAdminSettings() {
  try {
    const resp = await apiRequest("/api/settings", "GET");
    const data = await resp.json();
    if (!resp.ok) return;
    const s = data.settings;
    $("#settingOpen").value = s.opening_time;
    $("#settingClose").value = s.closing_time;
    $("#settingDuration").value = s.reservation_duration;
    $("#settingMaxParty").value = s.max_party_size;
    $("#settingAdvance").value = s.advance_booking_days;
    $("#settingMinAdvance").value = s.min_advance_hours;
    $("#settingBuffer").value = s.buffer_between_bookings;
  } catch (e) { console.error(e); }
}

/* ---------- Status badge styles injected ---------- */
const style = document.createElement("style");
style.textContent = `
  .status-badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; }
  .status-confirmed { background: rgba(139, 107, 74, 0.12); color: var(--brand); }
  .status-pending { background: rgba(201, 168, 107, 0.12); color: var(--brand-2); }
  .status-cancelled { background: rgba(201, 74, 74, 0.12); color: #c94a4a; }
  .status-rejected { background: rgba(201, 74, 74, 0.12); color: #c94a4a; }
  .status-completed { background: rgba(74, 148, 107, 0.12); color: #4a946b; }
  .status-available { background: rgba(74, 148, 107, 0.12); color: #4a946b; }
  .btn-res-status { background: var(--brand-soft); color: var(--brand); border: 1px solid var(--border); border-radius: 6px; padding: 4px 10px; font-size: 0.8rem; cursor: pointer; }
  .btn-res-status:hover { background: var(--brand); color: #fff; }
`;
document.head.appendChild(style);
