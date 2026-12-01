// ============================================================================
// Alexanders Anonymous Suggestions & Programming Session Review Controller
// - 100% Anonymous (sends NO cookies, NO user ID, NO personal fields)
// ============================================================================

const DEFAULT_WORKER_ORIGIN = "https://alexanders-ai-api.sci-mohamedelsayed32561.workers.dev";
const API_BASE =
  typeof window !== "undefined" && typeof window.ALEXANDERS_SUGGESTIONS_API_BASE === "string"
    ? window.ALEXANDERS_SUGGESTIONS_API_BASE
    : typeof window !== "undefined" && window.location.hostname.endsWith(".workers.dev")
      ? ""
      : DEFAULT_WORKER_ORIGIN;

const tabGroupBtn = document.getElementById("tabGroupBtn");
const tabProgrammingBtn = document.getElementById("tabProgrammingBtn");
const headingEl = document.getElementById("sugFormHeading");
const subEl = document.getElementById("sugFormSub");
const groupCategoryBlock = document.getElementById("groupCategoryBlock");
const programmingRatingBlock = document.getElementById("programmingRatingBlock");
const categoryChips = document.getElementById("categoryChips");
const starRatingRow = document.getElementById("starRatingRow");
const starLabelText = document.getElementById("starLabelText");
const textareaLabel = document.getElementById("sugTextareaLabel");
const messageInput = document.getElementById("sugMessageInput");
const errorBox = document.getElementById("sugErrorBox");
const successBox = document.getElementById("sugSuccessBox");
const submitBtn = document.getElementById("sugSubmitBtn");
const form = document.getElementById("suggestionForm");

const STAR_LABELS = {
  1: "1 / 5 — يحتاج تحسين كبير",
  2: "2 / 5 — مقبول",
  3: "3 / 5 — جيد",
  4: "4 / 5 — جيد جداً",
  5: "5 / 5 — ممتاز",
};

let activeType = "group_suggestion";
let selectedCategory = "عام";
let selectedRating = 5;

function setActiveType(type) {
  activeType = type === "programming_review" ? "programming_review" : "group_suggestion";
  const isProg = activeType === "programming_review";

  tabGroupBtn?.classList.toggle("is-active", !isProg);
  tabGroupBtn?.setAttribute("aria-selected", String(!isProg));
  tabProgrammingBtn?.classList.toggle("is-active", isProg);
  tabProgrammingBtn?.setAttribute("aria-selected", String(isProg));

  groupCategoryBlock.hidden = isProg;
  programmingRatingBlock.hidden = !isProg;
  errorBox.hidden = true;
  successBox.hidden = true;

  if (isProg) {
    headingEl.textContent = "تقييم سيشن البرمجة";
    subEl.textContent = "شاركنا رأيك بكل صراحة في الشرح، التطبيق العملي، وأي نقطة تحب نحسّنها في السيشن الجاية.";
    textareaLabel.textContent = "ملاحظاتك وتقييمك لسيشن البرمجة *";
    messageInput.placeholder = "إيه أكتر حاجة عجبتك في سيشن البرمجة؟ وإيه اللي نقدر نطوّره في السيشن الجاية؟";
    submitBtn.textContent = "إرسال التقييم بسرية تامة ←";
  } else {
    headingEl.textContent = "اقتراح لتطوير كيان ألكساندرز";
    subEl.textContent = "اكتب أي فكرة أو ملاحظة تساعدنا نقدم تجربة أفضل لكل الطلاب.";
    textareaLabel.textContent = "اكتب اقتراحك هنا *";
    messageInput.placeholder = "اكتب اقتراحك أو ملاحظتك بكل صراحة... رسالتك مجهولة الهوية تماماً.";
    submitBtn.textContent = "إرسال الاقتراح بسرية تامة ←";
  }
}

function setRating(val) {
  selectedRating = Math.min(5, Math.max(1, Number(val) || 5));
  starRatingRow?.querySelectorAll(".star-btn").forEach((btn) => {
    const s = Number(btn.dataset.star);
    btn.classList.toggle("is-lit", s <= selectedRating);
  });
  if (starLabelText) {
    starLabelText.textContent = STAR_LABELS[selectedRating] || `${selectedRating} / 5`;
  }
}

tabGroupBtn?.addEventListener("click", () => setActiveType("group_suggestion"));
tabProgrammingBtn?.addEventListener("click", () => setActiveType("programming_review"));

categoryChips?.querySelectorAll(".sug-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    selectedCategory = chip.dataset.cat || "عام";
    categoryChips.querySelectorAll(".sug-chip").forEach((c) => {
      c.classList.toggle("is-active", c === chip);
    });
  });
});

starRatingRow?.querySelectorAll(".star-btn").forEach((btn) => {
  btn.addEventListener("click", () => setRating(btn.dataset.star));
});

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.hidden = true;
  successBox.hidden = true;

  const message = (messageInput?.value || "").trim();
  if (message.length < 3) {
    errorBox.textContent = "يرجى كتابة اقتراحك أو تقييمك قبل الإرسال.";
    errorBox.hidden = false;
    return;
  }

  submitBtn.disabled = true;
  const origLabel = submitBtn.textContent;
  submitBtn.textContent = "جاري الإرسال بسرية...";

  try {
    const payload = {
      type: activeType,
      message,
      ...(activeType === "group_suggestion"
        ? { category: selectedCategory }
        : { rating: selectedRating }),
    };

    // Explicitly omit credentials/cookies to keep submission strictly anonymous
    const res = await fetch(`${API_BASE}/api/suggestions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      throw new Error(data?.message || "تعذر إرسال الرسالة، حاول مرة أخرى.");
    }

    messageInput.value = "";
    successBox.textContent =
      activeType === "programming_review"
        ? "✅ شكراً لك! تم استلام تقييمك لسيشن البرمجة بسرية تامة."
        : "✅ شكراً لك! تم استلام اقتراحك للكيان بسرية تامة.";
    successBox.hidden = false;
  } catch (err) {
    errorBox.textContent = err?.message || "حدث خطأ أثناء الإرسال. حاول مرة أخرى.";
    errorBox.hidden = false;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = origLabel;
  }
});
