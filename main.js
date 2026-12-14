/* ==========================================================================
   Landon Lawrence A. Peralta — Project Manager edition · interactions
   Plain JavaScript, no dependencies. Everything is an enhancement: without
   it the page still shows every section, photo, certificate and form.

     1. Configuration
     2. Helpers + one rAF-throttled scroll loop
     3. App bar: current tab, progress, back-to-top
     4. Education: phase photo spotlight
     5. Certificates: bookshelf
     6. Carousels + lightbox
     7. Forms: project intake + quick message
     8. Reveals, image fallbacks, boot
   ========================================================================== */

(() => {
  "use strict";

  /* ---------- 1. Configuration ---------- */
  const SITE = { email: "peraltalandonlawrence@gmail.com" };

  // Public Formspree endpoint (the same one as the main portfolio). Never put a private key here.
  const CONTACT_ENDPOINT = "https://formspree.io/f/xljjnvev";

  const DEFAULT_BOOK = "project-management"; // the book open on arrival; "" for none

  const OPPORTUNITIES = {
    internship: {
      title: "Internship / OJT",
      placeholder:
        "Role, department, duration or required hours, and setup (on-site, hybrid or remote)…",
    },
    employment: {
      title: "Employment",
      placeholder:
        "Position, key responsibilities, work arrangement and location…",
    },
    freelance: {
      title: "Freelance / Contract",
      placeholder:
        "What you need built or managed, scope and expected timeline…",
    },
    speaking: {
      title: "Speaking Engagement",
      placeholder:
        "Event name, topic, audience, format (in-person or online) and venue…",
      event: true,
    },
    event: {
      title: "Event Collaboration",
      placeholder:
        "Event name, the role you have in mind, date and organizers…",
      event: true,
    },
    other: {
      title: "Something Else",
      placeholder: "Tell me what you have in mind…",
    },
  };

  const STARTERS = [
    { icon: "👋", label: "Just saying hi", text: "Hi Landon! " },
    {
      icon: "💡",
      label: "Question about a project",
      text: "Hi Landon, I have a question about one of your projects: ",
    },
    {
      icon: "🤝",
      label: "Collaboration idea",
      text: "Hi Landon, I have an idea we could work on together: ",
    },
  ];

  /* ---------- 2. Helpers ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const escapeHtml = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const firstWord = (s) => s.trim().split(/\s+/)[0] || "there";

  const scrollTasks = [];
  const onScroll = (fn) => scrollTasks.push(fn);
  let ticking = false;
  const runScrollTasks = () => {
    ticking = false;
    scrollTasks.forEach((fn) => fn(window.scrollY));
  };
  const requestTick = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(runScrollTasks);
    }
  };

  /* ---------- 3. App bar ---------- */
  function initBar() {
    const tabs = $$(".tab");
    const progress = $(".progress");
    const toTop = $("[data-to-top]");
    const footer = $(".footer");
    let footerInView = false;

    if (footer && "IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        footerInView = e.isIntersecting;
        requestTick();
      }).observe(footer);
    }

    onScroll((y) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress)
        progress.style.setProperty(
          "--progress",
          max > 0 ? (y / max).toFixed(4) : 0,
        );
      if (toTop)
        toTop.classList.toggle(
          "is-visible",
          y > window.innerHeight * 0.9 && !footerInView,
        );
    });

    // Each page marks its own tab in the HTML (aria-current="page"). On the home
    // page, which holds several sections, the tab follows the section in view.
    const here = (p) => p.replace(/index\.html$/, "");
    const spied = tabs
      .map((t) => {
        const u = new URL(t.href, location.href);
        if (here(u.pathname) !== here(location.pathname)) return null;
        const section = document.getElementById(u.hash.slice(1) || "top");
        return section ? { tab: t, section } : null;
      })
      .filter(Boolean);
    if (spied.length < 2) return;

    const setCurrent = (id) => {
      spied.forEach(({ tab: t, section }) => {
        const on = section.id === id;
        if (on) {
          t.setAttribute("aria-current", "page");
          // keep the current tab visible in the scrollable mobile strip
          const strip = t.closest(".tabs");
          if (strip && strip.scrollWidth > strip.clientWidth) {
            strip.scrollTo({
              left: t.offsetLeft - 24,
              behavior: reduceMotion.matches ? "auto" : "smooth",
            });
          }
        } else t.removeAttribute("aria-current");
      });
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => e.isIntersecting && setCurrent(e.target.id)),
        { rootMargin: "-45% 0px -50% 0px" },
      );
      spied.forEach(({ section }) => io.observe(section));
    }
  }

  /* ---------- 4. Education: photo spotlight ----------
     Hover, focus or tap a phase: its photo rises from the bottom of the screen
     and everything else dims, so only the picture is in focus. */
  function initSpotlight() {
    const spot = $("[data-spotlight]");
    const cards = $$(".phase__card[data-photo]");
    if (!spot || !cards.length) return;
    const card = $(".spotlight__card", spot);
    const cap = $("figcaption", spot);
    const img = document.createElement("img");
    img.alt = "";
    img.decoding = "async";
    card.insertBefore(img, cap);
    let active = null;

    // Size the card so the photo is never shown larger than the file itself
    // (upscaling is what makes photos look pixelated), and place it on whole
    // pixels with no transform at rest so it renders sharp.
    const place = (btn) => {
      const max = Math.min(384, window.innerWidth * 0.82);
      const natural = img.naturalWidth ? img.naturalWidth + 24 : max; // 24 = card padding
      const w = Math.round(Math.min(max, natural));
      const r = btn.getBoundingClientRect();
      const left = clamp(
        r.left + r.width / 2 - w / 2,
        12,
        window.innerWidth - w - 12,
      );
      card.style.setProperty("--card-w", `${w}px`);
      card.style.setProperty("--left", `${Math.round(left)}px`);
    };

    const show = (btn) => {
      const photo = btn.dataset.photoHd || btn.dataset.photo; // data-photo-hd: optional larger file
      if (!photo) return;
      active = btn;
      cap.textContent = btn.dataset.caption || "";
      img.alt = "";
      if (img.getAttribute("src") !== photo) {
        img.onload = () => active === btn && place(btn);
        img.src = photo;
      }
      place(btn);
      spot.classList.add("is-on");
    };
    const hide = () => {
      active = null;
      spot.classList.remove("is-on");
    };

    let lastPointer = "";
    cards.forEach((btn) => {
      btn.addEventListener(
        "pointerenter",
        (e) => e.pointerType === "mouse" && show(btn),
      );
      btn.addEventListener(
        "pointerleave",
        (e) => e.pointerType === "mouse" && hide(),
      );
      btn.addEventListener("pointerdown", (e) => (lastPointer = e.pointerType));
      btn.addEventListener(
        "focus",
        () => btn.matches(":focus-visible") && show(btn),
      );
      btn.addEventListener("blur", hide);
      // Touch and keyboard (Enter/Space) toggle; a mouse already shows it on hover
      btn.addEventListener("click", () => {
        const pointer = lastPointer;
        lastPointer = "";
        if (pointer === "mouse") return;
        if (active === btn && spot.classList.contains("is-on")) hide();
        else show(btn);
      });
    });
    document.addEventListener(
      "keydown",
      (e) => e.key === "Escape" && active && hide(),
    );
    window.addEventListener(
      "scroll",
      () => active && !active.matches(":hover, :focus-visible") && hide(),
      { passive: true },
    );
  }

  /* ---------- 5. Certificates: bookshelf ---------- */
  function initShelf() {
    const spines = $$("[data-book]");
    const volumes = $$("[data-volume]");
    const empty = $("[data-reader-empty]");
    const reader = $("[data-reader]");
    if (!spines.length) return;

    const open = (key, { scroll = false } = {}) => {
      spines.forEach((b) =>
        b.setAttribute("aria-expanded", String(b.dataset.book === key)),
      );
      volumes.forEach((v) =>
        v.classList.toggle("is-open", v.dataset.volume === key),
      );
      if (empty) empty.hidden = Boolean(key);
      if (scroll && key && reader) {
        const r = reader.getBoundingClientRect();
        if (r.top > window.innerHeight * 0.7 || r.bottom < 0) {
          reader.scrollIntoView({
            behavior: reduceMotion.matches ? "auto" : "smooth",
            block: "start",
          });
        }
      }
    };

    // Each open book: the left page lists certificates, the right page shows the selected one large.
    volumes.forEach((vol) => {
      const entries = $$(".entry", vol);
      const pv = $(".preview", vol);
      if (!entries.length || !pv) return;
      const zoom = $("[data-preview-zoom]", pv);
      const big = $("[data-preview-img]", pv);
      const field = (name) => $(`[data-preview-${name}]`, pv);
      const row = (name) => $(`[data-preview-${name}-row]`, pv);
      const list = $(".entries", vol);
      let current = 0;

      const select = (i, { focus = false, reveal = false } = {}) => {
        current = (i + entries.length) % entries.length;
        const d = entries[current].dataset;
        entries.forEach((e, n) =>
          e.setAttribute("aria-pressed", String(n === current)),
        );
        field("title").textContent = d.title;
        // Type, issuer and date rows hide when a certificate has no value for them
        ["kind", "issuer", "date"].forEach((name) => {
          field(name).textContent = d[name];
          row(name).hidden = !d[name];
        });
        field("count").textContent =
          `Certificate ${current + 1} of ${entries.length}`;
        zoom.dataset.lightbox = d.title;
        if (big.getAttribute("src") !== d.src) {
          // load the full-resolution file first, then swap, so it never flashes blurry
          zoom.classList.add("is-loading");
          const pre = new Image();
          pre.onload = pre.onerror = () => {
            big.src = d.src;
            big.alt = d.alt;
            zoom.classList.remove("is-loading");
          };
          pre.src = d.src;
        }
        if (focus) entries[current].focus();
        else if (list.scrollHeight > list.clientHeight)
          entries[current].scrollIntoView({ block: "nearest" });
        if (reveal) {
          const r = pv.getBoundingClientRect();
          if (r.top < 0 || r.top > window.innerHeight * 0.6) {
            pv.scrollIntoView({
              behavior: reduceMotion.matches ? "auto" : "smooth",
              block: "start",
            });
          }
        }
      };

      // A long list scrolls inside the page: fade its bottom edge until the end is reached.
      const edge = () => {
        list.classList.toggle(
          "is-scrollable",
          list.scrollHeight > list.clientHeight + 2,
        );
        list.classList.toggle(
          "is-at-end",
          list.scrollTop + list.clientHeight >= list.scrollHeight - 2,
        );
      };
      list.addEventListener("scroll", edge, { passive: true });
      window.addEventListener("resize", edge);
      vol.addEventListener("animationstart", edge);
      requestAnimationFrame(edge);

      // When the book is narrow its pages stack; then bring the large view into sight after a pick.
      const listPage = $(".page--left", vol);
      const stacked = () =>
        Math.abs(
          pv.getBoundingClientRect().left -
            listPage.getBoundingClientRect().left,
        ) < 2;
      entries.forEach((e, i) =>
        e.addEventListener("click", () => select(i, { reveal: stacked() })),
      );
      $$("[data-step]", pv).forEach((btn) =>
        btn.addEventListener("click", () =>
          select(current + Number(btn.dataset.step)),
        ),
      );
      $(".entries", vol).addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          select(current + (e.key === "ArrowDown" ? 1 : -1), { focus: true });
        }
      });
    });

    spines.forEach((b) =>
      b.addEventListener("click", () => {
        const isOpen = b.getAttribute("aria-expanded") === "true";
        open(isOpen ? "" : b.dataset.book, { scroll: !isOpen });
      }),
    );

    const fromUrl = new URLSearchParams(location.search).get("book");
    const valid = spines.map((b) => b.dataset.book);
    open(valid.includes(fromUrl) ? fromUrl : DEFAULT_BOOK);
  }

  /* ---------- 5b. Skills: RACI heatmap ----------
     Legend buttons highlight one letter in the matrix; hovering a cell marks its row
     and column (the crosshair). */
  function initRaci() {
    const table = $("[data-raci]");
    if (!table) return;
    const buttons = $$("[data-raci-filter]");

    const setFilter = (letter) => {
      if (letter) table.dataset.filter = letter;
      else delete table.dataset.filter;
      buttons.forEach((b) => {
        if (b.hasAttribute("aria-pressed"))
          b.setAttribute(
            "aria-pressed",
            String(b.dataset.raciFilter === letter && letter !== ""),
          );
      });
    };
    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        const letter = b.dataset.raciFilter;
        setFilter(letter && table.dataset.filter !== letter ? letter : "");
      }),
    );

    const clear = () =>
      $$(".is-cross, .is-here", table).forEach((el) =>
        el.classList.remove("is-cross", "is-here"),
      );
    table.addEventListener("pointerover", (e) => {
      const td = e.target.closest("td");
      if (!td || !table.contains(td)) return;
      clear();
      const row = td.parentElement;
      const col = td.cellIndex;
      td.classList.add("is-here");
      row.querySelector("th").classList.add("is-cross");
      $$("td", row).forEach((c) => c !== td && c.classList.add("is-cross"));
      $$("tr", table).forEach((tr) => {
        const cell = tr.children[col];
        if (!cell || cell === td) return;
        cell.classList.add("is-cross");
      });
    });
    table.addEventListener("pointerleave", clear);
  }

  /* ---------- 6. Carousels + lightbox ---------- */
  function initCarousels() {
    $$("[data-carousel]").forEach((root) => {
      const track = $("[data-carousel-track]", root);
      const slides = $$(".shots__slide", track);
      if (!slides.length) return;
      const label = $("[data-carousel-label]", root);
      const count = $("[data-carousel-count]", root);
      const status = $("[data-carousel-status]", root);
      const pipsWrap = $("[data-carousel-pips]", root);
      const titles = slides.map(
        (s, i) => s.dataset.title || `Screenshot ${i + 1}`,
      );
      let index = 0;

      const pips = titles.map((t, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "shots__pip";
        b.setAttribute(
          "aria-label",
          `Show ${t} (${i + 1} of ${slides.length})`,
        );
        b.addEventListener("click", () => go(i));
        if (pipsWrap) pipsWrap.append(b);
        return b;
      });

      const render = (announce) => {
        label.textContent = titles[index];
        count.textContent = `${index + 1} / ${slides.length}`;
        pips.forEach((p, i) =>
          p.setAttribute("aria-current", String(i === index)),
        );
        slides.forEach((s, i) => {
          const cur = i === index;
          s.setAttribute("aria-hidden", String(!cur));
          $$("button, a", s).forEach((el) => (el.tabIndex = cur ? 0 : -1));
        });
        if (announce)
          status.textContent = `${titles[index]}, ${index + 1} of ${slides.length}`;
      };

      function go(i) {
        index = (i + slides.length) % slides.length;
        track.scrollTo({
          left: slides[index].offsetLeft,
          behavior: reduceMotion.matches ? "auto" : "smooth",
        });
        render(true);
      }

      let settle;
      track.addEventListener(
        "scroll",
        () => {
          clearTimeout(settle);
          settle = setTimeout(() => {
            const i = Math.round(track.scrollLeft / track.clientWidth);
            if (i !== index && slides[i]) {
              index = i;
              render(true);
            }
          }, 90);
        },
        { passive: true },
      );
      $("[data-carousel-prev]", root).addEventListener("click", () =>
        go(index - 1),
      );
      $("[data-carousel-next]", root).addEventListener("click", () =>
        go(index + 1),
      );
      root.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(index - 1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          go(index + 1);
        }
      });
      window.addEventListener("resize", () =>
        track.scrollTo({ left: slides[index].offsetLeft }),
      );
      render(false);
    });
  }

  function initLightbox() {
    const triggers = $$("[data-lightbox]");
    if (!triggers.length || typeof HTMLDialogElement === "undefined") return;
    const dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.setAttribute("aria-labelledby", "lightbox-title");
    dialog.innerHTML = `
      <div class="lightbox__bar">
        <p class="lightbox__title" id="lightbox-title"></p>
        <button class="icon-btn" type="button" aria-label="Close image view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      </div>
      <img alt="" />`;
    document.body.append(dialog);
    const img = $("img", dialog);
    const title = $(".lightbox__title", dialog);
    let opener = null;
    $("button", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener(
      "click",
      (e) => e.target === dialog && dialog.close(),
    );
    dialog.addEventListener("close", () => opener && opener.focus());
    triggers.forEach((btn) =>
      btn.addEventListener("click", () => {
        const source = $("img", btn);
        opener = btn;
        img.src = btn.dataset.full || source.currentSrc || source.src; // full-size file when one exists
        img.alt = source.alt;
        title.textContent = btn.dataset.lightbox;
        dialog.showModal();
      }),
    );
  }

  /* ---------- 7. Forms ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function connectForm(form, cfg) {
    form.noValidate = true;
    const keys = Object.keys(cfg.rules);
    const target = (key) => $(`[data-field="${key}"]`, form);
    const errorFor = (key) =>
      document.getElementById(target(key).getAttribute("aria-describedby"));
    const submit = $('button[type="submit"]', form);
    const status = $(".form-status", form);
    const submitHtml = submit.innerHTML;

    const validateField = (key) => {
      const msg = cfg.rules[key](form);
      errorFor(key).textContent = msg;
      target(key).setAttribute("aria-invalid", msg ? "true" : "false");
      return !msg;
    };

    keys.forEach((key) => {
      const el = target(key);
      el.addEventListener("focusout", (e) => {
        if (el.contains(e.relatedTarget)) return;
        if (el.matches("input, textarea") && el.value) validateField(key);
      });
      const recheck = () =>
        el.getAttribute("aria-invalid") === "true" && validateField(key);
      el.addEventListener("input", recheck);
      el.addEventListener("change", recheck);
    });

    const setStatus = (type, html) => {
      status.className = `form-status${type ? ` form-status--${type}` : ""}`;
      status.innerHTML = html;
    };
    const setBusy = (busy) => {
      submit.disabled = busy;
      submit.setAttribute("aria-busy", String(busy));
      submit.innerHTML = busy
        ? '<span class="spinner" aria-hidden="true"></span>Sending…'
        : submitHtml;
    };
    const mailButton = (data) => {
      const href = `mailto:${SITE.email}?subject=${encodeURIComponent(cfg.subject(data))}&body=${encodeURIComponent(cfg.mailBody(data))}`;
      return `<a class="btn btn--outline" href="${escapeHtml(href)}">Open in email app</a>`;
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      setStatus("", "");
      const ok = keys.map(validateField).every(Boolean);
      if (!ok) {
        const bad = keys
          .map(target)
          .find((el) => el.getAttribute("aria-invalid") === "true");
        (bad.matches("input, textarea") ? bad : $("input", bad)).focus();
        return;
      }
      if (form.elements._gotcha && form.elements._gotcha.value) return; // honeypot

      const data = cfg.build(form);
      const name = escapeHtml(firstWord(data.name));
      if (!CONTACT_ENDPOINT) {
        setStatus("info", cfg.messages.notConfigured(name) + mailButton(data));
        return;
      }
      setBusy(true);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const res = await fetch(CONTACT_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({ ...data, _subject: cfg.subject(data) }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        form.reset();
        keys.forEach((k) => target(k).removeAttribute("aria-invalid"));
        if (cfg.onReset) cfg.onReset();
        setStatus(
          "success",
          cfg.messages.success(name, escapeHtml(data.email)),
        );
      } catch {
        setStatus("error", cfg.messages.error(name) + mailButton(data));
      } finally {
        clearTimeout(timer);
        setBusy(false);
      }
    });
  }

  function initForms() {
    const intake = $("#intake-form");
    const message = $("#message-form");
    const modes = $("[data-modes]");

    // ----- Mode switch (intake ↔ quick message)
    const setMode = (mode) => {
      if (!intake || !message || !modes) return;
      intake.hidden = mode !== "intake";
      message.hidden = mode !== "message";
      $$("[data-mode]", modes).forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.mode === mode)),
      );
    };
    if (modes) {
      modes.hidden = false;
      $$("[data-mode]", modes).forEach((b) =>
        b.addEventListener("click", () => setMode(b.dataset.mode)),
      );
      setMode(location.hash === "#message-form" ? "message" : "intake");
    }
    const focusLater = (el) =>
      setTimeout(
        () => el && el.focus({ preventScroll: true }),
        reduceMotion.matches ? 0 : 650,
      );
    // Every "Hire me" opens the intake form
    $$("[data-hire]").forEach((a) =>
      a.addEventListener("click", () => {
        setMode("intake");
        focusLater(
          $('input[name="type"]:checked', intake) ||
            $('input[name="type"]', intake),
        );
      }),
    );

    // ----- Project intake
    if (intake) {
      const label = $("[data-timeline-label]", intake);
      const timeline = intake.elements.timeline;
      const details = intake.elements.message;
      const sync = () => {
        const t = OPPORTUNITIES[intake.elements.type.value];
        label.textContent = t && t.event ? "Event date" : "Target start";
        timeline.placeholder =
          t && t.event ? "e.g. November 15, 2027" : "e.g. January 2027";
        details.placeholder = t
          ? t.placeholder
          : "Pick an engagement type above and I'll suggest what to include…";
      };
      intake.addEventListener(
        "change",
        (e) => e.target.name === "type" && sync(),
      );

      connectForm(intake, {
        rules: {
          type: (f) =>
            f.elements.type.value
              ? ""
              : "Please choose the type of engagement.",
          name: (f) =>
            f.elements.name.value.trim() ? "" : "Please add your name.",
          email: (f) => {
            const v = f.elements.email.value.trim();
            if (!v) return "Please add your email so I can reply.";
            return EMAIL_RE.test(v)
              ? ""
              : "Enter a valid email, like name@example.com.";
          },
          message: (f) => {
            const v = f.elements.message.value.trim();
            if (!v) return "Please share the scope and deliverables.";
            return v.length < 10
              ? "A little more detail, please — at least 10 characters."
              : "";
          },
        },
        build: (f) => ({
          kind: "hire",
          type: OPPORTUNITIES[f.elements.type.value].title,
          name: f.elements.name.value.trim(),
          email: f.elements.email.value.trim(),
          organization: f.elements.organization.value.trim(),
          timeline: f.elements.timeline.value.trim(),
          message: f.elements.message.value.trim(),
        }),
        subject: (d) =>
          `[${d.type}] Opportunity from ${d.name}${d.organization ? ` (${d.organization})` : ""}`,
        mailBody: (d) =>
          [
            `Opportunity type: ${d.type}`,
            d.organization ? `Organization: ${d.organization}` : null,
            d.timeline ? `Date / timeline: ${d.timeline}` : null,
            "",
            d.message,
            "",
            `— ${d.name} (${d.email})`,
          ]
            .filter((l) => l !== null)
            .join("\n"),
        onReset: sync,
        messages: {
          notConfigured: (n) =>
            `<strong>Not sent yet, ${n}.</strong>Direct sending isn't switched on, so your intake hasn't gone anywhere. Send it from your email app instead — it's all filled in.`,
          success: (n, email) =>
            `<strong>Intake received! Thank you, ${n} 🙌</strong>I'll review the scope and reply to ${email}.`,
          error: (n) =>
            `<strong>Sorry ${n}, your intake wasn't sent.</strong>Something went wrong on the way. Your details are still here — try again, or send them by email instead.`,
        },
      });
    }

    // ----- Quick message
    if (message) {
      const textarea = message.elements.message;
      const countEl = $("[data-count]", message);
      const counter = $("[data-counter]", message);
      const wrap = $("[data-starters]", message);
      counter.hidden = false;
      const update = () => (countEl.textContent = textarea.value.length);
      textarea.addEventListener("input", update);

      wrap.innerHTML = STARTERS.map(
        (s, i) =>
          `<button class="starter" type="button" data-starter="${i}"><span aria-hidden="true">${s.icon}</span> ${s.label}</button>`,
      ).join("");
      wrap.hidden = false;
      const texts = STARTERS.map((s) => s.text);
      $$("[data-starter]", wrap).forEach((btn) =>
        btn.addEventListener("click", () => {
          if (!textarea.value.trim() || texts.includes(textarea.value)) {
            textarea.value = STARTERS[Number(btn.dataset.starter)].text;
            textarea.dispatchEvent(new Event("input", { bubbles: true }));
          }
          textarea.focus({ preventScroll: true });
          textarea.setSelectionRange(
            textarea.value.length,
            textarea.value.length,
          );
        }),
      );

      connectForm(message, {
        rules: {
          name: (f) =>
            f.elements.name.value.trim()
              ? ""
              : "I'd love to know who I'm talking to — please add your name.",
          email: (f) => {
            const v = f.elements.email.value.trim();
            if (!v) return "Please add your email so I can reply.";
            return EMAIL_RE.test(v)
              ? ""
              : "That email doesn't look quite right — try something like name@example.com.";
          },
          message: (f) => {
            const v = f.elements.message.value.trim();
            if (!v) return "Don't be shy — write a message.";
            return v.length < 10
              ? "Just a little more, please — at least 10 characters."
              : "";
          },
        },
        build: (f) => ({
          kind: "message",
          name: f.elements.name.value.trim(),
          email: f.elements.email.value.trim(),
          message: f.elements.message.value.trim(),
        }),
        subject: (d) => `Portfolio message from ${d.name}`,
        mailBody: (d) => `${d.message}\n\n— ${d.name} (${d.email})`,
        onReset: update,
        messages: {
          notConfigured: (n) =>
            `<strong>Not sent yet, ${n}.</strong>Direct sending isn't switched on, so your message hasn't gone anywhere. Send it from your email app instead.`,
          success: (n, email) =>
            `<strong>Message sent! Thanks, ${n} 🎉</strong>I'll get back to you at ${email}.`,
          error: (n) =>
            `<strong>Sorry ${n}, your message wasn't sent.</strong>Something went wrong on the way. Your text is still here — try again, or send it by email instead.`,
        },
      });
    }
  }

  /* ---------- 8. Reveals, image fallbacks, boot ---------- */
  function initReveals() {
    const targets = $$("[data-reveal]");
    const groups = new Map();
    targets.forEach((el) => {
      const list = groups.get(el.parentElement) || [];
      list.push(el);
      groups.set(el.parentElement, list);
    });
    groups.forEach((list) =>
      list.forEach((el, i) =>
        el.style.setProperty("--reveal-delay", `${Math.min(i, 5) * 70}ms`),
      ),
    );

    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target); // once only
          }
        }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );
    targets.forEach((el) => io.observe(el));
  }

  function initImageFallbacks() {
    $$("img").forEach((img) => {
      const fail = () => {
        const alt = img.dataset.fallbackSrc;
        if (alt && img.getAttribute("src") !== alt) {
          img.src = alt;
          return;
        }
        img.classList.add("is-missing");
      };
      img.addEventListener("error", fail);
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src"))
        fail();
    });
  }

  $$("[data-year]").forEach(
    (el) => (el.textContent = new Date().getFullYear()),
  );
  $$("[data-js-only]").forEach((el) => (el.hidden = false));
  initBar();
  initSpotlight();
  initShelf();
  initRaci();
  initCarousels();
  initLightbox();
  initForms();
  initReveals();
  initImageFallbacks();

  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick);
  runScrollTasks();
})();
