// ============================================================================
// Alexanders Anonymous Suggestions Admin Viewer (iOS-Safe Bearer Auth)
// ============================================================================

const DEFAULT_WORKER_ORIGIN = "https://alexanders-ai-api.sci-mohamedelsayed32561.workers.dev";
const API_BASE =
  typeof window !== "undefined" && typeof window.ALEXANDERS_CMS_API_BASE === "string"
    ? window.ALEXANDERS_CMS_API_BASE
    : typeof window !== "undefined" && window.location.hostname.endsWith(".workers.dev")
      ? ""
      : DEFAULT_WORKER_ORIGIN;

const TOKEN_KEY = "alex_cms_prompt_token";

const el = {
  loginOverlay: document.getElementById("sugLoginOverlay"),
  loginForm: document.getElementById("sugLoginForm"),
  loginError: document.getElementById("sugLoginError"),
  loginSubmitBtn: document.getElementById("sugLoginSubmitBtn"),
  adminName: document.getElementById("sugAdminName"),
  adminPassword: document.getElementById("sugAdminPassword"),
  app: document.getElementById("sugApp"),
  refreshBtn: document.getElementById("sugRefreshBtn"),
  logoutBtn: document.getElementById("sugLogoutBtn"),
  statGroupCount: document.getElementById("statGroupCount"),
  statProgCount: document.getElementById("statProgCount"),
  statProgAvg: document.getElementById("statProgAvg"),
  listContainer: document.getElementById("sugListContainer"),
};

let allItems = [];
let activeFilter = "all";

function getAuthHeaders(extra = {}) {
  const headers = { ...extra };
  try {
    const tok = sessionStorage.getItem(TOKEN_KEY);
    if (tok) headers.Authorization = `Bearer ${tok}`;
  } catch {
    // ignore
  }
  return headers;
}

function clearToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

function renderList() {
  const groupItems = allItems.filter((i) => i.type === "group_suggestion");
  const progItems = allItems.filter((i) => i.type === "programming_review");
  const ratedProg = progItems.filter((i) => typeof i.rating === "number");
  const avg =
    ratedProg.length > 0
      ? (ratedProg.reduce((s, i) => s + i.rating, 0) / ratedProg.length).toFixed(1) + " ★"
      : "—";

  el.statGroupCount.textContent = String(groupItems.length);
  el.statProgCount.textContent = String(progItems.length);
  el.statProgAvg.textContent = avg;

  const visible =
    activeFilter === "all" ? allItems : allItems.filter((i) => i.type === activeFilter);

  el.listContainer.innerHTML = "";
  if (visible.length === 0) {
    const empty = document.createElement("div");
    empty.className = "sug-empty";
    empty.textContent = "لا توجد رسائل في هذا القسم حتى الآن.";
    el.listContainer.appendChild(empty);
    return;
  }

  visible.forEach((item) => {
    const card = document.createElement("div");
    card.className = "sug-item";

    const top = document.createElement("div");
    top.className = "sug-item-top";

    const badges = document.createElement("div");
    badges.className = "sug-badges";

    const typeBadge = document.createElement("span");
    const isProg = item.type === "programming_review";
    typeBadge.className = `sug-badge ${isProg ? "sug-badge--prog" : "sug-badge--group"}`;
    typeBadge.textContent = isProg
      ? "💻 تقييم سيشن البرمجة"
      : `💡 اقتراح للكيان (${item.category || "عام"})`;
    badges.appendChild(typeBadge);

    if (isProg && item.rating) {
      const stars = document.createElement("span");
      stars.className = "sug-badge sug-badge--stars";
      stars.textContent = `${"★".repeat(item.rating)}${"☆".repeat(5 - item.rating)} (${item.rating}/5)`;
      badges.appendChild(stars);
    }

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "studio-btn studio-btn--danger";
    delBtn.style.padding = "4px 10px";
    delBtn.style.fontSize = "0.78rem";
    delBtn.textContent = "حذف";
    delBtn.addEventListener("click", () => handleDelete(item.id));

    top.appendChild(badges);
    top.appendChild(delBtn);
    card.appendChild(top);

    const msg = document.createElement("div");
    msg.className = "sug-msg";
    msg.textContent = item.message;
    card.appendChild(msg);

    const dateLine = document.createElement("div");
    dateLine.className = "sug-date";
    dateLine.textContent = item.egyptDateArabic
      ? `📅 ${item.egyptDateArabic} (بتوقيت مصر)`
      : `📅 ${item.egyptDate || ""}`;
    card.appendChild(dateLine);

    el.listContainer.appendChild(card);
  });
}

async function loadSuggestions() {
  try {
    const res = await fetch(`${API_BASE}/api/cms/suggestions`, {
      method: "GET",
      credentials: "include",
      headers: getAuthHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      clearToken();
      el.app.hidden = true;
      el.loginOverlay.hidden = false;
      return;
    }
    if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
    allItems = Array.isArray(data.items) ? data.items : [];
    renderList();
  } catch (err) {
    el.listContainer.innerHTML = `<div class="sug-empty">تعذر التحميل: ${err?.message || ""}</div>`;
  }
}

async function handleDelete(id) {
  if (!window.confirm("حذف هذه الرسالة نهائياً؟")) return;
  try {
    const res = await fetch(`${API_BASE}/api/cms/suggestions/delete`, {
      method: "POST",
      credentials: "include",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ id }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.ok) {
      allItems = Array.isArray(data.items) ? data.items : allItems.filter((x) => x.id !== id);
      renderList();
    }
  } catch {
    // ignore
  }
}

async function checkSession() {
  try {
    const res = await fetch(`${API_BASE}/api/cms/prompt/session`, {
      method: "GET",
      credentials: "include",
      headers: getAuthHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    return Boolean(res.ok && data?.authenticated);
  } catch {
    return false;
  }
}

async function handleLogin(e) {
  e.preventDefault();
  el.loginError.hidden = true;
  el.loginSubmitBtn.disabled = true;
  try {
    const res = await fetch(`${API_BASE}/api/cms/prompt/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adminName: el.adminName.value.trim() || "Admin",
        password: el.adminPassword.value,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.authenticated) {
      el.loginError.textContent = data?.message || "كلمة المرور غير صحيحة.";
      el.loginError.hidden = false;
      return;
    }
    if (data.token) {
      try {
        sessionStorage.setItem(TOKEN_KEY, data.token);
      } catch {
        // ignore
      }
    }
    el.adminPassword.value = "";
    el.loginOverlay.hidden = true;
    el.app.hidden = false;
    await loadSuggestions();
  } catch {
    el.loginError.textContent = "تعذر الاتصال بالخادم.";
    el.loginError.hidden = false;
  } finally {
    el.loginSubmitBtn.disabled = false;
  }
}

async function boot() {
  el.loginForm.addEventListener("submit", handleLogin);
  el.refreshBtn.addEventListener("click", loadSuggestions);
  el.logoutBtn.addEventListener("click", () => {
    clearToken();
    el.app.hidden = true;
    el.loginOverlay.hidden = false;
  });

  document.querySelectorAll(".sug-filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeFilter = pill.dataset.filter || "all";
      document.querySelectorAll(".sug-filter-pill").forEach((p) => {
        p.classList.toggle("is-active", p === pill);
      });
      renderList();
    });
  });

  const ok = await checkSession();
  if (ok) {
    el.loginOverlay.hidden = true;
    el.app.hidden = false;
    await loadSuggestions();
  } else {
    el.loginOverlay.hidden = false;
    el.app.hidden = true;
  }
}

boot();
