/* jesu.devs: a few small things, no dependencies */
(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  /* Kerala time in the nav */
  const clock = $("#clock");
  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
  };
  tick(); setInterval(tick, 20000);

  /* Fine Labs recording: play only while it's on screen */
  const video = $("#flVideo");
  if (video) {
    if (reduce) video.controls = true;
    else new IntersectionObserver(([e]) => {
      if (e.isIntersecting) video.play().catch(() => { video.controls = true; });
      else video.pause();
    }, { threshold: 0.25 }).observe(video);
  }

  /* drag the polaroids around */
  let z = 10;
  $$("[data-drag]").forEach((el) => {
    let sx = 0, sy = 0, ox = 0, oy = 0, on = false;
    el.addEventListener("pointerdown", (e) => {
      on = true; el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging"); el.style.zIndex = ++z;
      sx = e.clientX; sy = e.clientY;
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      ox = m.m41; oy = m.m42;
    });
    el.addEventListener("pointermove", (e) => {
      if (on) el.style.transform = `translate(${ox + e.clientX - sx}px, ${oy + e.clientY - sy}px)`;
    });
    const up = () => { on = false; el.classList.remove("is-dragging"); };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  });

  /* copy the email */
  const btn = $("#copyEmail"), label = $("#copyLabel");
  let t = 0;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.email);
      label.textContent = "copied, talk soon"; btn.classList.add("is-copied");
      clearTimeout(t);
      t = setTimeout(() => { label.textContent = "copy"; btn.classList.remove("is-copied"); }, 2200);
    } catch { location.href = "mailto:" + btn.dataset.email; }
  });

  /* soft reveal for the big blocks */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -6% 0px" });
  $$(".feature__media, .moment__photo, .photos").forEach((el) => { el.classList.add("rv"); io.observe(el); });
})();
