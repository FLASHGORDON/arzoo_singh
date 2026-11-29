/* =========================================================
   Arzoo Singh — site interactions
   ---------------------------------------------------------
   EDIT THESE before going live:
   ========================================================= */
const CONFIG = {
  whatsapp: "91XXXXXXXXXX",            // country code + number, digits only, e.g. "919876543210"
  email: "hello@example.com",          // Arzoo's booking email
  instagram: "https://www.instagram.com/makeupartist_aarzoo/",
  // Optional: paste a Formspree / Getform endpoint to also save every enquiry automatically,
  // e.g. "https://formspree.io/f/xxxxxxx". Leave empty to skip.
  formEndpoint: "",
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- 1. The veil ---------- */
const veil = $("#veil");
const hero = $(".hero");
let veilLifted = false;

function liftVeil() {
  if (veilLifted) return;
  veilLifted = true;
  veil.classList.add("open");
  veil.setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked");
  startHeroVideo();
  setTimeout(() => hero.classList.add("lit"), reduceMotion ? 0 : 700);
  setTimeout(() => veil.classList.add("gone"), reduceMotion ? 0 : 1800);
}

document.body.classList.add("locked");
$("#liftVeil").addEventListener("click", liftVeil);
document.addEventListener("keydown", (e) => {
  if (!veilLifted && (e.key === "Enter" || e.key === " " || e.key === "Escape")) { e.preventDefault(); liftVeil(); }
});
// swipe / wheel also lifts it
veil.addEventListener("wheel", liftVeil, { passive: true });
veil.addEventListener("touchmove", liftVeil, { passive: true });
setTimeout(() => $("#liftVeil").focus({ preventScroll: true }), 300);

/* ---------- 2. Videos: sound on by default ---------- */
// Browsers only allow sound after the visitor has interacted with the page. Clicking
// "Lift the veil" counts, so the reel can start with sound. If a browser still refuses,
// the video plays muted instead and the button offers "Sound on".
const heroVideo = $("#heroVideo");
const heroBg = $("#heroBg");
const soundBtn = $("#heroSound");
const classVideo = $("#classVideo");

function syncSoundBtn(video, btn) {
  if (!btn) return;
  btn.setAttribute("aria-pressed", String(!video.muted));
  $(".hero__sound-label", btn).textContent = video.muted ? "Sound on" : "Sound off";
}

function playWithSound(video) {
  if (!video) return;
  // respect a visitor who muted this video themselves
  video.muted = video.dataset.userMuted === "1";
  const p = video.play();
  if (p) p.catch(() => { video.muted = true; video.play().catch(() => {}); });
}

function wireSound(video, btn) {
  if (!video || !btn) return;
  video.addEventListener("volumechange", () => syncSoundBtn(video, btn));
  btn.addEventListener("click", () => {
    video.muted = !video.muted;
    video.dataset.userMuted = video.muted ? "1" : "0";
    if (!video.muted) video.play().catch(() => {});
  });
}
wireSound(heroVideo, soundBtn);

function startHeroVideo() {
  playWithSound(heroVideo);
  const p = heroBg.play(); if (p) p.catch(() => {});
}
heroVideo.addEventListener("loadeddata", () => hero.classList.add("has-video"));
heroVideo.addEventListener("error", () => hero.classList.remove("has-video"), true);
// keep the blurred backdrop roughly in sync
heroVideo.addEventListener("play", () => {
  if (Math.abs(heroBg.currentTime - heroVideo.currentTime) > 0.3) heroBg.currentTime = heroVideo.currentTime;
});

// the opening reel plays only while on screen
new IntersectionObserver(([e]) => {
  if (!veilLifted) return;
  if (e.isIntersecting) startHeroVideo(); else { heroVideo.pause(); heroBg.pause(); }
}, { threshold: 0.15 }).observe(hero);

if (classVideo) {
  new IntersectionObserver(([e]) => {
    // the class reel is always silent
    if (e.isIntersecting && !reduceMotion) { classVideo.muted = true; classVideo.play().catch(() => {}); }
    else classVideo.pause();
  }, { threshold: 0.4 }).observe(classVideo);
}

/* ---------- 3. Nav ---------- */
const nav = $("#nav");
const navLinks = $("#navLinks");
const navToggle = $("#navToggle");
const onScrollNav = () => nav.classList.toggle("scrolled", window.scrollY > 40);
navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", open);
});
$$("a", navLinks).forEach((a) => a.addEventListener("click", () => {
  navLinks.classList.remove("open"); navToggle.setAttribute("aria-expanded", "false");
}));

/* ---------- 4. Reveal on scroll + counters ---------- */
function animateCount(el) {
  const to = +el.dataset.to;
  if (reduceMotion) { el.textContent = to; return; }
  const dur = 1600, start = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    $$(".count", e.target).forEach(animateCount);
    io.unobserve(e.target);
  });
}, { threshold: 0.2, rootMargin: "0px 0px -60px 0px" });
$$(".reveal").forEach((el) => io.observe(el));

// Chapter art: the plane uses SMIL animation, so pause it for reduced motion
if (reduceMotion) $$(".chapter__art").forEach((svg) => svg.pauseAnimations && svg.pauseAnimations());

/* ---------- 5. Sindoor line fills with scroll ---------- */
const track = $(".story__track");
const fill = $("#sindoorFill");
function onScrollSindoor() {
  const r = track.getBoundingClientRect();
  const vh = window.innerHeight;
  const p = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
  fill.style.height = (p * 100) + "%";
}

let ticking = false;
window.addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { onScrollNav(); onScrollSindoor(); ticking = false; });
}, { passive: true });
onScrollNav(); onScrollSindoor();

/* ---------- 6. Breathing circle ---------- */
const breatheText = $("#breatheText");
if (!reduceMotion) {
  let inhale = true;
  setInterval(() => {
    breatheText.style.opacity = 0;
    setTimeout(() => { inhale = !inhale; breatheText.textContent = inhale ? "breathe in" : "breathe out"; breatheText.style.opacity = 1; }, 600);
  }, 4000);
} else {
  breatheText.textContent = "breathe";
}

/* ---------- 7. The Day (tabs) ---------- */
const steps = $$(".day__step");
const cards = $$(".day__card");
const dayBar = $("#dayBar");
let dayI = 0, dayAuto;
function showDay(i, user = true) {
  dayI = (i + cards.length) % cards.length;
  steps.forEach((s, n) => { s.classList.toggle("is-active", n === dayI); s.setAttribute("aria-selected", n === dayI); });
  cards.forEach((c, n) => c.classList.toggle("is-active", n === dayI));
  dayBar.style.width = ((dayI + 1) / cards.length * 100) + "%";
  if (user) clearInterval(dayAuto);
}
steps.forEach((s) => s.addEventListener("click", () => showDay(+s.dataset.i)));
$("#dayPrev").addEventListener("click", () => showDay(dayI - 1));
$("#dayNext").addEventListener("click", () => showDay(dayI + 1));
$(".day__steps").addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); showDay(dayI + 1); steps[dayI].focus(); }
  if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); showDay(dayI - 1); steps[dayI].focus(); }
});
// gentle autoplay while the section is in view, stops once the visitor interacts
const dayIO = new IntersectionObserver(([e]) => {
  clearInterval(dayAuto);
  if (e.isIntersecting && !reduceMotion) dayAuto = setInterval(() => showDay(dayI + 1, false), 6000);
}, { threshold: 0.5 });
dayIO.observe($(".day__stage"));
$(".day").addEventListener("pointerdown", () => { clearInterval(dayAuto); dayIO.disconnect(); }, { once: true });

/* ---------- 8. Experience flip cards ---------- */
$$(".exp").forEach((card) => {
  const toggle = () => card.classList.toggle("flipped");
  card.addEventListener("click", (e) => { if (!e.target.closest(".exp__link")) toggle(); });
  card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
});
// "Enquire" preselects that experience in the form
$$(".exp__link").forEach((a) => a.addEventListener("click", () => {
  const val = a.dataset.interest;
  const box = $$('input[name="interest"]').find((i) => i.value === val);
  if (box) box.checked = true;
}));

/* ---------- 9. Gallery placeholders ---------- */
$$(".g-item img, .founder__portrait img").forEach((img) => {
  const fail = () => { img.style.display = "none"; img.parentElement.classList.add("placeholder"); };
  if (img.complete && img.naturalWidth === 0) fail();
  img.addEventListener("error", fail);
});

/* ---------- 9b. Lightbox ---------- */
const lb = $("#lightbox"), lbImg = $("#lbImg"), lbCap = $("#lbCap");
let lbList = [], lbI = 0, lbReturn = null;
function lbShow(i) {
  lbI = (i + lbList.length) % lbList.length;
  const fig = lbList[lbI];
  lbImg.src = $("img", fig).src; lbImg.alt = $("img", fig).alt;
  lbCap.textContent = $("figcaption", fig).textContent;
}
$$(".g-item").forEach((fig) => {
  fig.tabIndex = 0;
  const open = () => {
    lbList = $$(".g-item:not(.placeholder)");
    const i = lbList.indexOf(fig);
    if (i < 0) return;
    lbReturn = fig; lbShow(i); lb.hidden = false; document.body.classList.add("locked"); $("#lbClose").focus();
  };
  fig.addEventListener("click", open);
  fig.addEventListener("keydown", (e) => { if (e.key === "Enter") open(); });
});
function lbClose() { lb.hidden = true; document.body.classList.remove("locked"); if (lbReturn) lbReturn.focus(); }
$("#lbClose").addEventListener("click", lbClose);
$("#lbPrev").addEventListener("click", () => lbShow(lbI - 1));
$("#lbNext").addEventListener("click", () => lbShow(lbI + 1));
lb.addEventListener("click", (e) => { if (e.target === lb) lbClose(); });
document.addEventListener("keydown", (e) => {
  if (lb.hidden) return;
  if (e.key === "Escape") lbClose();
  if (e.key === "ArrowRight") lbShow(lbI + 1);
  if (e.key === "ArrowLeft") lbShow(lbI - 1);
});

/* ---------- 10. Conversational form ---------- */
const form = $("#convo");
const allQs = $$(".q", form);
const bar = $("#convoBar");
let current = 0;

const data = () => {
  const fd = new FormData(form);
  return {
    name: (fd.get("name") || "").trim(),
    reason: fd.get("reason") || "",
    date: fd.get("date") || "",
    dateUnsure: !!fd.get("dateUnsure"),
    city: (fd.get("city") || "").trim(),
    interest: fd.getAll("interest"),
    phone: (fd.get("phone") || "").trim(),
    email: (fd.get("email") || "").trim(),
    message: (fd.get("message") || "").trim(),
  };
};
const isWedding = () => ["I'm the bride", "Planning for a loved one"].includes(data().reason);
const visibleQs = () => allQs.filter((q) => !q.hasAttribute("data-wedding-only") || isWedding());

function go(toEl) {
  allQs.forEach((q) => q.classList.toggle("is-active", q === toEl));
  const list = visibleQs();
  current = list.indexOf(toEl);
  bar.style.width = ((current) / (list.length - 1) * 100) + "%";
  const focusable = toEl.matches(".q--done") ? toEl : $("input:not([type=checkbox]):not([type=radio]), textarea", toEl) || $("input, button", toEl);
  setTimeout(() => focusable && focusable.focus({ preventScroll: true }), 350);
}

function err(q, msg) { const e = $(".q__err", q); if (e) e.textContent = msg; return !msg; }

function validate(q) {
  const d = data();
  switch (q.dataset.step) {
    case "name": return err(q, d.name ? "" : "Please tell us your name.");
    case "reason": return err(q, d.reason ? "" : "Pick whichever fits best.");
    case "contact": {
      const phoneOk = /^[+\d][\d\s-]{7,}$/.test(d.phone);
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email);
      if (!d.phone && !d.email) return err(q, "Share a phone number or an email so Arzoo can reach you.");
      if (d.phone && !phoneOk) return err(q, "That phone number doesn't look right.");
      if (d.email && !emailOk) return err(q, "That email doesn't look right.");
      return err(q, "");
    }
    default: return true;
  }
}

function setName() {
  const n = data().name.split(" ")[0] || "friend";
  $$(".js-name", form).forEach((s) => (s.textContent = n));
}

form.addEventListener("click", (e) => {
  const q = e.target.closest(".q");
  if (!q) return;
  const list = visibleQs();
  const idx = list.indexOf(q);
  if (e.target.closest(".q__next")) {
    if (!validate(q)) return;
    setName();
    go(list[idx + 1]);
  }
  if (e.target.closest(".q__back")) go(list[idx - 1]);
});

// auto-advance when a reason chip is chosen
$$('input[name="reason"]').forEach((r) => r.addEventListener("change", () => {
  const q = r.closest(".q");
  err(q, "");
  setTimeout(() => go(visibleQs()[visibleQs().indexOf(q) + 1]), 450);
}));

// Enter moves forward in single-line inputs
form.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" || e.target.tagName === "TEXTAREA" || e.target.type === "submit") return;
  const q = e.target.closest(".q");
  if (!q || q.dataset.step === "message") return;
  e.preventDefault();
  $(".q__next", q)?.click();
});

function summary(d) {
  const lines = [
    `Hi Arzoo! I'm ${d.name}.`,
    `Reason for visiting: ${d.reason}`,
  ];
  if (isWedding()) {
    lines.push(`Wedding date: ${d.dateUnsure || !d.date ? "Not fixed yet" : new Date(d.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`);
    if (d.city) lines.push(`City / venue: ${d.city}`);
    if (d.interest.length) lines.push(`Interested in: ${d.interest.join(", ")}`);
  }
  if (d.phone) lines.push(`Phone: ${d.phone}`);
  if (d.email) lines.push(`Email: ${d.email}`);
  if (d.message) lines.push(`Note: ${d.message}`);
  return lines.join("\n");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const d = data();
  const text = summary(d);
  setName();

  $("#sendWhatsApp").href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
  $("#sendEmail").href = `mailto:${CONFIG.email}?subject=${encodeURIComponent("Enquiry from " + d.name)}&body=${encodeURIComponent(text)}`;

  const msg = $("#doneMsg");
  const wedding = isWedding();
  msg.textContent = wedding
    ? "Your story has reached Arzoo. Send it her way below and she'll personally get back to you to start planning your day."
    : d.reason === "I want to learn makeup / join a class"
      ? "Thank you for wanting to learn. Send your details below and Arzoo will share the next class or webinar with you."
      : d.reason === "Partner or support the classes"
        ? "Thank you for wanting to give more women wings. Send this to Arzoo below and she'll reach out personally."
      : d.reason === "Just admiring the work"
      ? "That means the world. Follow along on Instagram for every new bride, or send a note below."
      : "Send your note below and Arzoo will get back to you personally.";
  if (!$("#doneIg")) {
    const ig = document.createElement("a");
    ig.id = "doneIg"; ig.className = "btn btn--ghost"; ig.target = "_blank"; ig.rel = "noopener";
    ig.href = CONFIG.instagram; ig.textContent = "Instagram";
    $(".done__actions").appendChild(ig);
  }

  if (CONFIG.formEndpoint) {
    try {
      await fetch(CONFIG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d) });
    } catch (_) { /* the WhatsApp / email buttons remain as a fallback */ }
  }

  bar.style.width = "100%";
  go($(".q--done", form));
});

/* "Join a class" / "Partner" buttons preselect the reason in the form */
$$("[data-reason]").forEach((a) => a.addEventListener("click", () => {
  const r = $$('input[name="reason"]').find((i) => i.value === a.dataset.reason);
  if (r) r.checked = true;
}));

/* ---------- 11. Footer ---------- */
$("#year").textContent = new Date().getFullYear();
$("#igLink").href = CONFIG.instagram;
$("#waLink").href = `https://wa.me/${CONFIG.whatsapp}`;
