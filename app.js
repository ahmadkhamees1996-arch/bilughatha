// بلغتها sales page: scroll film, chapter buttons, page rail, mobile buy bar.
(() => {
  // Where every «اطلب الكتاب» button goes: the Whop checkout link.
  // Also baked into the HTML so the buttons work before this script runs.
  const BUY_URL = "https://whop.com/checkout/plan_CxZcaaxHhKKem";
  // Windows has no flag emoji (it shows letters), so the country chips go text-only there.
  if (/Windows/.test(navigator.userAgent)) document.documentElement.classList.add("no-flags");
  if (BUY_URL !== "#offer") {
    document.querySelectorAll("[data-buy]").forEach((a) => a.setAttribute("href", BUY_URL));
  }

  const CDN = "https://d2ol7oe51mr4n9.cloudfront.net/user_3BoWpXV9tWoLBeNqksZDBcb9THN/";
  const FILM = {
    desktop: CDN + "dd9f1853-56fa-44da-b0c5-6922c83edc72.mp4",
    mobile: CDN + "841e7a18-ee7a-44c5-948d-6bd65eafd8d8.mp4",
  };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smooth = reduce ? "auto" : "smooth";

  // ---- the film: scroll position sets the film time ----
  const journey = document.getElementById("journey");
  const video = journey.querySelector(".ss__video");
  const bar = journey.querySelector(".ss__progress span");
  let duration = 0;
  let ready = false;
  let raf = 0;
  let lastTime = -1;

  const progress = () => {
    const total = journey.offsetHeight - window.innerHeight;
    if (total <= 0) return 0;
    return Math.min(1, Math.max(0, -journey.getBoundingClientRect().top / total));
  };
  const paint = () => {
    raf = 0;
    const p = progress();
    bar.style.transform = `scaleX(${p})`;
    if (!ready || video.seeking) return;
    const t = p * Math.max(0, duration - 0.05);
    if (Math.abs(t - lastTime) > 0.012) {
      lastTime = t;
      video.currentTime = t;
    }
  };
  const schedule = () => {
    if (!raf) raf = window.requestAnimationFrame(paint);
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  schedule();

  if (!reduce) {
    const mobile = window.matchMedia("(max-width: 860px), (hover: none) and (pointer: coarse)").matches;
    const src = mobile ? FILM.mobile : FILM.desktop;
    const start = (url) => {
      video.addEventListener("loadedmetadata", () => {
        duration = video.duration || 10;
        ready = true;
        schedule();
      }, { once: true });
      video.addEventListener("seeked", () => {
        video.classList.add("is-live");
        schedule();
      });
      video.src = url;
      video.load();
    };
    // Whole clip in memory makes scrubbing smooth; streaming is the fallback.
    const load = () => {
      fetch(src, { mode: "cors" })
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.blob();
        })
        .then((blob) => start(URL.createObjectURL(blob)))
        .catch(() => start(src));
    };
    if ("requestIdleCallback" in window) window.requestIdleCallback(load, { timeout: 1200 });
    else window.setTimeout(load, 250);
    // iPhone: the first touch lets Safari show frames while seeking.
    window.addEventListener("touchstart", () => {
      const p = video.play();
      if (p && p.then) p.then(() => video.pause()).catch(() => {});
    }, { once: true, passive: true });
  }

  // ---- chapter buttons (desktop) ----
  const chapters = [...journey.querySelectorAll(".ss__ch")];
  const routeButtons = [...journey.querySelectorAll(".ss__route button")];
  routeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.go);
      if (target) target.scrollIntoView({ behavior: smooth, block: "start" });
    });
  });
  if ("IntersectionObserver" in window && routeButtons.length) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const index = chapters.indexOf(entry.target);
        routeButtons.forEach((b, i) => {
          if (i === index) b.setAttribute("aria-current", "step");
          else b.removeAttribute("aria-current");
        });
      }
    }, { rootMargin: "-45% 0px -45% 0px" });
    chapters.forEach((c) => io.observe(c));
  }

  // ---- book pages rail (RTL: the next page is to the left) ----
  const rail = document.querySelector(".rail");
  document.querySelectorAll(".rail-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const item = rail.querySelector(".rail__item");
      const width = item ? item.offsetWidth + 18 : 300;
      const dir = button.dataset.dir === "next" ? -1 : 1;
      rail.scrollBy({ left: dir * width, behavior: smooth });
    });
  });

  // ---- mobile buy bar appears after the first screen ----
  const mbar = document.querySelector(".mbar");
  let shown = false;
  const toggleBar = () => {
    const next = window.scrollY > window.innerHeight * 0.8;
    if (next !== shown) {
      shown = next;
      mbar.dataset.show = next ? "true" : "false";
    }
  };
  toggleBar();
  window.addEventListener("scroll", toggleBar, { passive: true });

  // ---- top bar gets a solid backing once the film has scrolled past ----
  const nav = document.querySelector(".nav");
  const film = document.querySelector(".ss");
  let solid = false;
  const toggleNav = () => {
    if (!nav || !film) return;
    const next = film.getBoundingClientRect().bottom <= nav.offsetHeight;
    if (next !== solid) {
      solid = next;
      nav.dataset.solid = next ? "true" : "false";
    }
  };
  toggleNav();
  window.addEventListener("scroll", toggleNav, { passive: true });
  window.addEventListener("resize", toggleNav);
})();
