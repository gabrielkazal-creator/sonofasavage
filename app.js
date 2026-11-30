(() => {
  const ENDPOINT = "https://sos-waitlist.sonofasavage.workers.dev/api/waitlist";

  function setupNav() {
    const nav = document.querySelector("[data-nav]");
    if (!nav) return;
    let ticking = false;
    const apply = () => {
      ticking = false;
      nav.classList.toggle("is-solid", window.scrollY > 40);
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(apply); }
    }, { passive: true });
    apply();
  }

  function setupUV() {
    const video = document.querySelector(".hero-uv-video");
    if (!video) return;
    const hero = video.closest(".hero-uv") || video;

    const arm = () => {
      video.muted = true;
      video.defaultMuted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
    };

    const tryPlay = () => {
      arm();
      const attempt = video.play();
      if (attempt && typeof attempt.catch === "function") attempt.catch(() => {});
    };

    video.addEventListener("loadeddata", tryPlay);
    video.addEventListener("canplay", tryPlay);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") tryPlay();
    });
    window.addEventListener("pageshow", tryPlay);

    const onGesture = () => tryPlay();
    hero.addEventListener("touchstart", onGesture, { passive: true });
    hero.addEventListener("pointerup", onGesture);
    hero.addEventListener("click", onGesture);

    arm();
    tryPlay();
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

  setupNav();
  setupUV();
  setupForm();
})();
