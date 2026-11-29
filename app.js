(() => {
  const ENDPOINT = "https://sos-waitlist.sonofasavage.workers.dev/api/waitlist";
  const mq = window.matchMedia("(max-width: 860px)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function activeVideo() {
    const sel = mq.matches ? "video[data-mobile]" : "video[data-desk]";
    return document.querySelector(sel);
  }

  function markPainted(video) {
    const layer = video && video.closest(".scroll-scrub__layer");
    if (layer) layer.dataset.videoPainted = "true";
  }

  function bindVideo(video) {
    if (!video || video.dataset.bound) return;
    video.dataset.bound = "true";
    const onReady = () => {
      if (video.readyState >= 2) markPainted(video);
    };
    video.addEventListener("loadeddata", onReady);
    video.addEventListener("canplay", onReady);
    onReady();
  }

  function setupScrub() {
    const root = document.querySelector(".scroll-scrub");
    if (!root) return;
    const chapter = root.querySelector(".scroll-scrub__chapter");
    document.querySelectorAll(".scroll-scrub__video").forEach(bindVideo);

    let ticking = false;

    const apply = () => {
      ticking = false;
      const video = activeVideo();
      if (!video) return;
      bindVideo(video);

      if (reduced.matches) {
        root.style.setProperty("--ss-progress", "1");
        if (video.paused && video.readyState >= 2) {
          video.loop = true;
          video.play().catch(() => {});
        }
        return;
      }

      video.loop = false;
      if (!video.paused) video.pause();

      const total = Math.max(chapter.offsetHeight - window.innerHeight, 1);
      const top = chapter.getBoundingClientRect().top;
      const p = Math.min(Math.max(-top / total, 0), 1);
      root.style.setProperty("--ss-progress", String(p));
      if (Number.isFinite(video.duration) && video.duration > 0) {
        const t = p * Math.max(video.duration - 0.05, 0);
        if (Math.abs(video.currentTime - t) > 0.04) video.currentTime = t;
      }
    };

    const requestApply = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(apply);
      }
    };

    window.addEventListener("scroll", requestApply, { passive: true });
    window.addEventListener("resize", requestApply);
    mq.addEventListener("change", requestApply);
    reduced.addEventListener("change", requestApply);
    document.querySelectorAll(".scroll-scrub__video").forEach((video) => {
      video.addEventListener("loadedmetadata", requestApply);
    });
    requestApply();
  }

  function setupForm() {
    const form = document.getElementById("waitlist-form");
    if (!form) return;
    const sourceInput = document.getElementById("waitlist-source");
    const params = new URLSearchParams(window.location.search);
    const source = (params.get("src") || params.get("source") || "list").slice(0, 40);
    if (sourceInput) sourceInput.value = source;

    const country = document.getElementById("country-list");
    const otherWrap = document.getElementById("other-wrap");
    const otherInput = document.getElementById("country-other");
    const note = form.querySelector("[data-form-note]");
    const button = form.querySelector(".sos-burn-cta");
    const buttonLabel = button && button.querySelector("span");

    const toggleOther = () => {
      const show = country.value === "Other";
      otherWrap.hidden = !show;
      if (!show && otherInput) otherInput.value = "";
    };
    country.addEventListener("change", toggleOther);
    toggleOther();

    const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;

    const done = () => {
      const p = document.createElement("p");
      p.className = "sos-form-done";
      p.setAttribute("role", "status");
      p.textContent = "You are on the list. When INFERNO is ready, you hear it first.";
      form.replaceWith(p);
    };

    const setError = (message) => {
      if (!note) return;
      note.className = "sos-form-error";
      note.setAttribute("role", "alert");
      note.textContent = message;
    };

    const clearError = () => {
      if (!note) return;
      note.className = "sos-form-note";
      note.removeAttribute("role");
      note.textContent = "No spam. We'll only write when there's news.";
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (button && button.disabled) return;
      clearError();

      const honeypot = (form.elements.company && form.elements.company.value) || "";
      const email = String(form.elements.email.value || "").trim().toLowerCase();
      const countryValue = form.elements.country.value;
      const countryOther = String((otherInput && otherInput.value) || "").trim();

      if (!emailOk(email)) {
        setError("That did not go through. Check the address and try once more.");
        form.elements.email.focus();
        return;
      }
      if (!countryValue) {
        setError("Choose a country so we know where to reach you.");
        country.focus();
        return;
      }

      if (honeypot) {
        done();
        return;
      }

      if (button) button.disabled = true;
      if (buttonLabel) buttonLabel.textContent = "Sending";

      const payload = {
        email,
        country: countryValue,
        country_other: countryValue === "Other" ? countryOther : "",
        source,
        model: "inferno",
        created_at: new Date().toISOString(),
      };

      try {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          done();
          return;
        }
        if (res.status === 404 || res.status === 501) {
          setError("The list isn't taking names here yet. Try again soon.");
        } else {
          setError("That did not go through. Check the address and try once more.");
        }
      } catch {
        setError("The list isn't taking names here yet. Try again soon.");
      } finally {
        if (button) button.disabled = false;
        if (buttonLabel) buttonLabel.textContent = "Burn my name in";
      }
    });
  }

  setupScrub();
  setupForm();
})();
