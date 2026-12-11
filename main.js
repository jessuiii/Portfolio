/* jesu.devs: a few small things, no dependencies */
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s) => document.querySelector(s);

  /* local time in Kerala */
  const clock = $("#clock");
  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " here";
  };
  tick(); setInterval(tick, 20000);

  /* the Fine Labs recording plays only while it's on screen */
  const video = $("#flVideo");
  if (video && !reduce) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.3 }).observe(video);
  }

  /* photos you can rearrange */
  let z = 5;
  document.querySelectorAll("[data-drag]").forEach((el) => {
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

  /* copy the email address */
  const btn = $("#copyEmail"), hint = $("#copyHint");
  let t = 0;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.email);
      hint.textContent = "copied";
      clearTimeout(t); t = setTimeout(() => { hint.textContent = "click to copy"; }, 2000);
    } catch { location.href = "mailto:" + btn.dataset.email; }
  });
})();
