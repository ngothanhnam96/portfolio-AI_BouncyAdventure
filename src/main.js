// Screens, the game loop and input. The rules live in src/core; this file wires them to the page.

import { clock, createRun, step } from "./core/game.js";
import { LEVELS, WORLDS, levelById } from "./core/levels/index.js";
import { cleanName, esc } from "./core/text.js";
import { cleanProgress, isUnlocked, recordResult, titleFor, totals } from "./core/progress.js";
import { summarize } from "./core/rules.js";
import { DT, FORMS } from "./core/tiles.js";
import { setMuted, sfx } from "./ui/audio.js";
import { bindKeyboard, bindTouch, clearInput, readInput } from "./ui/input.js";
import { createView, draw, react, resize, startLevel } from "./ui/render.js";
import { THEMES } from "./ui/scenery.js";
import { load, save } from "./ui/storage.js";
import { confettiHtml } from "./ui/confetti.js";
import { icon, mountIcons } from "./ui/icons.js";
import { paintWorldArt, startTitleScene } from "./ui/titlescene.js";

mountIcons();

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;

let progress = cleanProgress(load("progress"));
let run = null;
let view = null;
let paused = false;
let acc = 0;
let last = 0;
let raf = 0;
let resultShown = false;
let bannerTimer = 0;
let lastStart = false;
let frozen = false; // debug: a script steps the run instead of the loop

setMuted(!progress.settings.sound);

// ----------------------------------------------------------------------------- screens

function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.hidden = s.id !== id;
  window.scrollTo(0, 0);
}

function stars(n, of = 3) {
  return `<span class="stars" aria-label="${n}/${of} sao">${"★".repeat(n)}<span class="off">${"★".repeat(of - n)}</span></span>`;
}

function saveProgress() {
  save("progress", progress);
}

function renderTitle() {
  const t = totals(progress);
  $("greeting").innerHTML = progress.name || t.cleared
    ? `Chào <b>${esc(progress.name || "bạn")}</b> · <span class="chip">${esc(titleFor(progress))}</span> <span class="chip">★ ${t.stars}/${t.maxStars}</span>`
    : "";
  $("name-input").value = progress.name;
  show("title");
  startTitleScene($("title-scene"), { isShown: () => !$("title").hidden, reduced: reducedMotion });
}

function renderMap() {
  const t = totals(progress);
  $("totals").innerHTML = `<span class="chip">★ ${t.stars}/${t.maxStars}</span>
    <span class="chip">${icon("flag", 14)}${t.cleared}/${t.levels} màn</span>
    <span class="chip">${icon("gift", 14)}Tò he ${t.secrets}/${t.levels}</span>
    <span class="chip">${esc(titleFor(progress))}</span>`;
  $("worlds").innerHTML = WORLDS.map((w) => {
    const th = THEMES[w.theme];
    const levels = LEVELS.filter((l) => l.world === w.id);
    const firstOpen = isUnlocked(progress, LEVELS.indexOf(levels[0]));
    return `<article class="world${firstOpen ? "" : " locked"}" style="--w1:${th.sky[1]};--w2:${th.sky[0]}">
      <canvas class="world-art" data-theme="${w.theme}" aria-hidden="true"></canvas>
      <span class="region">${esc(w.region)}</span>
      <h3>${esc(w.name)}</h3>
      <p>${esc(w.story)}</p>
      <div class="lv-list">${levels.map((l) => {
        const i = LEVELS.indexOf(l);
        const open = isUnlocked(progress, i);
        const r = progress.levels[l.id];
        const meta = r ? `Kỷ lục ${clock(r.best)} · ${r.seeds}/${l.seeds.length} hạt sen${r.secret ? " · có tò he" : ""}` : open ? "Chưa chơi" : `${icon("lock", 12)} Hoàn thành màn trước`;
        return `<button class="lv${l.chase ? " chase" : ""}" data-level="${l.id}" ${open ? "" : "disabled"}>
          <span class="num">${l.chase ? icon("zap", 16) : l.index + 1}</span>
          <span class="name">${esc(l.name)}<span class="meta">${meta}</span></span>
          <span>${r ? stars(r.stars) : ""}</span>
        </button>`;
      }).join("")}</div>
    </article>`;
  }).join("");
  for (const b of document.querySelectorAll(".lv:not(:disabled)")) b.onclick = () => play(b.dataset.level);
  show("map");
  for (const c of document.querySelectorAll(".world-art")) paintWorldArt(c, c.dataset.theme);
}

// ----------------------------------------------------------------------------- playing

function touchOn() {
  const s = progress.settings.touch;
  return s === "on" || (s === "auto" && coarse);
}

function play(id) {
  const level = levelById(id);
  if (!level) return;
  run = createRun(level);
  show("play");
  $("touch").hidden = !touchOn();
  view ??= createView($("canvas"));
  resize(view);
  startLevel(view, run);
  $("hud-name").innerHTML = `${level.chase ? icon("zap", 16) : ""}${esc(level.name)}`;
  $("hud-par").textContent = `/ ${clock(level.par)}`;
  paused = false;
  resultShown = false;
  acc = 0;
  clearInput();
  closeModal();
  banner(level.name, level.hint, 4200);
  cancelAnimationFrame(raf);
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function banner(title, text, ms = 2600) {
  $("banner").innerHTML = `<b>${esc(title)}</b>${esc(text)}`;
  $("banner").classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => $("banner").classList.remove("show"), ms);
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!run) return;
  const input = readInput();
  if (input.start && !lastStart) paused ? resume() : pause();
  lastStart = input.start;
  if (!paused && !frozen && !run.finished) {
    acc += dt;
    while (acc >= DT && !run.finished) {
      const ev = [];
      step(run, readInput(), ev);
      if (ev.length) onEvents(ev);
      acc -= DT;
    }
  }
  if (!paused) draw(view, run, dt, now / 1000);
  updateHud();
  if (run.finished && !resultShown) {
    resultShown = true;
    setTimeout(finish, 900);
  }
  raf = requestAnimationFrame(frame);
}

const FORM_TEXT = {
  stone: "Bưởi Đá! Nặng trịch: chìm dưới nước, đập vỡ gạch nứt, gió không thổi nổi.",
  balloon: "Bưởi Bóng! Nhẹ tênh: rơi chậm, nổi vọt lên, cưỡi gió đi xa.",
  sticky: "Bưởi Xôi! Dính như keo: giữ phím về phía tường để leo, Space để bật ra.",
  normal: "Trở lại là Bưởi tròn trịa.",
};

function onEvents(ev) {
  react(view, ev, run, progress.settings.shake && !reducedMotion);
  for (const e of ev) {
    switch (e.type) {
      case "jump": sfx.jump(); break;
      case "bounce": sfx.bounce(e.impact); break;
      case "land": if (e.impact > 300) sfx.land(e.impact, e.form); break;
      case "pad": sfx.pad(); break;
      case "seed": sfx.seed(); break;
      case "secret": sfx.secret(); banner("Tìm thấy tò he bí mật", "Một con tò he sặc sỡ cho bộ sưu tập.", 2400); break;
      case "form": sfx.form(); banner(FORMS[e.form].name, FORM_TEXT[e.form], 3200); break;
      case "checkpoint": sfx.checkpoint(); banner("Điểm hồi sinh", "Ngã thì quay lại đây.", 1600); break;
      case "break": sfx.break(); break;
      case "thud": if (Math.abs(e.x - run.p.x) < 400) sfx.thud(); break;
      case "death": sfx.death(); break;
      case "finish": sfx.finish(); break;
      default:
    }
  }
}

function updateHud() {
  if (!run) return;
  $("hud-time").textContent = clock(run.t);
  $("hud-time").parentElement.classList.toggle("over", run.t > run.level.par);
  $("hud-seeds").textContent = `${run.seedCount}/${run.level.seeds.length}`;
  $("hud-deaths").textContent = run.deaths;
  $("hud-form").textContent = FORMS[run.p.form].name;
}

function finish() {
  if (!run) return;
  const sum = summarize(run);
  const res = recordResult(progress, sum);
  progress = res.progress;
  saveProgress();
  const index = LEVELS.findIndex((l) => l.id === sum.id);
  const next = LEVELS[index + 1];
  const world = WORLDS.find((w) => w.id === run.level.world);
  const lastOfWorld = run.level.index === world.levels.length - 1;
  const ending = !next;
  openModal(`
    ${sum.stars >= 2 && !reducedMotion ? confettiHtml(sum.time * 10 | 0, sum.stars === 3 ? 44 : 20) : ""}
    <h2>${ending ? "Về tới Mũi Cà Mau" : lastOfWorld ? `Qua khỏi ${esc(world.name)}` : "Tới cổng làng"}</h2>
    <p class="muted">${esc(run.level.name)}${progress.name ? ` · ${esc(progress.name)}` : ""}</p>
    <div class="big-stars">${"<span class=\"on\">★</span>".repeat(sum.stars)}<span class="stars"><span class="off">${"★".repeat(3 - sum.stars)}</span></span></div>
    <ul class="result">
      <li style="--i:0"><span>${icon("flag")}Tới cổng làng</span><b class="good">${icon("check")}</b></li>
      <li style="--i:1"><span>${icon("timer")}Thời gian (chuẩn ${clock(sum.par)})</span><b class="${sum.fast ? "good" : ""}">${clock(sum.time)}${sum.fast ? icon("check") : ""}</b></li>
      <li style="--i:2"><span>${icon("seed")}Hạt sen</span><b class="${sum.allSeeds ? "good" : ""}">${sum.seeds}/${sum.seedTotal}${sum.allSeeds ? icon("check") : ""}</b></li>
      <li style="--i:3"><span>${icon("gift")}Tò he bí mật</span><b>${sum.secret ? "Đã tìm thấy" : "Chưa thấy"}</b></li>
      <li style="--i:4"><span>${icon("fall")}Số lần ngã</span><b>${sum.deaths}</b></li>
    </ul>
    ${res.newBest && !res.firstClear ? `<p class="good">Kỷ lục mới</p>` : ""}
    ${ending ? `<p>Bé Bưởi đã nằm ngay ngắn giữa mâm ngũ quả của bà. Chúc mừng năm mới!</p>` : ""}
    <div class="actions">
      ${next ? `<button class="btn primary" id="next-btn">Màn tiếp${icon("next")}</button>` : ""}
      <button class="btn" id="again-btn">${icon("rotate")}Chơi lại</button>
      <button class="btn" id="map-btn">${icon("map")}Bản đồ</button>
    </div>`);
  if (next) $("next-btn").onclick = () => play(next.id);
  $("again-btn").onclick = () => play(sum.id);
  $("map-btn").onclick = leave;
  ($("next-btn") ?? $("again-btn")).focus();
}

function pause() {
  if (!run || run.finished || paused || $("play").hidden) return;
  paused = true;
  clearInput();
  pauseMenu();
}

function pauseMenu() {
  openModal(`<h2>Tạm dừng</h2>
    <p class="muted">${esc(run.level.name)} · ${clock(run.t)} · ${run.seedCount}/${run.level.seeds.length} hạt sen</p>
    <div class="actions">
      <button class="btn primary" id="resume-btn">${icon("play")}Tiếp tục</button>
      <button class="btn" id="restart-btn">${icon("rotate")}Chơi lại</button>
      <button class="btn" id="opt-btn">${icon("settings")}Cài đặt</button>
      <button class="btn" id="quit-btn">${icon("map")}Bản đồ</button>
    </div>`);
  $("resume-btn").onclick = resume;
  $("restart-btn").onclick = () => play(run.level.id);
  $("opt-btn").onclick = () => settings(pauseMenu);
  $("quit-btn").onclick = leave;
  $("resume-btn").focus();
}

function resume() {
  if (!run) return;
  closeModal();
  paused = false;
  last = performance.now();
}

function leave() {
  cancelAnimationFrame(raf);
  run = null;
  paused = false;
  closeModal();
  renderMap();
}

// ----------------------------------------------------------------------------- dialogs

function openModal(html) {
  $("modal-body").innerHTML = html;
  $("modal").hidden = false;
}

function closeModal() {
  $("modal").hidden = true;
}

function howTo() {
  openModal(`<h2>Cách chơi</h2>
    <ol class="howto">
      <li><b>Lăn và nảy.</b> ← → (hoặc A D) để lăn, Space / ↑ để nảy. Giữ nút lâu thì nảy cao, nhả sớm thì nảy thấp. Vừa rời mép vẫn kịp nảy.</li>
      <li><b>Về tới cổng làng</b> ở cuối màn. Cột đèn lồng là điểm hồi sinh.</li>
      <li><b>Ba sao:</b> tới đích, về kịp thời gian chuẩn, nhặt đủ hạt sen.</li>
      <li><b>Mỗi màn giấu một con tò he.</b> Thử đi vào những bức tường trông là lạ.</li>
      <li><b>Trống đồng</b> bật bạn lên rất cao. <b>Chông tre</b>, chày giã gạo và đá lở thì tránh xa.</li>
    </ol>
    <div class="forms">
      <div><b>Bưởi Đá</b><br>Nhặt viên cuội. Nặng, chìm dưới nước, đập vỡ gạch nứt, đứng vững trước gió.</div>
      <div><b>Bưởi Bóng</b><br>Nhặt bóng bay. Rơi chậm, nổi vọt lên, cưỡi gió đi rất xa.</div>
      <div><b>Bưởi Xôi</b><br>Nhặt nắm xôi. Dính vào tường: giữ phím về phía tường để leo.</div>
      <div><b>Gáo nước giếng</b><br>Rửa sạch, trở lại là quả bưởi bình thường.</div>
    </div>
    <div class="actions"><button class="btn primary" id="ok-btn">Đã hiểu</button></div>`);
  $("ok-btn").onclick = closeModal;
  $("ok-btn").focus();
}

function settings(back = closeModal) {
  const s = progress.settings;
  openModal(`<h2>Cài đặt</h2>
    <label class="setting">Âm thanh <input type="checkbox" id="set-sound" ${s.sound ? "checked" : ""}></label>
    <label class="setting">Rung màn hình${reducedMotion ? " (máy đang giảm chuyển động)" : ""} <input type="checkbox" id="set-shake" ${s.shake ? "checked" : ""}></label>
    <label class="setting">Nút cảm ứng
      <select id="set-touch">
        <option value="auto" ${s.touch === "auto" ? "selected" : ""}>Tự động</option>
        <option value="on" ${s.touch === "on" ? "selected" : ""}>Luôn hiện</option>
        <option value="off" ${s.touch === "off" ? "selected" : ""}>Ẩn</option>
      </select>
    </label>
    <div class="actions">
      <button class="btn primary" id="set-done">Xong</button>
      <button class="btn danger" id="set-reset">Xoá tiến trình</button>
    </div>`);
  const apply = () => {
    progress = { ...progress, settings: { sound: $("set-sound").checked, shake: $("set-shake").checked, touch: $("set-touch").value } };
    setMuted(!progress.settings.sound);
    saveProgress();
    if (run) { $("touch").hidden = !touchOn(); resize(view); }
  };
  for (const id of ["set-sound", "set-shake", "set-touch"]) $(id).onchange = apply;
  $("set-done").onclick = back;
  $("set-reset").onclick = () => {
    if (!confirm("Xoá toàn bộ sao, kỷ lục và tò he đã tìm?")) return;
    progress = cleanProgress({ settings: progress.settings });
    saveProgress();
    closeModal();
    renderTitle();
  };
  $("set-done").focus();
}

// ----------------------------------------------------------------------------- wiring

bindKeyboard(document, () => Boolean(run) && !paused && !$("play").hidden);
bindTouch($("touch"));
$("name-input").addEventListener("change", (e) => {
  progress = { ...progress, name: cleanName(e.target.value) };
  saveProgress();
  renderTitle();
});
$("play-btn").onclick = () => { sfx.click(); renderMap(); };
$("howto-btn").onclick = howTo;
$("settings-btn").onclick = () => settings();
$("map-back").onclick = renderTitle;
$("pause-btn").onclick = () => (paused ? resume() : pause());
document.addEventListener("keydown", (e) => {
  if ($("play").hidden || !run) return;
  if (e.code === "KeyP" || e.code === "Escape") {
    e.preventDefault();
    if (!$("modal").hidden && !paused) return;
    paused ? resume() : pause();
  }
});
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
window.addEventListener("resize", () => { if (view && run) resize(view); });

if (params.has("debug")) {
  window.__bn = {
    get run() { return run; },
    get progress() { return progress; },
    play,
    finish: () => { if (run) run.finished = true; },
    showFinish: finish,
    freeze: (on = true) => { frozen = on; },
    /** Steps the current run `n` times with one held input, as if the keys were held. */
    step: (input, n = 1) => {
      for (let i = 0; i < n && run && !run.finished; i++) {
        const ev = [];
        step(run, input, ev);
        if (ev.length) onEvents(ev);
      }
    },
    teleport: (c, r) => { if (run) { run.p.x = c * 32 + 16; run.p.y = r * 32 + 21; run.p.vx = run.p.vy = 0; } },
    unlockAll: () => {
      for (const l of LEVELS) progress.levels[l.id] ??= { done: true, stars: 1, best: l.par, seeds: 0, secret: false };
      saveProgress();
    },
  };
}

if (params.get("level") && levelById(params.get("level"))) play(params.get("level"));
else renderTitle();
if (!load("seen-howto", false) && !params.get("level")) {
  save("seen-howto", true);
  howTo();
}
