(() => {
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------------------------------------------------------
  // Cursor
  // ---------------------------------------------------------
  const initCursor = () => {
    if (!canHover || window.mbCursor) {
      return;
    }

    if (typeof MouseFollower !== "undefined") {
      if (typeof gsap !== "undefined") {
        MouseFollower.registerGSAP(gsap);
      }

      window.mbCursor = new MouseFollower({
        speed: 0.42,
        ease: "expo.out",
        skewing: 0,
        skewingText: 0,
        skewingIcon: 0,
        stickDelta: 0.15,
        hideOnLeave: true,
        showTimeout: 0,
        hideTimeout: 150,
        stateDetection: {
          "-pointer":
            "a, button, .module-card, .why-row, .industry-tabs button, .choice-grid button, .step-next",
          "-hidden": "input, textarea, select",
        },
      });

      document.querySelectorAll("[data-cursor-text]").forEach((element) => {
        element.addEventListener("mouseenter", () => {
          window.mbCursor.setText(element.dataset.cursorText || "");
        });

        element.addEventListener("mouseleave", () => {
          window.mbCursor.removeText();
        });
      });

      return;
    }

    // Fallback cursor for cases where the Mouse Follower CDN is unavailable.
    const dot = document.createElement("div");
    dot.className = "mb-fallback-cursor";
    document.body.appendChild(dot);

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let targetX = x;
    let targetY = y;
    let animationFrame;

    const handlePointerMove = (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      if (animationFrame == null) animationFrame = requestAnimationFrame(render);
    };

    const render = () => {
      x += (targetX - x) * 0.22;
      y += (targetY - y) * 0.22;

      dot.style.transform =
        `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;

      const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.1;
      animationFrame = moving ? requestAnimationFrame(render) : null;
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });

    animationFrame = requestAnimationFrame(render);

    window.mbCursor = {
      destroy() {
        window.removeEventListener("pointermove", handlePointerMove);
        cancelAnimationFrame(animationFrame);
        dot.remove();
        window.mbCursor = null;
      },
    };
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCursor, { once: true });
  } else {
    initCursor();
  }

  const header = document.querySelector("[data-header]");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Animate only visible copy and restore its original inline typography afterwards.
  if ("IntersectionObserver" in window && !motionPreference.matches) {
    const textObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target;
        textObserver.unobserve(element);
        if (motionPreference.matches) continue;
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        let rank = 0;
        for (const node of nodes) {
          if (!node.textContent.trim() || node.parentElement.closest("a,button,[aria-hidden=true],svg")) continue;
          const fragment = document.createDocumentFragment();
          for (const part of node.textContent.split(/(\s+)/)) {
            if (!part.trim()) {
              fragment.append(part);
              continue;
            }
            const word = document.createElement("span");
            word.className = "blur-text-word";
            word.textContent = part;
            word.style.setProperty("--word-delay", Math.min(rank++ * 55, 550) + "ms");
            fragment.append(word);
          }
          node.replaceWith(fragment);
        }
        window.setTimeout(() => {
          element.querySelectorAll(".blur-text-word").forEach(word => word.replaceWith(word.textContent));
          element.normalize();
        }, 1300);
      }
    }, { threshold: 0.1 });
    document.querySelectorAll("main :is(h1,h2,h3,h4,p), footer :is(h2,h3,p)").forEach(el => textObserver.observe(el));
  }
  let lenis;

  let sectionFrame;
  const cancelSectionScroll = () => cancelAnimationFrame(sectionFrame);
  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    window.addEventListener(type, cancelSectionScroll, { passive: true });
  }

  function scrollToSection(target, centered = false) {
    cancelSectionScroll();
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const bounds = target.getBoundingClientRect();
    const offset = Math.max(header?.offsetHeight ?? 0, margin, centered ? (innerHeight - bounds.height) / 2 : 0);
    const start = window.scrollY;
    const end = Math.max(0, Math.min(start + bounds.top - offset, document.scrollingElement.scrollHeight - innerHeight));
    const place = (top) => {
      if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
      else window.scrollTo({ top, behavior: "instant" });
    };
    if (Math.abs(end - start) < 2) {
      place(end);
      return;
    }
    let began;
    const advance = (now) => {
      began ??= now;
      const duration = motionPreference.matches ? 450 : 1000;
      const progress = Math.min((now - began) / duration, 1);
      const eased = progress * progress * (3 - 2 * progress);
      place(start + (end - start) * eased);
      if (progress < 1) sectionFrame = requestAnimationFrame(advance);
    };
    sectionFrame = requestAnimationFrame(advance);
  }

  const sectionNavigationKey = "mbizapi.sectionNavigation";
  let arrival;
  try {
    const saved = sessionStorage.getItem(sectionNavigationKey);
    sessionStorage.removeItem(sectionNavigationKey);
    if (saved) arrival = new URL(saved);
  } catch { /* Native fragment navigation works without session storage. */ }

  if (arrival && !location.hash && arrival.origin === location.origin &&
      arrival.pathname === location.pathname && arrival.search === location.search) {
    history.replaceState(history.state, "", arrival.href);
    const finishArrival = () => requestAnimationFrame(() => {
      const target = document.getElementById(arrival.hash.slice(1));
      if (target) scrollToSection(target);
    });
    if (document.readyState === "complete") finishArrival();
    else window.addEventListener("load", finishArrival, { once: true });
  }

  document.querySelectorAll('a[href*="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const destination = new URL(anchor.href);
      if (!destination.hash || destination.origin !== location.origin || anchor.hasAttribute("download") ||
          (anchor.target && anchor.target !== "_self")) return;
      if (destination.pathname !== location.pathname || destination.search !== location.search) {
        try {
          sessionStorage.setItem(sectionNavigationKey, destination.href);
        } catch { return; }
        event.preventDefault();
        destination.hash = "";
        location.assign(destination.href);
        return;
      }

      const target = document.getElementById(destination.hash.slice(1));
      if (!target || target.hidden) return;

      event.preventDefault();
      if (location.hash !== destination.hash) history.pushState(history.state, "", destination.href);
      scrollToSection(target);
    });
  });

  // ---------------------------------------------------------
  // Mobile navigation
  // Touch devices use the native pointer; no custom cursor is
  // initialized there. The menu is a compact full-screen panel.
  // ---------------------------------------------------------
  const mobileMenu = document.querySelector("[data-mobile-menu]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const industryMenus = document.querySelectorAll(".industry-nav");

  industryMenus.forEach((menu) => {
    const summary = menu.querySelector("summary");

    document.addEventListener("click", (event) => {
      if (!menu.contains(event.target)) menu.open = false;
    });

    menu.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !menu.open) return;
      menu.open = false;
      summary.focus();
    });
  });

  if (mobileMenu && menuToggle) {
    const mobileLinks = mobileMenu.querySelectorAll("a");
    const mobileIndustryMenu = mobileMenu.querySelector(".industry-nav");

    const setMenu = (open) => {
      mobileMenu.classList.toggle("is-open", open);
      mobileMenu.setAttribute("aria-hidden", String(!open));
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.classList.toggle("mobile-menu-open", open);
      if (!open && mobileIndustryMenu) mobileIndustryMenu.open = false;
    };

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.addEventListener("click", () => {
      setMenu(!mobileMenu.classList.contains("is-open"));
    });

    mobileLinks.forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 950) {
        setMenu(false);
      }
    }, { passive: true });
  }

  // ---------------------------------------------------------
  // Adaptive navigation theme
  // The navbar changes only its own surface, type and logo.
  // ---------------------------------------------------------
  const navSections = Array.from(document.querySelectorAll("[data-nav-section]"));
  const navSectionsTopmostFirst = [...navSections].reverse();

  const updateNavigationTheme = () => {
    if (!header) {
      return;
    }

    const headerHeight = header.getBoundingClientRect().height;
    const probeY = Math.min(
      window.innerHeight - 1,
      Math.max(1, headerHeight * 0.5),
    );

    // Prefer explicit page sections. This is what the home page uses and
    // keeps every page on the same light/dark navigation system.
    // Multiple pages can have a page wrapper plus nested sections. Prefer
    // the most specific (last) matching section so a nested dark section
    // can correctly override a light page wrapper.
    const activeSection = navSectionsTopmostFirst.find((section) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= probeY && rect.bottom > probeY;
    });

    header.toggleAttribute("data-ledger", !!activeSection?.matches(".product-hero"));
    if (activeSection) {
      const isDark =
        activeSection.dataset.navTheme === "dark" ||
        activeSection.classList.contains("section-dark");

      header.dataset.theme = isDark ? "dark" : "light";
      return;
    }

    // Fallback for future pages: inspect the element directly beneath the
    // navbar. A dark page section automatically switches the navbar to its
    // white-logo/white-type state.
    const probeX = Math.round(window.innerWidth / 2);
    const probeElement = document.elementFromPoint(probeX, Math.min(probeY + 2, window.innerHeight - 1));
    const darkOwner = probeElement?.closest("[data-nav-theme=dark], .section-dark, .pricing-expert, .sp-packages, .sp-solutions, .sp-more");

    header.dataset.theme = darkOwner ? "dark" : "light";
  };

  let navigationFrame = null;
  const scheduleNavigationThemeUpdate = () => {
    if (navigationFrame !== null) {
      return;
    }

    navigationFrame = requestAnimationFrame(() => {
      navigationFrame = null;
      header?.classList.toggle("scrolled", window.scrollY > 30);
      updateNavigationTheme();
    });
  };

  window.addEventListener("scroll", scheduleNavigationThemeUpdate, { passive: true });
  window.addEventListener("resize", scheduleNavigationThemeUpdate, { passive: true });
  scheduleNavigationThemeUpdate();

  // ---------------------------------------------------------
  // Privacy notice
  // Shows once per browser until the visitor dismisses it.
  // ---------------------------------------------------------
  const privacyBanner = document.querySelector("[data-privacy-banner]");
  const privacyDismiss = privacyBanner?.querySelector("[data-privacy-dismiss]");
  const privacyStorageKey = "mbizapi-privacy-notice-dismissed";

  if (privacyBanner && window.self === window.top) {
    let dismissed = false;

    try {
      dismissed = window.localStorage.getItem(privacyStorageKey) === "1";
    } catch {
      dismissed = false;
    }

    if (!dismissed) {
      privacyBanner.hidden = false;
      requestAnimationFrame(() => privacyBanner.classList.add("is-visible"));
    }

    privacyDismiss?.addEventListener("click", () => {
      privacyBanner.classList.remove("is-visible");

      try {
        window.localStorage.setItem(privacyStorageKey, "1");
      } catch {
        // Ignore storage restrictions; the banner can still be dismissed.
      }

      window.setTimeout(() => {
        privacyBanner.hidden = true;
      }, 450);
    });
  }

  initIndustryReview();

  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  // ---------------------------------------------------------
  // Smooth scrolling
  // ---------------------------------------------------------
  if (typeof Lenis !== "undefined" && !motionPreference.matches) {
    lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.1,
    });

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // ---------------------------------------------------------
  // Hero animation
  // ---------------------------------------------------------
  gsap.to(".hero .reveal", {
    opacity: 1,
    y: 0,
    duration: 1.05,
    stagger: 0.08,
    delay: 0.15,
    ease: "power3.out",
  });

  // ---------------------------------------------------------
  // Scroll reveals
  // ---------------------------------------------------------
  gsap.utils
    .toArray(
      ".section-kicker, .display, .large-copy, .disconnect, .system-map, " +
        ".module-card, .industry-switcher, .why-row, .step, .estimator, " +
        ".expert-inner > *, .closing-inner > *",
    )
    .forEach((element) => {
      gsap.to(element, {
        opacity: 1,
        y: 0,
        duration: 0.85,
        ease: "power3.out",
        scrollTrigger: {
          trigger: element,
          start: "top 86%",
          once: true,
        },
      });
    });

  // ---------------------------------------------------------
  // Subtle parallax
  // Keeps the site feeling dimensional without changing layout.
  // Disabled for touch devices and reduced-motion users.
  // ---------------------------------------------------------
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canParallax = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;

  if (!reduceMotion && canParallax) {
    const parallaxItems = [
      { selector: ".hero-minimal-grid", y: -70, start: "top bottom", end: "bottom top" },
      { selector: ".erp-visual", yPercent: 7, start: "top bottom", end: "bottom top" },
      { selector: ".connect .system-map", yPercent: -6, start: "top bottom", end: "bottom top" },
      { selector: ".modules-intro", yPercent: -3, start: "top bottom", end: "bottom top" },
      { selector: ".industry-switcher", yPercent: 4, start: "top bottom", end: "bottom top" },
      { selector: ".why-head", yPercent: -3, start: "top bottom", end: "bottom top" },
      { selector: ".how-head", yPercent: 3, start: "top bottom", end: "bottom top" },
      { selector: ".estimate-head", yPercent: -2.5, start: "top bottom", end: "bottom top" },
    ];

    parallaxItems.forEach(({ selector, y, yPercent, start, end }) => {
      gsap.utils.toArray(selector).forEach((element) => {
        gsap.to(element, {
          ...(yPercent !== undefined ? { yPercent } : { y }),
          ease: "none",
          scrollTrigger: {
            trigger: element,
            start,
            end,
            scrub: 1.1,
            invalidateOnRefresh: true,
          },
        });
      });
    });
  }

  // ---------------------------------------------------------
  // Non-home page motion system
  // Keeps the homepage animation code untouched. Solutions, Pricing,
  // Industries and Privacy get a shared, restrained scroll-in system.
  // ---------------------------------------------------------
  const nonHomePage = document.querySelector(
    ".solutions-page, .pricing-page, .industries-page, .privacy-page",
  );

  if (nonHomePage && !reduceMotion) {
    const pageRoots = document.querySelectorAll(
      ".solutions-page, .pricing-page, .industries-page, .privacy-page",
    );

    pageRoots.forEach((page) => page.classList.add("motion-ready"));

    // Hero content: immediate but soft entrance.
    const heroGroups = [
      ".solutions-page .sp-hero .sp-kicker",
      ".solutions-page .sp-hero h1",
      ".solutions-page .sp-hero .sp-lead",
      ".solutions-page .sp-hero .sp-orbit",
      ".pricing-page .pricing-kicker",
      ".pricing-page .pricing-hero h1",
      ".pricing-page .pricing-hero-copy > p",
      ".pricing-page .pricing-proof",
      ".pricing-page .pricing-hero-orbit",
      ".industries-page .ip-hero .eyebrow",
      ".industries-page .ip-hero h1",
      ".industries-page .ip-hero-inner > p",
      ".industries-page .ip-hero-link",
      ".industries-page .ip-hero-orbit",
      ".privacy-page .section-kicker",
      ".privacy-page h1",
      ".privacy-page .large-copy",
    ];

    heroGroups.forEach((selector, index) => {
      gsap.utils.toArray(selector).forEach((el) => {
        gsap.fromTo(
          el,
          { autoAlpha: 0, y: index % 2 === 0 ? 24 : 34 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.9,
            delay: Math.min(index * 0.035, 0.2),
            ease: "power3.out",
          },
        );
      });
    });

    // Generic scroll reveals. These are page-specific selectors only.
    const revealGroups = [
      ".solutions-page .sp-section-head",
      ".solutions-page .package-card",
      ".solutions-page .comparison-row",
      ".solutions-page .solution-card",
      ".solutions-page .industry-card",
      ".solutions-page .sp-more",
      ".pricing-page .pricing-section-head",
      ".pricing-page .pricing-estimator-shell",
      ".pricing-page .estimate-assurance",
      ".pricing-page .pricing-expert-inner > *",
      ".pricing-page .pricing-expert-proof",
      ".pricing-page .pricing-bottom > *",
      ".industries-page .ip-section-intro",
      ".industries-page .ip-industry-card",
      ".industries-page .ip-process-head > *",
      ".industries-page .ip-process-grid article",
      ".industries-page .ip-many-inner > *",
      ".privacy-page .privacy-page-grid article",
      ".privacy-page .privacy-page-note",
    ];

    revealGroups.forEach((selector) => {
      gsap.utils.toArray(selector).forEach((el) => {
        gsap.fromTo(
          el,
          { autoAlpha: 0, y: 38 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          },
        );
      });
    });

    // Stagger repeated grids for a more deliberate reveal.
    [
      [".solutions-page .package-card", 0.1],
      [".solutions-page .solution-card", 0.07],
      [".solutions-page .industry-card", 0.07],
      [".industries-page .ip-industry-card", 0.06],
      [".industries-page .ip-review-grid article", 0.08],
      [".industries-page .ip-process-grid article", 0.08],
      [".privacy-page .privacy-page-grid article", 0.08],
    ].forEach(([selector, stagger]) => {
      const items = gsap.utils.toArray(selector);
      if (!items.length) return;
      gsap.set(items, { autoAlpha: 0, y: 28 });
      ScrollTrigger.create({
        trigger: items[0].closest("section, .solutions-page, .industries-page, .privacy-page") || items[0],
        start: "top 84%",
        once: true,
        onEnter: () => {
          gsap.to(items, {
            autoAlpha: 1,
            y: 0,
            duration: 0.7,
            stagger,
            ease: "power3.out",
          });
        },
      });
    });

    // Subtle depth on non-home pages only.
    if (window.matchMedia("(min-width: 768px) and (pointer: fine)").matches) {
      const pageParallax = [
        [".solutions-page .sp-orbit", -5],
        [".pricing-page .pricing-flow", 3],
        [".pricing-page .pricing-hero-orbit", -5],
        [".pricing-page .pricing-expert-grid-bg", 4],
        [".industries-page .ip-hero-orbit", -5],
        [".industries-page .ip-many-mark", 5],
      ];

      pageParallax.forEach(([selector, amount]) => {
        gsap.utils.toArray(selector).forEach((el) => {
          gsap.to(el, {
            yPercent: amount,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.2,
            },
          });
        });
      });
    }
  }

  // ---------------------------------------------------------
  // Minimal ERP hero animation
  // ---------------------------------------------------------
  const erpVisual = document.querySelector(".erp-visual");

  if (erpVisual) {
    const nodes = erpVisual.querySelectorAll(".erp-node");
    const connectors = erpVisual.querySelectorAll(".erp-connector");

    gsap.fromTo(
      ".erp-ring",
      { scale: 0.96, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 1.2,
        delay: 0.25,
        ease: "power3.out",
        stagger: 0.08,
      },
    );

    gsap.fromTo(
      ".erp-core",
      { opacity: 0, scale: 0.94 },
      {
        opacity: 1,
        scale: 1,
        duration: 0.85,
        delay: 0.45,
        ease: "power3.out",
      },
    );

    gsap.fromTo(
      nodes,
      { opacity: 0, y: 10 },
      {
        opacity: 1,
        y: 0,
        duration: 0.7,
        delay: 0.55,
        stagger: 0.07,
        ease: "power3.out",
      },
    );

    gsap.fromTo(
      connectors,
      { opacity: 0, scaleX: 0, scaleY: 0 },
      {
        opacity: 1,
        scaleX: 1,
        scaleY: 1,
        duration: 0.7,
        delay: 0.8,
        stagger: 0.05,
        ease: "power2.out",
      },
    );

    gsap.to(".erp-core", {
      y: -3,
      repeat: -1,
      yoyo: true,
      duration: 3.5,
      ease: "sine.inOut",
      delay: 1.2,
    });
  }

  // ---------------------------------------------------------
  // Industry tabs
  // ---------------------------------------------------------
  const industry = document.querySelector("[data-industry]");

  if (industry) {
    const tabs = industry.querySelectorAll("[data-industry-tab]");
    const panels = industry.querySelectorAll("[data-industry-panel]");

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const key = tab.dataset.industryTab;

        tabs.forEach((item) => {
          item.classList.toggle("active", item === tab);
        });

        panels.forEach((panel) => {
          panel.classList.toggle(
            "active",
            panel.dataset.industryPanel === key,
          );
        });
      });
    });
  }

  // ---------------------------------------------------------
  // Price estimator
  // ---------------------------------------------------------
  // Editable Question 3 options only. No prices are defined here.
  // Other retains the original options on each estimator.
  const industryModuleOptions = {
      Transport: [["Accounting", "Accounting"], ["Billing", "Billing, GST Billing"], ["Inventory", "Inventory"], ["GST", "e-Invoice, e-Way"], ["Freight", "Freight Management"], ["Fleet", "Fleet Management"], ["DOC", "Documents : Memo, LR etc."], ["CUST", "Trip A/c, Supplier Bill"]],
      Trading: [["Accounting", "Accounting"], ["Billing", "GST Billing"], ["Inventory", "Inventory"], ["Purchase", "Purchase Management"], ["GST", "e-Invoice, e-Way"], ["DOC", "Sales Process"], ["CUST", "CRM"]],
      Distribution: [["Accounting", "Accounting"], ["Billing", "GST Billing"], ["Inventory", "Inventory"], ["Orders", "Order Management"], ["Dispatch", "Dispatch Management"], ["GST", "e-Invoice, e-Way"]],
      Retail: [["Accounting", "Accounting"], ["Billing", "GST Billing"], ["Inventory", "Stock Management"], ["CRM", "CRM"], ["GST", "e-Invoice, e-Way"]],
      Manufacturing: [["Production", "Production Management"], ["Materials", "Raw Material Management"], ["Inventory", "Inventory"], ["Costing", "Costing"], ["Accounting", "Accounting"], ["GST", "e-Invoice, e-Way"], ["DOC", "Quality Control"], ["CUST", "CRM"]],
      Mining: [["Royalty", "Royalty Management"], ["Materials", "Material Management"], ["Dispatch", "Dispatch Management"], ["Weighment", "Weighment"], ["Accounting", "Accounting"], ["DOC", "Blasting, Breaking, Crushing"], ["CUST", "Transportation"]]
  };

  const createIndustryModuleRenderer = (grid, wrapText) => {
    if (!grid) return () => {};
    const original = [...grid.children].map((label) => label.cloneNode(true));
    return (industry) => {
      const options = industryModuleOptions[industry];
      if (!options) {
        grid.replaceChildren(...original.map((label) => label.cloneNode(true)));
        return;
      }
      grid.replaceChildren(...options.map(([value, text]) => {
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = value;
        label.append(input, document.createTextNode(" "));
        if (wrapText) {
          const span = document.createElement("span");
          span.textContent = text;
          label.append(span);
        } else {
          label.append(document.createTextNode(text));
        }
        return label;
      }));
    };
  };

  // Shared estimator: edit pricing and workflow here for BOTH pages.
  const calculateEstimatorPrice = (answers) => {
      const team = answers.step2 || "1-3";

      let basePrice = team === "1-3" ? 12000
          : team === "4-10" ? 24000
              : team === "11-25" ? 42000 : 65000;

      const modeMultiplier = answers.step4 === "online" ? 1.15 : 1;

      let xProduct = "-";
      if (answers.step1 === "Transport") {
          basePrice = 3000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 1500 : team === "11-25" ? 5000 : 12000;
          (answers.modules || []).forEach((row) => {
              if (row === "Freight" || row === "CUST") { xProduct = "Enterprise"; }
              if (row === "Accounting" && xProduct != "Enterprise") { xProduct = "Professional"; }
              if (row === "Inventory" && xProduct === "-") { xProduct = "Standard"; }
          });
          if (answers.step4 === "online") {
              if (xProduct === "Standard") { basePrice = 5000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 3000 : team === "11-25" ? 10000 : 24000; }
              if (xProduct === "Professional") { basePrice = 7000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 6000 : team === "11-25" ? 20000 : 48000; }
              if (xProduct === "Enterprise") { basePrice = 9000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 9000 : team === "11-25" ? 30000 : 72000; }
          } else {
              basePrice = team === "1-3" ? 25000 : team === "4-10" ? 35000 : team === "11-25" ? 55000 : 85000;
          }
      }
      if (answers.step1 === "Trading") {
          basePrice = 1800; basePrice += team === "1-3" ? 0 : team === "4-10" ? 1500 : team === "11-25" ? 5000 : 12000;
          (answers.modules || []).forEach((row) => {
              if (row === "CUST") { xProduct = "Enterprise"; }
              if (row === "Accounting" && xProduct != "Enterprise") { xProduct = "Professional"; }
              if (row === "Inventory" && xProduct === "-") { xProduct = "Standard"; }
          });
          if (answers.step4 === "online") {
              if (xProduct === "Standard") { basePrice = 5000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 3000 : team === "11-25" ? 10000 : 24000; }
              if (xProduct === "Professional") { basePrice = 7000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 6000 : team === "11-25" ? 20000 : 48000; }
              if (xProduct === "Enterprise") { basePrice = 9000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 9000 : team === "11-25" ? 30000 : 72000; }
          } else {
              basePrice = team === "1-3" ? 18000 : team === "4-10" ? 35000 : team === "11-25" ? 55000 : 85000;
          }
      }
      if (answers.step1 === "Distribution") {
          basePrice = 3000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 1500 : team === "11-25" ? 5000 : 12000;
          (answers.modules || []).forEach((row) => {
              if (row === "Dispatch") { xProduct = "Enterprise"; }
              if (row === "Accounting" && xProduct != "Enterprise") { xProduct = "Professional"; }
              if (row === "Inventory" && xProduct === "-") { xProduct = "Standard"; }
          });
          if (answers.step4 === "online") {
              if (xProduct === "Standard") { basePrice = 5000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 3000 : team === "11-25" ? 10000 : 24000; }
              if (xProduct === "Professional") { basePrice = 7000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 6000 : team === "11-25" ? 20000 : 48000; }
              if (xProduct === "Enterprise") { basePrice = 9000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 9000 : team === "11-25" ? 30000 : 72000; }
          } else {
              basePrice = team === "1-3" ? 25000 : team === "4-10" ? 35000 : team === "11-25" ? 55000 : 85000;
          }
      }
      if (answers.step1 === "Retail") {
          basePrice = 1800; basePrice += team === "1-3" ? 0 : team === "4-10" ? 1500 : team === "11-25" ? 5000 : 12000;
          (answers.modules || []).forEach((row) => {
              if (row === "CRM") { xProduct = "Enterprise"; }
              if (row === "Accounting" && xProduct != "Enterprise") { xProduct = "Professional"; }
              if (row === "Inventory" && xProduct === "-") { xProduct = "Standard"; }
          });
          if (answers.step4 === "online") {
              if (xProduct === "Standard") { basePrice = 5000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 3000 : team === "11-25" ? 10000 : 24000; }
              if (xProduct === "Professional") { basePrice = 7000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 6000 : team === "11-25" ? 20000 : 48000; }
              if (xProduct === "Enterprise") { basePrice = 9000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 9000 : team === "11-25" ? 30000 : 72000; }
          } else {
              basePrice = team === "1-3" ? 25000 : team === "4-10" ? 35000 : team === "11-25" ? 55000 : 85000;
          }
      }
      if (answers.step1 === "Manufacturing") {
          basePrice = 5000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 1500 : team === "11-25" ? 5000 : 12000;
          (answers.modules || []).forEach((row) => {
              if (row === "Production" || row === "Costing" || row === "DOC" || row === "CUST") { xProduct = "Enterprise"; }
              if (row === "Accounting" && xProduct != "Enterprise") { xProduct = "Professional"; }
              if (row === "Inventory" && xProduct === "-") { xProduct = "Standard"; }
          });
          if (answers.step4 === "online") {
              if (xProduct === "Standard") { basePrice = 5000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 3000 : team === "11-25" ? 10000 : 24000; }
              if (xProduct === "Professional") { basePrice = 7000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 6000 : team === "11-25" ? 20000 : 48000; }
              if (xProduct === "Enterprise") { basePrice = 9000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 9000 : team === "11-25" ? 30000 : 72000; }
          } else {
              basePrice = team === "1-3" ? 25000 : team === "4-10" ? 35000 : team === "11-25" ? 55000 : 85000;
          }
      }
      if (answers.step1 === "Mining") {
          basePrice = 5000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 1500 : team === "11-25" ? 5000 : 12000;
          (answers.modules || []).forEach((row) => {
              if (row === "DOC" || row === "CUST") { xProduct = "Enterprise"; }
              if (row === "Accounting" && xProduct != "Enterprise") { xProduct = "Professional"; }
              if (row === "Inventory" && xProduct === "-") { xProduct = "Standard"; }
          });
          if (answers.step4 === "online") {
              if (xProduct === "Standard") { basePrice = 5000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 3000 : team === "11-25" ? 10000 : 24000; }
              if (xProduct === "Professional") { basePrice = 7000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 6000 : team === "11-25" ? 20000 : 48000; }
              if (xProduct === "Enterprise") { basePrice = 9000; basePrice += team === "1-3" ? 0 : team === "4-10" ? 9000 : team === "11-25" ? 30000 : 72000; }
          } else {
              basePrice = team === "1-3" ? 25000 : team === "4-10" ? 35000 : team === "11-25" ? 55000 : 85000;
          }
      }
      return Math.round(basePrice) + "/- p.a.";
  };

  const initEstimator = (root, pricingPage = false) => {
    if (!root) return;
    const attr = (name) => `[data-${pricingPage ? "p" : ""}${name}]`;
    const panels = root.querySelectorAll(attr("step-panel"));
    const grid = root.querySelector(pricingPage ? ".pricing-check-grid" : ".check-grid");
    const renderModules = createIndustryModuleRenderer(grid, pricingPage);
    const progress = root.querySelector(attr("progress"));
    const stepLabel = root.querySelector(attr("step"));
    const result = root.querySelector(attr("result"));
    const price = root.querySelector(attr("price"));
    const summary = root.querySelector(attr("summary"));
    const tags = root.querySelector(attr("tags"));
    let currentStep = 1;
    const answers = {};

    const showStep = (step) => {
      currentStep = step;
      panels.forEach((panel) => panel.classList.toggle("active", Number(panel.getAttribute(attr("step-panel").slice(1, -1))) === step));
      result.classList.remove("visible");
      stepLabel.textContent = step;
      progress.style.width = `${step / panels.length * 100}%`;
      if (pricingPage) scrollToSection(root, true);
    };

    const showResult = () => {
      price.textContent = calculateEstimatorPrice(answers).toLocaleString("en-IN");
      const modules = answers.modules || [];
      const team = answers.step2 || "1-3";
      if (summary) summary.textContent = `${answers.step4 === "online" ? "801 online" : "603 local"} setup, for a ${team}-person team, with ${modules.length} connected business area${modules.length === 1 ? "" : "s"}. This is an indicative planning estimate, not a final quotation.`;
      if (tags) {
        tags.replaceChildren();
        [answers.step1, answers.step4 === "online" ? "801 · Online" : "603 · Local", ...modules.slice(0, 4)].filter(Boolean).forEach((tag) => {
          const span = document.createElement("span");
          span.textContent = tag;
          tags.appendChild(span);
        });
      }
      if (pricingPage) panels.forEach((panel) => panel.classList.remove("active"));
      result.classList.add("visible");
      gsap.fromTo(result, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: pricingPage ? .65 : .6, ease: "power3.out" });
      if (pricingPage) scrollToSection(root, true);
    };

    root.querySelectorAll(pricingPage ? ".pricing-choice-grid button" : ".choice-grid button").forEach((button) => {
      button.addEventListener("click", () => {
        const panel = button.closest(attr("step-panel"));
        const step = Number(panel.getAttribute(attr("step-panel").slice(1, -1)));
        if (step !== currentStep) return;
        button.parentElement.querySelectorAll("button").forEach((item) => item.classList.remove("selected"));
        button.classList.add("selected");
        answers[`step${step}`] = button.getAttribute(attr("value").slice(1, -1));
        if (step === 1) {
          renderModules(answers.step1);
          delete answers.modules;
        }
        if (step < panels.length) showStep(step + 1);
        else showResult();
      });
    });

    root.querySelectorAll(attr("next")).forEach((button) => {
      button.addEventListener("click", () => {
        if (currentStep !== 3) return;
        answers.modules = [...grid.querySelectorAll("input:checked")].map((input) => input.value);
        showStep(currentStep + 1);
      });
    });

    root.querySelector(attr("restart"))?.addEventListener("click", () => {
      Object.keys(answers).forEach((key) => delete answers[key]);
      root.querySelectorAll("button.selected").forEach((button) => button.classList.remove("selected"));
      renderModules(undefined);
      showStep(1);
    });
  };

  initEstimator(document.querySelector("[data-estimator]"));
  initEstimator(document.querySelector("[data-pricing-estimator]"), true);

  function initIndustryReview() {
    const root=document.querySelector('.industries-page');
    if(!root) return;
    const data={
      transport:{kicker:'TRANSPORT BUSINESS',symbol:'↗',title:'Transport',lead:'Bring the commercial and operational side of a transport business closer together, so movement, billing and business records don\'t live in disconnected processes.',callout:'One connected view of the work behind every movement.',pressure:'Transport businesses coordinate recurring movements, customer requirements, freight transactions, billing and financial records at the same time.',helps:'MBizapi connects the relevant ERP workflows so information can move from day-to-day transport activity into billing, accounting, reporting and follow-up without rebuilding it in separate systems.',foundation:'Accounting, Billing & GST, Inventory, Transport, CRM and Reports can form one connected operating layer for the business.',placeholder:'Check the lorry receipt and delivery confirmation before raising a freight bill.',fit:'Best suited to businesses that need a connected view across movements, commercial activity and finance.'},
      trading:{kicker:'TRADING BUSINESS',symbol:'⇄',title:'Trading',lead:'Keep purchasing, sales, inventory and financial control connected as products move through the business.',callout:'A clearer link between buying, selling, stock and money.',pressure:'Trading businesses depend on accurate purchase and sales records, stock visibility, margins, customer and supplier follow-up and timely financial information.',helps:'MBizapi brings the commercial and accounting side closer to inventory and reporting, helping teams work from connected information instead of maintaining separate versions of the same transaction.',foundation:'Accounting, Billing & GST, Inventory, CRM and Reports provide the core foundation, with other workflows layered around the trading cycle.',placeholder:'Compare purchases, sales and stock movements before reviewing the customer balance.',fit:'Best suited to businesses where purchase-to-sale movement and financial visibility need to stay closely connected.'},
      distribution:{kicker:'DISTRIBUTION BUSINESS',symbol:'◇',title:'Distribution',lead:'Coordinate orders, stock, dispatch and collections around one connected business system.',callout:'From order to dispatch to collection — connected.',pressure:'Distribution teams manage high transaction volume across orders, inventory, dispatch, customers, suppliers and collections.',helps:'MBizapi can connect inventory and billing activity with accounting, CRM and reporting so teams have a common operational base as products move through the distribution cycle.',foundation:'Inventory, Billing & GST, Accounting, CRM, Reports and relevant transport workflows create the core operating layer.',placeholder:'Follow an order through dispatch and review outstanding collections.',fit:'Best suited to businesses where stock movement, customer orders and financial follow-up happen at scale.'},
      manufacturing:{kicker:'MANUFACTURING BUSINESS',symbol:'⌁',title:'Manufacturing',lead:'Bring material movement, production activity, costing and business reporting closer together.',callout:'Connect what you make with what it costs and what it earns.',pressure:'Manufacturing operations need visibility across materials, production activity, inventory, costing, sales, purchases and financial reporting.',helps:'MBizapi provides a connected ERP foundation so operational information can feed the commercial and accounting side of the business instead of being isolated in separate processes.',foundation:'Accounting, Inventory, Billing & GST, Reports and connected operational workflows form the starting layer for a manufacturing setup.',placeholder:'Review material purchases alongside stock records and GST billing.',fit:'Best suited to manufacturers that want operational and financial information to stay connected as production moves.'},
      mining:{kicker:'MINING BUSINESS',symbol:'◈',title:'Mining',lead:'Organise the records and movement behind mining operations while keeping billing, inventory and finance connected.',callout:'Bring operational movement and commercial records into one view.',pressure:'Mining operations can involve recurring material movement, inventory records, customer or supplier transactions, billing and detailed operational reporting.',helps:'MBizapi can provide a connected base for the business records behind those activities, linking operational information with billing, accounting, inventory and reporting.',foundation:'Accounting, Inventory, Billing & GST, Reports and relevant movement workflows form the initial ERP foundation.',placeholder:'Trace material movements alongside royalty records and customer billing.',fit:'Best suited to mining businesses that need stronger continuity between operational records and commercial/financial processes.'},
      retail:{kicker:'RETAIL BUSINESS',symbol:'□',title:'Retail',lead:'Keep purchasing, sales, stock and customer activity connected across the everyday retail operation.',callout:'Make everyday retail activity part of the same business system.',pressure:'Retail teams need quick, reliable visibility across purchases, sales, inventory, customers, suppliers and financial records.',helps:'MBizapi can connect those recurring transactions to accounting and reporting, giving the business a shared base instead of fragmented operational records.',foundation:'Accounting, Billing & GST, Inventory, CRM and Reports create the core foundation for a retail setup.',placeholder:'Check billed items against stock movements and review daily sales.',fit:'Best suited to retailers that want day-to-day transactions and back-office control to operate from connected information.'}
    };
    const buttons=[...root.querySelectorAll('[data-industry]')];
    const fields={kicker:'[data-detail-kicker]',symbol:'[data-detail-symbol]',title:'[data-detail-title]',lead:'[data-detail-lead]',callout:'[data-detail-callout]',pressure:'[data-detail-pressure]',helps:'[data-detail-helps]',foundation:'[data-detail-foundation]',placeholder:'[data-detail-placeholder]',fit:'[data-detail-fit]'};
    const counter=root.querySelector('[data-detail-counter]');
    const detail = root.querySelector('#industry-detail');
    const detailLink = root.querySelector('[data-industry-detail-link]');
    const detailLabel = root.querySelector('[data-industry-detail-label]');
    let reviewScrollFrame;

    function render(key) {
      const d=data[key];
      Object.entries(fields).forEach(([k,sel])=>{const el=root.querySelector(sel);if(el)el.textContent=d[k];});
      const index=buttons.findIndex(b=>b.dataset.industry===key)+1;
      if(counter) counter.textContent=String(index).padStart(2,'0')+' / '+String(buttons.length).padStart(2,'0');
      buttons.forEach((button) => {
        const selected = button.dataset.industry === key;
        button.classList.toggle('is-active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      detailLink.href = `${key}-erp`;
      detailLabel.textContent = `Explore ${d.title} ERP`;
      detail.hidden = false;
    }

    buttons.forEach((button) => {
      button.setAttribute('aria-controls', detail.id);
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        const key = button.dataset.industry;
        const wasHidden = detail.hidden;
        render(key);

        const url = new URL(window.location.href);
        url.searchParams.set('industry', key);
        url.hash = detail.id;
        window.history.replaceState(window.history.state, '', url);

        if (wasHidden) {
          window.ScrollTrigger?.refresh();
        }
        cancelAnimationFrame(reviewScrollFrame);
        reviewScrollFrame = requestAnimationFrame(() => {
          // Measure the review after the revealed content and scroll triggers settle.
          lenis?.resize();
          detail.focus({ preventScroll: true });
          scrollToSection(detail);
        });
      });
    });

    const requestedIndustry = new URLSearchParams(window.location.search).get('industry');
    if (Object.hasOwn(data, requestedIndustry)) render(requestedIndustry);
  }
})();
