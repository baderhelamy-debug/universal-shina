(() => {
  "use strict";

  const CART_STORAGE_KEY = "universal_shina_cart_v7";
  const LEGACY_CART_KEYS = ["universal_shina_cart_v4", "universal_shina_cart_v3", "universal_shina_cart_v2", "universal_shina_cart_v1"];

  const VEHICLE_LABELS = {
    sedan: "Легковой автомобиль",
    suv: "Кроссовер / SUV",
    commercial: "Микроавтобус / Коммерческий"
  };

  const CATEGORY_LABELS = {
    all: "Все категории",
    passenger: "Легковые шины",
    truck: "Грузовые шины",
    special: "Спецтехника",
    wheels: "Диски"
  };

  const FEATURED_DEFAULT_IDS = ["p-01", "p-02", "p-03", "p-05", "p-10", "w-02", "w-05", "t-01"];

  const TOMSK_CARS = [
    { id: "rio-solaris", label: "Kia Rio, Solaris, Vesta", size: "185/65 R15", category: "passenger", width: "185", profile: "65", diameter: "R15" },
    { id: "corolla-polo", label: "Toyota Corolla, VW Polo", size: "195/65 R15", category: "passenger", width: "195", profile: "65", diameter: "R15" },
    { id: "octavia-mazda3", label: "Skoda Octavia, Mazda 3", size: "205/55 R16", category: "passenger", width: "205", profile: "55", diameter: "R16" },
    { id: "camry", label: "Toyota Camry", size: "205/65 R16", category: "passenger", width: "205", profile: "65", diameter: "R16" },
    { id: "creta-qashqai", label: "Hyundai Creta, Qashqai", size: "215/60 R17", category: "passenger", width: "215", profile: "60", diameter: "R17" },
    { id: "rav4-cx5", label: "Toyota RAV4, Mazda CX-5", size: "225/65 R17", category: "passenger", width: "225", profile: "65", diameter: "R17" },
    { id: "prado", label: "Land Cruiser Prado", size: "265/65 R18", category: "passenger", width: "265", profile: "65", diameter: "R18" },
    { id: "commercial-hd", label: "Isuzu, Hyundai HD, ГАЗон", size: "215/75 R17.5", category: "truck", width: "215", profile: "75", diameter: "R17.5" }
  ];

  const GRID_STAGGER_MS = [0, 24, 44, 62, 78, 92, 104, 114];
  const MAX_TOASTS = 3;

  const STAR_SVG =
    '<svg class="star-icon" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 2.5l2.92 5.92 6.53.95-4.73 4.61 1.12 6.51L12 17.42l-5.84 3.07 1.12-6.51-4.73-4.61 6.53-.95L12 2.5z"/>' +
    "</svg>";

  const TRASH_SVG =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 6h18"/>' +
    '<path d="M8 6V4h8v2"/>' +
    '<path d="M19 6l-1 14H6L5 6"/>' +
    '<path d="M10 11v6"/>' +
    '<path d="M14 11v6"/>' +
    "</svg>";

  const CHEVRON_SVG =
    '<svg class="custom-select-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="m6 9 6 6 6-6"/>' +
    "</svg>";

  const CLOSE_SMALL_SVG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M18 6 6 18"/>' +
    '<path d="m6 6 12 12"/>' +
    "</svg>";

  const prefersReducedMotion = () =>
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function formatNumber(value) {
    const num = Number(value) || 0;
    return Math.round(num)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  }

  function formatPrice(value) {
    return formatNumber(value) + "\u00A0\u20BD";
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function naturalSortDimension(a, b) {
    const cleanA = String(a).replace(/^R/i, "").replace(",", ".");
    const cleanB = String(b).replace(/^R/i, "").replace(",", ".");
    const numA = parseFloat(cleanA);
    const numB = parseFloat(cleanB);
    const hasNumA = !Number.isNaN(numA);
    const hasNumB = !Number.isNaN(numB);
    if (hasNumA && hasNumB && numA !== numB) {
      return numA - numB;
    }
    return String(a).localeCompare(String(b), "ru");
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_err) {
      /* Ignore storage restrictions on local file:// origins */
    }
  }

  /* --------------------------------------------------------------------------
     Motion Primitives
     -------------------------------------------------------------------------- */

  function syncTabRail(containerEl) {
    if (!containerEl) return;
    const indicator = containerEl.querySelector(".tab-rail-indicator");
    const activeBtn = containerEl.querySelector("button.is-active");
    if (!indicator || !activeBtn) return;

    const w = activeBtn.offsetWidth;
    const h = activeBtn.offsetHeight;
    if (w <= 0 || h <= 0) return;

    const x = activeBtn.offsetLeft;
    const baseTop = parseFloat(window.getComputedStyle(indicator).top) || 0;
    const y = activeBtn.offsetTop - baseTop;

    indicator.style.setProperty("--rail-x", x + "px");
    indicator.style.setProperty("--rail-y", y + "px");
    indicator.style.setProperty("--rail-w", w + "px");
    indicator.style.transform = "translate3d(" + x + "px, " + y + "px, 0)";
    indicator.style.width = w + "px";
    indicator.style.height = h + "px";
  }

  function animateNumber(el, targetVal, suffix, immediate) {
    if (!el) return;
    const unit = suffix === undefined ? "\u00A0\u20BD" : suffix;
    const to = Math.round(Number(targetVal) || 0);

    if (el._numRaf) {
      window.cancelAnimationFrame(el._numRaf);
      el._numRaf = 0;
    }

    const from = typeof el._numVal === "number" ? el._numVal : to;

    if (immediate || prefersReducedMotion() || typeof el._numVal !== "number" || from === to) {
      el._numVal = to;
      el.textContent = formatNumber(to) + unit;
      return;
    }

    const duration = 240;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const t = clamp(elapsed / duration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (to - from) * eased;

      el._numVal = current;
      el.textContent = formatNumber(current) + unit;

      if (t < 1) {
        el._numRaf = window.requestAnimationFrame(step);
      } else {
        el._numVal = to;
        el._numRaf = 0;
        el.textContent = formatNumber(to) + unit;
      }
    }

    el._numRaf = window.requestAnimationFrame(step);
  }

  function cancelElementAnimations(el) {
    if (!el || typeof el.getAnimations !== "function") return;
    el.getAnimations().forEach((anim) => {
      try {
        anim.cancel();
      } catch (_err) {
        /* Ignore already finished animations */
      }
    });
  }

  /* WAAPI Animated <dialog> Enter & Exit */
  const closingDialogs = new WeakSet();

  function openDialogAnimated(dialogEl) {
    if (!dialogEl) return;
    closingDialogs.delete(dialogEl);
    cancelElementAnimations(dialogEl);

    if (typeof dialogEl.showModal === "function") {
      if (!dialogEl.open) {
        dialogEl.showModal();
      }
    } else {
      dialogEl.setAttribute("open", "");
    }

    if (prefersReducedMotion() || typeof dialogEl.animate !== "function") {
      return;
    }

    const isDrawer = dialogEl.id === "cart-dialog" || dialogEl.classList.contains("cart-drawer");
    if (isDrawer) {
      dialogEl.animate(
        [
          { transform: "translateX(100%)", opacity: 0.94 },
          { transform: "translateX(0)", opacity: 1 }
        ],
        {
          duration: 320,
          easing: "cubic-bezier(0.32, 0.72, 0, 1)"
        }
      );
    } else {
      dialogEl.animate(
        [
          { transform: "scale(0.96) translateY(8px)", opacity: 0 },
          { transform: "scale(1) translateY(0)", opacity: 1 }
        ],
        {
          duration: 240,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)"
        }
      );
    }
  }

  function closeDialogAnimated(dialogEl, onClosed) {
    const done = typeof onClosed === "function" ? onClosed : null;
    if (!dialogEl) {
      if (done) done();
      return;
    }

    const isOpen = Boolean(dialogEl.open || dialogEl.hasAttribute("open"));
    if (!isOpen) {
      if (done) done();
      return;
    }

    if (closingDialogs.has(dialogEl)) {
      return;
    }

    function finalizeClose() {
      closingDialogs.delete(dialogEl);
      if (typeof dialogEl.close === "function") {
        if (dialogEl.open) {
          dialogEl.close();
        }
      } else {
        dialogEl.removeAttribute("open");
      }
      if (done) done();
    }

    if (prefersReducedMotion() || typeof dialogEl.animate !== "function") {
      finalizeClose();
      return;
    }

    closingDialogs.add(dialogEl);
    cancelElementAnimations(dialogEl);

    const isDrawer = dialogEl.id === "cart-dialog" || dialogEl.classList.contains("cart-drawer");
    const keyframes = isDrawer
      ? [
          { transform: "translateX(0)", opacity: 1 },
          { transform: "translateX(100%)", opacity: 0.94 }
        ]
      : [
          { transform: "scale(1) translateY(0)", opacity: 1 },
          { transform: "scale(0.96) translateY(8px)", opacity: 0 }
        ];
    const options = isDrawer
      ? { duration: 200, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" }
      : { duration: 170, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" };

    const anim = dialogEl.animate(keyframes, options);
    anim.onfinish = () => {
      anim.cancel();
      finalizeClose();
    };
    anim.oncancel = () => {
      closingDialogs.delete(dialogEl);
    };
  }

  function setupDialogCloseBehaviors(dialogEl) {
    if (!dialogEl) return;

    dialogEl.addEventListener("cancel", (evt) => {
      evt.preventDefault();
      closeDialogAnimated(dialogEl);
    });

    let pointerDownOutside = false;

    function isOutsideDialogRect(evt) {
      const rect = dialogEl.getBoundingClientRect();
      return (
        evt.clientX < rect.left ||
        evt.clientX > rect.right ||
        evt.clientY < rect.top ||
        evt.clientY > rect.bottom
      );
    }

    dialogEl.addEventListener("pointerdown", (evt) => {
      pointerDownOutside = evt.target === dialogEl && isOutsideDialogRect(evt);
    });

    dialogEl.addEventListener("pointerup", (evt) => {
      if (pointerDownOutside && evt.target === dialogEl && isOutsideDialogRect(evt)) {
        closeDialogAnimated(dialogEl);
      }
      pointerDownOutside = false;
    });

    dialogEl.addEventListener("pointercancel", () => {
      pointerDownOutside = false;
    });
  }

  function setupScrollReveals() {
    const targets = Array.from(document.querySelectorAll("[data-reveal]"));
    if (targets.length === 0) return;

    if (prefersReducedMotion() || typeof IntersectionObserver !== "function") {
      targets.forEach((el) => {
        el.setAttribute("data-reveal", "visible");
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-reveal", "visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
        el.setAttribute("data-reveal", "visible");
      } else {
        observer.observe(el);
      }
    });
  }

  /* --------------------------------------------------------------------------
     Main Boot
     -------------------------------------------------------------------------- */

  document.documentElement.classList.add("js-motion");

  function init() {
    const data = window.UNIVERSAL_SHINA_DATA;
    if (!data || !Array.isArray(data.products)) {
      return;
    }

    const products = data.products;
    const productById = new Map();
    products.forEach((p, idx) => {
      productById.set(String(p.id), { product: p, index: idx });
    });

    const shop = data.shop || {
      name: "Универсал-Шина",
      address: "г. Томск, ул. Источная, 38",
      phones: ["+7 (3822) 510-417", "+7 (3822) 45-40-55"],
      email: "2000-disk@mail.ru",
      hoursWeekdays: "Будни 09:00–19:00",
      hoursWeekend: "Выходные 09:00–17:00",
      totalCatalogCount: 5281,
      storagePricePerWheel: 500,
      url2gis: "https://2gis.ru/tomsk/firm/422740746057484",
      coords: [56.4741965, 84.9461497]
    };

    const tariffs = data.tariffs || {
      baseByRadius: {
        "R13-14": 1800,
        "R15-16": 2200,
        "R17-18": 2800,
        "R19-20": 3500,
        "R21+": 4200
      },
      vehicleSurcharge: {
        sedan: 0,
        suv: 400,
        commercial: 700
      },
      storagePerWheel: 500,
      timeSlots: []
    };

    const brands = Array.isArray(data.brands) ? data.brands : [];

    const dom = {
      siteHeader: document.getElementById("site-header") || document.querySelector(".site-header"),
      siteNav: document.querySelector(".site-header .site-nav"),
      navActiveLine: document.querySelector(".site-header .site-nav .nav-active-line"),
      siteNavLinks: Array.from(document.querySelectorAll('.site-header .site-nav a[href^="#"]')),

      openAuditBtn: document.getElementById("open-audit-btn"),
      openCartBtn: document.getElementById("open-cart-btn"),
      cartCountBadge: document.getElementById("cart-count-badge"),

      heroSection: document.getElementById("hero"),
      heroLiveStatus: document.getElementById("hero-live-status"),
      heroSelectorTabs: document.getElementById("hero-selector-tabs"),
      heroPanelSize: document.getElementById("hero-panel-size"),
      heroPanelCar: document.getElementById("hero-panel-car"),
      heroWidth: document.getElementById("hero-width"),
      heroProfile: document.getElementById("hero-profile"),
      heroDiameter: document.getElementById("hero-diameter"),
      heroCarSelect: document.getElementById("hero-car-select"),

      carPickerWrap: document.getElementById("car-picker-wrap"),
      carPickerBtn: document.getElementById("car-picker-btn"),
      carPickerLabel: document.getElementById("car-picker-label"),
      carPickerMenu: document.getElementById("car-picker-menu"),
      priceModeToggle: document.getElementById("price-mode-toggle"),
      shopLiveStatus: document.getElementById("shop-live-status"),

      mobileFiltersToggle: document.getElementById("mobile-filters-toggle"),
      mobileFiltersCount: document.getElementById("mobile-filters-count"),
      catalogBarFilters: document.getElementById("catalog-bar-filters"),

      categoryTabs: document.getElementById("category-tabs"),
      filterWidth: document.getElementById("filter-width"),
      filterProfile: document.getElementById("filter-profile"),
      filterDiameter: document.getElementById("filter-diameter"),
      filterSeason: document.getElementById("filter-season"),
      filterStuds: document.getElementById("filter-studs"),
      filterSearch: document.getElementById("filter-search"),
      filterInStock: document.getElementById("filter-instock"),
      filterSort: document.getElementById("filter-sort"),
      filterResetBtn: document.getElementById("filter-reset-btn"),
      resultsSummary: document.getElementById("results-summary"),
      emptyFallbackBanner: document.getElementById("empty-fallback-banner"),
      productsGrid: document.getElementById("products-grid"),
      catalogMoreWrap: document.getElementById("catalog-more-wrap"),
      catalogToggleBtn: document.getElementById("catalog-toggle-btn"),
      brandsStrip: document.getElementById("brands-strip"),

      facadeStage: document.getElementById("facade-stage"),
      facadeMobileCaption: document.getElementById("facade-mobile-caption"),

      serviceSection: document.getElementById("service-section"),
      calcVehicleGroup: document.getElementById("calc-vehicle-group"),
      calcRadiusGroup: document.getElementById("calc-radius-group"),
      calcBoughtTires: document.getElementById("calc-bought-tires"),
      calcAddStorage: document.getElementById("calc-add-storage"),
      storageQtyRow: document.getElementById("storage-qty-row"),
      calcStorageQty: document.getElementById("calc-storage-qty"),
      calcMountPrice: document.getElementById("calc-mount-price"),
      calcMountOldPrice: document.getElementById("calc-mount-old-price"),
      calcStoragePrice: document.getElementById("calc-storage-price"),
      calcTotalPrice: document.getElementById("calc-total-price"),

      bookingForm: document.getElementById("booking-form"),
      bookingDay: document.getElementById("booking-day"),
      bookingSlots: document.getElementById("booking-slots"),
      bookingName: document.getElementById("booking-name"),
      bookingPhone: document.getElementById("booking-phone"),
      bookingCar: document.getElementById("booking-car"),

      deliveryTabs: document.getElementById("delivery-tabs"),
      deliveryPanelB2c: document.getElementById("delivery-panel-b2c"),
      deliveryPanelB2b: document.getElementById("delivery-panel-b2b"),

      reviewsGrid: document.getElementById("reviews-grid"),

      customDarkMap: document.getElementById("custom-dark-map"),
      mapTilesLayer: document.getElementById("map-tiles-layer"),
      mapZoomIn: document.getElementById("map-zoom-in"),
      mapZoomOut: document.getElementById("map-zoom-out"),
      mapResetBtn: document.getElementById("map-reset-btn"),

      toastStack: document.getElementById("toast-stack"),

      auditDialog: document.getElementById("audit-dialog"),
      auditCardsContainer: document.getElementById("audit-cards-container"),

      cartDialog: document.getElementById("cart-dialog"),
      cartItemsList: document.getElementById("cart-items-list"),
      cartPromoBanner: document.getElementById("cart-promo-banner"),
      cartSubtotal: document.getElementById("cart-subtotal"),
      cartCheckoutForm: document.getElementById("cart-checkout-form"),
      cartB2bFields: document.getElementById("cart-b2b-fields"),
      cartCompany: document.getElementById("cart-company"),
      cartInn: document.getElementById("cart-inn"),
      cartFulfillment: document.getElementById("cart-fulfillment"),
      cartPayment: document.getElementById("cart-payment"),
      cartCustomerName: document.getElementById("cart-customer-name"),
      cartCustomerPhone: document.getElementById("cart-customer-phone"),

      confirmDialog: document.getElementById("confirm-dialog"),
      confirmDialogTitle: document.getElementById("confirm-dialog-title"),
      confirmTicketBody: document.getElementById("confirm-ticket-body"),

      quickviewDialog: document.getElementById("quickview-dialog"),
      quickviewTitle: document.getElementById("quickview-title"),
      quickviewImg: document.getElementById("quickview-img"),
      quickviewMeta: document.getElementById("quickview-meta"),
      quickviewSpecs: document.getElementById("quickview-specs"),
      quickviewPrice: document.getElementById("quickview-price"),
      quickviewSetPrice: document.getElementById("quickview-set-price"),
      quickviewAddOne: document.getElementById("quickview-add-one"),
      quickviewAddSet: document.getElementById("quickview-add-set")
    };

    const slidingTabContainers = [
      dom.categoryTabs,
      dom.priceModeToggle,
      dom.calcVehicleGroup,
      dom.calcRadiusGroup,
      dom.deliveryTabs
    ].filter(Boolean);

    function syncAllTabRails() {
      slidingTabContainers.forEach(syncTabRail);
    }

    function setupTabRailObservers() {
      if (typeof ResizeObserver === "function") {
        const ro = new ResizeObserver((entries) => {
          entries.forEach((entry) => syncTabRail(entry.target));
        });
        slidingTabContainers.forEach((container) => ro.observe(container));
      }

      let resizeRaf = 0;
      window.addEventListener("resize", () => {
        if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
        resizeRaf = window.requestAnimationFrame(() => {
          resizeRaf = 0;
          syncAllTabRails();
        });
      });

      window.addEventListener("load", syncAllTabRails);
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncAllTabRails).catch(() => {
          /* Ignore font ready error */
        });
      }
    }

    /* Application State */
    const firstAvailableSlot = (tariffs.timeSlots || []).find((s) => !s.busy);

    const state = {
      quickviewProductId: null,
      catalog: {
        category: "all",
        width: "all",
        profile: "all",
        diameter: "all",
        season: "all",
        studs: "all",
        search: "",
        inStockOnly: false,
        sort: "popular",
        expanded: false,
        priceMode: "one",
        carPresetId: null
      },
      cart: loadCartFromStorage(),
      cartCustomerType: "b2c",
      calc: {
        vehicle: "sedan",
        radius: "R15-16",
        boughtTires: false,
        cartAutoFreeMount: false,
        addStorage: false,
        storageQty: 4,
        selectedSlot: firstAvailableSlot ? firstAvailableSlot.time : ""
      },
      highlightTimer: null,
      highlightedEl: null
    };

    function loadCartFromStorage() {
      let raw = safeStorageGet(CART_STORAGE_KEY);
      if (!raw) {
        for (let i = 0; i < LEGACY_CART_KEYS.length; i++) {
          raw = safeStorageGet(LEGACY_CART_KEYS[i]);
          if (raw) break;
        }
      }
      if (!raw) return [];
      try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const valid = [];
        parsed.forEach((entry) => {
          if (!entry || !productById.has(String(entry.id))) return;
          const qty = parseInt(entry.qty, 10);
          if (!Number.isFinite(qty) || qty < 1) return;
          valid.push({ id: String(entry.id), qty: clamp(qty, 1, 99) });
        });
        return valid;
      } catch (_err) {
        return [];
      }
    }

    function saveCartToStorage() {
      safeStorageSet(CART_STORAGE_KEY, JSON.stringify(state.cart));
    }

    /* ------------------------------------------------------------------------
       1. Adaptive Header Scroll & Nav Underline
       ------------------------------------------------------------------------ */

    function setupHeaderAndNavSpy() {
      const navEntries = dom.siteNavLinks
        .map((link) => {
          const href = link.getAttribute("href") || "";
          const id = href.slice(1);
          const section = id ? document.getElementById(id) : null;
          return section ? { link: link, section: section, id: id } : null;
        })
        .filter(Boolean);

      let activeNavId = "";

      function syncNavUnderline() {
        if (!dom.navActiveLine || !dom.siteNav) return;
        const activeEntry = navEntries.find((e) => e.id === activeNavId);
        if (!activeEntry) {
          dom.navActiveLine.style.opacity = "0";
          dom.navActiveLine.style.width = "0px";
          return;
        }
        const link = activeEntry.link;
        const w = link.offsetWidth;
        if (w <= 0) {
          dom.navActiveLine.style.opacity = "0";
          return;
        }
        const x = link.offsetLeft;
        dom.navActiveLine.style.opacity = "1";
        dom.navActiveLine.style.width = w + "px";
        dom.navActiveLine.style.transform = "translate3d(" + x + "px, 0, 0)";
      }

      function setActiveNav(nextId) {
        if (nextId === activeNavId) return;
        activeNavId = nextId;
        navEntries.forEach((entry) => {
          const isActive = entry.id === nextId;
          entry.link.classList.toggle("is-active", isActive);
          if (isActive) {
            entry.link.setAttribute("aria-current", "location");
          } else {
            entry.link.removeAttribute("aria-current");
          }
        });
        syncNavUnderline();
      }

      function resolveActiveNavFromScroll() {
        if (navEntries.length === 0) return;
        const probeY = window.scrollY + Math.min(200, window.innerHeight * 0.28);
        let currentId = "";
        let bestTop = -Infinity;
        for (let i = 0; i < navEntries.length; i++) {
          const rect = navEntries[i].section.getBoundingClientRect();
          const sectionTop = rect.top + window.scrollY;
          if (sectionTop <= probeY && sectionTop >= bestTop) {
            bestTop = sectionTop;
            currentId = navEntries[i].id;
          }
        }
        setActiveNav(currentId);
      }

      function updateOnScroll() {
        if (dom.siteHeader) {
          const headerH = dom.siteHeader.offsetHeight || 64;
          const threshold = dom.heroSection
            ? Math.max(40, dom.heroSection.offsetHeight - headerH - 8)
            : 40;
          const pastHero = window.scrollY > threshold;
          dom.siteHeader.classList.toggle("is-scrolled", pastHero);
          dom.siteHeader.classList.toggle("is-hero-scrolled", !pastHero && window.scrollY > 24);
        }
        resolveActiveNavFromScroll();
      }

      if (typeof IntersectionObserver === "function" && navEntries.length > 0) {
        const navObs = new IntersectionObserver(
          () => {
            resolveActiveNavFromScroll();
          },
          { rootMargin: "-20% 0px -65% 0px", threshold: 0 }
        );
        navEntries.forEach((entry) => navObs.observe(entry.section));
      }

      if (typeof ResizeObserver === "function" && dom.siteNav) {
        const navRo = new ResizeObserver(syncNavUnderline);
        navRo.observe(dom.siteNav);
      }

      let scrollRaf = 0;
      function scheduleUpdate() {
        if (scrollRaf) return;
        scrollRaf = window.requestAnimationFrame(() => {
          scrollRaf = 0;
          updateOnScroll();
        });
      }

      window.addEventListener("scroll", scheduleUpdate, { passive: true });
      window.addEventListener(
        "resize",
        () => {
          scheduleUpdate();
          syncNavUnderline();
        },
        { passive: true }
      );

      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(syncNavUnderline).catch(() => {
          /* Ignore font ready error */
        });
      }

      updateOnScroll();
      syncNavUnderline();
    }

    /* ------------------------------------------------------------------------
       2. Live Asia/Tomsk Shop Open/Closed Status (Hero + Contacts)
       ------------------------------------------------------------------------ */

    function renderTomskLiveStatus() {
      let text = "Ежедневно с 09:00";
      let isOpen = false;
      try {
        const parts = new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Tomsk",
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false
        }).formatToParts(new Date());
        const map = {};
        parts.forEach((p) => {
          map[p.type] = p.value;
        });
        const day = map.weekday || "Mon";
        const hour = parseInt(map.hour, 10) || 0;
        const minute = parseInt(map.minute, 10) || 0;
        const nowMin = hour * 60 + minute;
        const isWeekend = day === "Sat" || day === "Sun";
        const openMin = 9 * 60;
        const closeMin = (isWeekend ? 17 : 19) * 60;

        if (nowMin >= openMin && nowMin < closeMin) {
          text = "Сейчас открыто до " + (isWeekend ? "17:00" : "19:00");
          isOpen = true;
        } else if (nowMin < openMin) {
          text = "Откроется сегодня в 09:00";
        } else {
          text = "Откроется завтра в 09:00";
        }
      } catch (_err) {
        text = "Ежедневно с 09:00";
      }

      if (dom.heroLiveStatus) {
        dom.heroLiveStatus.textContent = text;
        dom.heroLiveStatus.classList.toggle("is-open", isOpen);
      }
      if (dom.shopLiveStatus) {
        dom.shopLiveStatus.textContent = text;
        dom.shopLiveStatus.classList.toggle("is-open", isOpen);
      }
    }

    /* ------------------------------------------------------------------------
       3. Custom Popover Selects (.custom-select)
       ------------------------------------------------------------------------ */

    const customSelectRegistry = new Map();

    function closeAllCustomSelects(exceptWrapper) {
      customSelectRegistry.forEach((entry) => {
        if (entry.wrapper === exceptWrapper) return;
        entry.wrapper.classList.remove("is-open");
        entry.trigger.setAttribute("aria-expanded", "false");
      });
    }

    function syncCustomSelect(selectEl) {
      if (!selectEl) return;
      const entry = customSelectRegistry.get(selectEl);
      if (!entry) return;

      const { wrapper, trigger, labelSpan, menu } = entry;
      const options = Array.from(selectEl.options);
      const selectedOpt = options[selectEl.selectedIndex] || options[0];
      const currentVal = selectEl.value;
      const isDisabled = Boolean(selectEl.disabled);

      labelSpan.textContent = selectedOpt ? selectedOpt.textContent.trim() : "";
      trigger.disabled = isDisabled;
      wrapper.classList.toggle("is-disabled", isDisabled);
      if (isDisabled) {
        wrapper.classList.remove("is-open");
        trigger.setAttribute("aria-expanded", "false");
      }

      menu.innerHTML = options
        .map((opt) => {
          const isSelected = opt.value === currentVal;
          return (
            '<button type="button" class="custom-select-option' +
            (isSelected ? " is-selected" : "") +
            '" role="option" data-value="' +
            escapeHtml(opt.value) +
            '" aria-selected="' +
            (isSelected ? "true" : "false") +
            '">' +
            escapeHtml(opt.textContent.trim()) +
            "</button>"
          );
        })
        .join("");
    }

    function syncAllCustomSelects() {
      customSelectRegistry.forEach((_entry, selectEl) => {
        syncCustomSelect(selectEl);
      });
    }

    function enhanceCustomSelects() {
      const wrappers = Array.from(document.querySelectorAll(".custom-select[data-select-for]"));
      if (wrappers.length === 0) return;

      wrappers.forEach((wrapper) => {
        const targetId = wrapper.getAttribute("data-select-for");
        const selectEl =
          (targetId && document.getElementById(targetId)) || wrapper.querySelector("select");
        if (!selectEl || customSelectRegistry.has(selectEl)) return;

        wrapper.classList.add("is-enhanced");
        selectEl.classList.add("native-select-sr");
        selectEl.setAttribute("tabindex", "-1");
        selectEl.setAttribute("aria-hidden", "true");

        let trigger = wrapper.querySelector(".custom-select-trigger");
        if (!trigger) {
          trigger = document.createElement("button");
          trigger.type = "button";
          trigger.className = "custom-select-trigger";
          trigger.innerHTML = '<span class="custom-select-label"></span>' + CHEVRON_SVG;
          wrapper.appendChild(trigger);
        }

        let labelSpan = trigger.querySelector(".custom-select-label");
        if (!labelSpan) {
          labelSpan = document.createElement("span");
          labelSpan.className = "custom-select-label";
          trigger.prepend(labelSpan);
        }

        const labelEl = targetId
          ? document.querySelector('label[for="' + targetId + '"]')
          : null;
        if (labelEl) {
          const cleanLabel = labelEl.textContent.trim();
          if (cleanLabel) {
            trigger.setAttribute("aria-label", cleanLabel);
          }
        }

        const menuId = (targetId || "select") + "-menu";
        let menu = wrapper.querySelector(".custom-select-menu");
        if (!menu) {
          menu = document.createElement("div");
          menu.className = "custom-select-menu";
          wrapper.appendChild(menu);
        }
        menu.id = menuId;
        menu.setAttribute("role", "listbox");

        trigger.setAttribute("aria-haspopup", "listbox");
        trigger.setAttribute("aria-expanded", "false");
        trigger.setAttribute("aria-controls", menuId);

        const entry = { wrapper: wrapper, trigger: trigger, labelSpan: labelSpan, menu: menu };
        customSelectRegistry.set(selectEl, entry);

        function openMenu(focusSelected) {
          if (selectEl.disabled) return;
          closeAllCustomSelects(wrapper);
          wrapper.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
          if (focusSelected) {
            const targetBtn =
              menu.querySelector(".custom-select-option.is-selected") ||
              menu.querySelector(".custom-select-option");
            if (targetBtn) {
              targetBtn.focus();
            }
          }
        }

        function closeMenu(restoreFocus) {
          wrapper.classList.remove("is-open");
          trigger.setAttribute("aria-expanded", "false");
          if (restoreFocus) {
            trigger.focus();
          }
        }

        function chooseValue(nextVal) {
          if (selectEl.value !== nextVal) {
            selectEl.value = nextVal;
            selectEl.dispatchEvent(new Event("change", { bubbles: true }));
          }
          syncCustomSelect(selectEl);
          closeMenu(true);
        }

        trigger.addEventListener("click", (evt) => {
          evt.preventDefault();
          if (wrapper.classList.contains("is-open")) {
            closeMenu(false);
          } else {
            openMenu(false);
          }
        });

        if (labelEl) {
          labelEl.addEventListener("pointerdown", (evt) => {
            evt.stopPropagation();
          });
          labelEl.addEventListener("click", (evt) => {
            evt.preventDefault();
            evt.stopPropagation();
            if (selectEl.disabled) return;
            trigger.focus();
            if (wrapper.classList.contains("is-open")) {
              closeMenu(false);
            } else {
              openMenu(false);
            }
          });
        }

        trigger.addEventListener("keydown", (evt) => {
          if (evt.key === "ArrowDown" || evt.key === "ArrowUp") {
            evt.preventDefault();
            openMenu(true);
          } else if (evt.key === "Enter" || evt.key === " ") {
            evt.preventDefault();
            if (wrapper.classList.contains("is-open")) {
              closeMenu(false);
            } else {
              openMenu(true);
            }
          } else if (evt.key === "Escape" && wrapper.classList.contains("is-open")) {
            evt.preventDefault();
            closeMenu(true);
          }
        });

        menu.addEventListener("click", (evt) => {
          const optBtn = evt.target.closest(".custom-select-option");
          if (!optBtn) return;
          chooseValue(optBtn.getAttribute("data-value") || "");
        });

        menu.addEventListener("keydown", (evt) => {
          const items = Array.from(menu.querySelectorAll(".custom-select-option"));
          if (items.length === 0) return;
          const idx = items.indexOf(document.activeElement);

          if (evt.key === "Escape") {
            evt.preventDefault();
            closeMenu(true);
          } else if (evt.key === "ArrowDown") {
            evt.preventDefault();
            const next = items[(idx + 1) % items.length];
            if (next) next.focus();
          } else if (evt.key === "ArrowUp") {
            evt.preventDefault();
            const prev = items[(idx - 1 + items.length) % items.length];
            if (prev) prev.focus();
          } else if (evt.key === "Home") {
            evt.preventDefault();
            items[0].focus();
          } else if (evt.key === "End") {
            evt.preventDefault();
            items[items.length - 1].focus();
          } else if (evt.key === "Enter" || evt.key === " ") {
            evt.preventDefault();
            if (idx >= 0 && items[idx]) {
              chooseValue(items[idx].getAttribute("data-value") || "");
            }
          } else if (evt.key === "Tab") {
            closeMenu(false);
          }
        });

        selectEl.addEventListener("change", () => {
          syncCustomSelect(selectEl);
        });

        syncCustomSelect(selectEl);
      });

      document.addEventListener("pointerdown", (evt) => {
        if (!evt.target.closest(".custom-select")) {
          closeAllCustomSelects(null);
        }
      });

      document.addEventListener("click", (evt) => {
        if (!evt.target.closest(".custom-select")) {
          closeAllCustomSelects(null);
        }
      });

      document.addEventListener("keydown", (evt) => {
        if (evt.key === "Escape") {
          closeAllCustomSelects(null);
        }
      });
    }

    /* ------------------------------------------------------------------------
       4. Hero Quick Selector (По размеру / По авто -> filters & scrolls)
       ------------------------------------------------------------------------ */

    function populateDimensionSelect(selectEl, values, defaultLabel) {
      if (!selectEl) return;
      const uniqueSorted = Array.from(new Set(values.filter(Boolean))).sort(naturalSortDimension);
      selectEl.innerHTML =
        '<option value="all">' +
        escapeHtml(defaultLabel) +
        "</option>" +
        uniqueSorted
          .map((val) => '<option value="' + escapeHtml(val) + '">' + escapeHtml(val) + "</option>")
          .join("");
    }

    function setupHeroQuickSelector() {
      const tireProducts = products.filter((p) => p.category !== "wheels");

      populateDimensionSelect(
        dom.heroWidth,
        tireProducts.map((p) => p.width),
        "Любая"
      );
      populateDimensionSelect(
        dom.heroProfile,
        tireProducts.filter((p) => p.profile && p.profile !== "Full").map((p) => p.profile),
        "Любой"
      );
      populateDimensionSelect(
        dom.heroDiameter,
        tireProducts.map((p) => p.diameter),
        "Любой"
      );

      if (dom.heroCarSelect) {
        dom.heroCarSelect.innerHTML =
          '<option value="">Выберите автомобиль</option>' +
          TOMSK_CARS.map(
            (car) =>
              '<option value="' +
              escapeHtml(car.id) +
              '">' +
              escapeHtml(car.label + " (" + car.size + ")") +
              "</option>"
          ).join("");
      }

      syncCustomSelect(dom.heroWidth);
      syncCustomSelect(dom.heroProfile);
      syncCustomSelect(dom.heroDiameter);
      syncCustomSelect(dom.heroCarSelect);

      if (dom.heroSelectorTabs) {
        dom.heroSelectorTabs.addEventListener("click", (evt) => {
          const btn = evt.target.closest("[data-hero-mode]");
          if (!btn) return;
          const mode = btn.getAttribute("data-hero-mode") === "car" ? "car" : "size";
          dom.heroSelectorTabs.querySelectorAll("[data-hero-mode]").forEach((tab) => {
            const active = tab.getAttribute("data-hero-mode") === mode;
            tab.classList.toggle("is-active", active);
            tab.setAttribute("aria-selected", active ? "true" : "false");
          });
          if (dom.heroPanelSize) dom.heroPanelSize.hidden = mode === "car";
          if (dom.heroPanelCar) dom.heroPanelCar.hidden = mode !== "car";
          closeAllCustomSelects(null);
        });
      }

      if (dom.heroPanelSize) {
        dom.heroPanelSize.addEventListener("submit", (evt) => {
          evt.preventDefault();
          const w = dom.heroWidth ? dom.heroWidth.value : "all";
          const pr = dom.heroProfile ? dom.heroProfile.value : "all";
          const d = dom.heroDiameter ? dom.heroDiameter.value : "all";

          state.catalog.category = "all";
          state.catalog.width = "all";
          state.catalog.profile = "all";
          state.catalog.diameter = "all";
          state.catalog.season = "all";
          state.catalog.studs = "all";
          state.catalog.search = "";
          state.catalog.inStockOnly = false;
          state.catalog.carPresetId = null;

          refreshCategoryDependentFilters();
          state.catalog.width = w;
          state.catalog.profile = pr;
          state.catalog.diameter = d;
          syncCatalogControlsFromState();
          syncCarPickerUI();
          renderCatalog(true);
          scrollToAndHighlight("catalog-section");
        });
      }

      if (dom.heroPanelCar) {
        dom.heroPanelCar.addEventListener("submit", (evt) => {
          evt.preventDefault();
          const carId = dom.heroCarSelect ? dom.heroCarSelect.value : "";
          const car = TOMSK_CARS.find((c) => c.id === carId) || null;
          if (!car) {
            const entry = customSelectRegistry.get(dom.heroCarSelect);
            if (entry) {
              closeAllCustomSelects(entry.wrapper);
              entry.wrapper.classList.add("is-open");
              entry.trigger.setAttribute("aria-expanded", "true");
            }
            return;
          }

          applyCarPreset(car);
          scrollToAndHighlight("catalog-section");
        });
      }
    }

    /* ------------------------------------------------------------------------
       5. Preset Buttons (Promo Strip) & Interactive Facade Pins («Как нас найти»)
       ------------------------------------------------------------------------ */

    function bindPresetButtons() {
      document.addEventListener("click", (evt) => {
        const catalogPresetBtn = evt.target.closest("[data-catalog-preset]");
        if (catalogPresetBtn) {
          const nextCat = catalogPresetBtn.getAttribute("data-catalog-preset");
          if (nextCat) {
            applyCategory(nextCat);
            scrollToAndHighlight("catalog-section");
          }
          return;
        }

        const presetBtn = evt.target.closest("[data-service-preset]");
        if (!presetBtn) return;

        const preset = presetBtn.getAttribute("data-service-preset");
        if (preset === "free-mount") {
          state.calc.boughtTires = true;
          if (dom.calcBoughtTires) dom.calcBoughtTires.checked = true;
          renderCalculator(false);
          scrollToAndHighlight("service-section");
        } else if (preset === "storage") {
          state.calc.addStorage = true;
          if (dom.calcAddStorage) dom.calcAddStorage.checked = true;
          renderCalculator(false);
          scrollToAndHighlight("service-section");
        }
      });
    }

    function setupFacadePins() {
      if (!dom.facadeStage) return;
      const wraps = Array.from(dom.facadeStage.querySelectorAll(".facade-pin-wrap"));

      function updateMobileCaptionFromWrap(wrap) {
        if (!dom.facadeMobileCaption || !wrap) return;
        const tip = wrap.querySelector(".facade-tooltip");
        if (!tip) return;
        const titleEl = tip.querySelector("strong");
        const descEl = tip.querySelector("span");
        dom.facadeMobileCaption.innerHTML =
          "<strong>" +
          escapeHtml(titleEl ? titleEl.textContent.trim() : "") +
          "</strong><span>" +
          escapeHtml(descEl ? descEl.textContent.trim() : "") +
          "</span>";
      }

      function closeAllPins(exceptWrap) {
        wraps.forEach((wrap) => {
          if (wrap === exceptWrap) return;
          wrap.classList.remove("is-open");
          const btn = wrap.querySelector(".facade-pin");
          if (btn) btn.setAttribute("aria-expanded", "false");
        });
      }

      dom.facadeStage.addEventListener("click", (evt) => {
        const pinBtn = evt.target.closest(".facade-pin");
        if (!pinBtn) return;
        evt.stopPropagation();
        const wrap = pinBtn.closest(".facade-pin-wrap");
        if (!wrap) return;
        const willOpen = !wrap.classList.contains("is-open");
        closeAllPins(willOpen ? wrap : null);
        wrap.classList.toggle("is-open", willOpen);
        pinBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        updateMobileCaptionFromWrap(wrap);
      });

      document.addEventListener("click", (evt) => {
        if (!dom.facadeStage.contains(evt.target)) {
          closeAllPins(null);
        }
      });

      document.addEventListener("keydown", (evt) => {
        if (evt.key === "Escape") {
          closeAllPins(null);
        }
      });
    }

    /* ------------------------------------------------------------------------
       6. Toast Notifications
       ------------------------------------------------------------------------ */

    function dismissToast(toastEl) {
      if (!toastEl || toastEl._dismissing) return;
      toastEl._dismissing = true;
      if (toastEl._timer) {
        window.clearTimeout(toastEl._timer);
        toastEl._timer = 0;
      }

      if (prefersReducedMotion() || typeof toastEl.animate !== "function") {
        toastEl.remove();
        return;
      }

      const anim = toastEl.animate(
        [
          { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
          { opacity: 0, transform: "translate3d(0, 10px, 0) scale(0.96)" }
        ],
        {
          duration: 180,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          fill: "forwards"
        }
      );
      anim.onfinish = () => toastEl.remove();
      anim.oncancel = () => toastEl.remove();
    }

    function showCartToast(product, addedQty, prevStats, nextStats) {
      if (!dom.toastStack || !product) return;

      const existing = Array.from(dom.toastStack.querySelectorAll(".toast-item"));
      while (existing.length >= MAX_TOASTS) {
        const oldest = existing.shift();
        if (oldest) {
          if (oldest._timer) window.clearTimeout(oldest._timer);
          oldest.remove();
        }
      }

      const promoJustActivated = prevStats.passengerQty < 4 && nextStats.passengerQty >= 4;
      let subLine = "";
      if (promoJustActivated) {
        subLine = "Шиномонтаж 0\u00A0\u20BD активирован · В корзине " + nextStats.totalQty + " шт.";
      } else if (product.category === "passenger" && nextStats.passengerQty >= 4) {
        subLine = "Акция «Шиномонтаж 0\u00A0\u20BD» активна · " + formatPrice(nextStats.subtotal);
      } else if (product.category === "passenger" && nextStats.passengerQty < 4) {
        const left = 4 - nextStats.passengerQty;
        subLine = "Ещё " + left + " шт. до монтажа 0\u00A0\u20BD · " + formatPrice(nextStats.subtotal);
      } else if (product.category === "truck" || product.category === "special") {
        subLine = "Скидка 25% на грузовой монтаж · " + formatPrice(nextStats.subtotal);
      } else {
        subLine = "В корзине " + nextStats.totalQty + " шт. · " + formatPrice(nextStats.subtotal);
      }

      const titleText = "+" + addedQty + " шт.: " + (product.brand ? product.brand + " " + product.model : product.fullTitle);

      const toastEl = document.createElement("div");
      toastEl.className = "toast-item" + (promoJustActivated ? " is-promo" : "");
      toastEl.setAttribute("role", "status");
      toastEl.innerHTML =
        '<span class="toast-dot" aria-hidden="true"></span>' +
        '<div class="toast-content">' +
        '<div class="toast-title">' +
        escapeHtml(titleText) +
        "</div>" +
        '<div class="toast-sub tabular">' +
        escapeHtml(subLine) +
        "</div>" +
        "</div>" +
        '<button type="button" class="toast-action" data-toast-open-cart>Корзина</button>' +
        '<button type="button" class="toast-close" data-toast-dismiss aria-label="Закрыть уведомление">' +
        CLOSE_SMALL_SVG +
        "</button>";

      dom.toastStack.appendChild(toastEl);

      if (!prefersReducedMotion() && typeof toastEl.animate === "function") {
        toastEl.animate(
          [
            { opacity: 0, transform: "translate3d(0, 14px, 0) scale(0.96)" },
            { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
          ],
          {
            duration: 240,
            easing: "cubic-bezier(0.23, 1, 0.32, 1)"
          }
        );
      }

      toastEl._timer = window.setTimeout(() => {
        dismissToast(toastEl);
      }, 3800);
    }

    function bindToastStack() {
      if (!dom.toastStack) return;
      dom.toastStack.addEventListener("click", (evt) => {
        const openBtn = evt.target.closest("[data-toast-open-cart]");
        if (openBtn) {
          const item = openBtn.closest(".toast-item");
          dismissToast(item);
          if (dom.cartDialog) {
            renderCartUI(true);
            openDialogAnimated(dom.cartDialog);
          }
          return;
        }
        const closeBtn = evt.target.closest("[data-toast-dismiss]");
        if (closeBtn) {
          dismissToast(closeBtn.closest(".toast-item"));
        }
      });
    }

    /* ------------------------------------------------------------------------
       7. Catalog, Car Picker, Mobile Filters Collapse, FLIP & Quick-View
       ------------------------------------------------------------------------ */

    function getCategoryProducts(category) {
      if (!category || category === "all") return products;
      return products.filter((p) => p.category === category);
    }

    function hasOptionValue(selectEl, value) {
      if (!selectEl) return false;
      return Array.from(selectEl.options).some((opt) => opt.value === String(value));
    }

    function updateMobileFiltersBadge() {
      if (!dom.mobileFiltersCount) return;
      const f = state.catalog;
      let count = 0;
      if (f.width !== "all") count += 1;
      if (f.profile !== "all") count += 1;
      if (f.diameter !== "all") count += 1;
      if (f.season !== "all") count += 1;
      if (f.studs !== "all") count += 1;
      if (f.inStockOnly) count += 1;
      dom.mobileFiltersCount.textContent = String(count);
      dom.mobileFiltersCount.hidden = count === 0;
    }

    function setupMobileFiltersToggle() {
      if (!dom.mobileFiltersToggle || !dom.catalogBarFilters) return;
      dom.mobileFiltersToggle.addEventListener("click", () => {
        const willOpen = !dom.catalogBarFilters.classList.contains("is-open");
        dom.catalogBarFilters.classList.toggle("is-open", willOpen);
        dom.mobileFiltersToggle.classList.toggle("is-active", willOpen);
        dom.mobileFiltersToggle.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
    }

    function refreshCategoryDependentFilters() {
      const catProducts = getCategoryProducts(state.catalog.category);
      const isWheels = state.catalog.category === "wheels";

      populateDimensionSelect(
        dom.filterWidth,
        catProducts.map((p) => p.width),
        isWheels ? "Любая ширина" : "Любая"
      );
      populateDimensionSelect(
        dom.filterProfile,
        catProducts.map((p) => p.profile),
        isWheels ? "Любой PCD" : "Любой"
      );
      populateDimensionSelect(
        dom.filterDiameter,
        catProducts.map((p) => p.diameter),
        "Любой"
      );

      if (dom.filterSeason) {
        dom.filterSeason.disabled = isWheels;
        const seasonField = dom.filterSeason.closest(".filter-field");
        if (seasonField) seasonField.classList.toggle("is-disabled", isWheels);
      }

      if (dom.filterStuds) {
        dom.filterStuds.disabled = isWheels;
        const studsField = dom.filterStuds.closest(".filter-field");
        if (studsField) studsField.classList.toggle("is-disabled", isWheels);
      }

      syncCatalogControlsFromState();
    }

    function syncCatalogControlsFromState() {
      const cat = state.catalog;

      if (dom.categoryTabs) {
        dom.categoryTabs.querySelectorAll(".cat-tab[data-category]").forEach((btn) => {
          const active = btn.getAttribute("data-category") === cat.category;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", active ? "true" : "false");
        });
        syncTabRail(dom.categoryTabs);
      }

      if (dom.filterWidth) {
        dom.filterWidth.value = hasOptionValue(dom.filterWidth, cat.width) ? cat.width : "all";
        cat.width = dom.filterWidth.value;
      }
      if (dom.filterProfile) {
        dom.filterProfile.value = hasOptionValue(dom.filterProfile, cat.profile) ? cat.profile : "all";
        cat.profile = dom.filterProfile.value;
      }
      if (dom.filterDiameter) {
        dom.filterDiameter.value = hasOptionValue(dom.filterDiameter, cat.diameter) ? cat.diameter : "all";
        cat.diameter = dom.filterDiameter.value;
      }
      if (dom.filterSeason) {
        dom.filterSeason.value = hasOptionValue(dom.filterSeason, cat.season) ? cat.season : "all";
        cat.season = dom.filterSeason.value;
      }
      if (dom.filterStuds) {
        dom.filterStuds.value = hasOptionValue(dom.filterStuds, cat.studs) ? cat.studs : "all";
        cat.studs = dom.filterStuds.value;
      }
      if (dom.filterSearch && dom.filterSearch.value !== cat.search) {
        dom.filterSearch.value = cat.search;
      }
      if (dom.filterInStock) {
        dom.filterInStock.checked = Boolean(cat.inStockOnly);
      }
      if (dom.filterSort) {
        dom.filterSort.value = cat.sort;
      }

      syncAllCustomSelects();
      updateMobileFiltersBadge();
    }

    function syncCarPickerUI() {
      if (!dom.carPickerBtn || !dom.carPickerLabel || !dom.carPickerMenu) return;
      const activeCar = TOMSK_CARS.find((c) => c.id === state.catalog.carPresetId) || null;
      dom.carPickerLabel.textContent = activeCar ? activeCar.label : "По авто";
      dom.carPickerBtn.classList.toggle("has-car", Boolean(activeCar));
      dom.carPickerMenu.querySelectorAll(".car-picker-item").forEach((btn) => {
        const isSel = btn.getAttribute("data-car-id") === state.catalog.carPresetId;
        btn.classList.toggle("is-selected", isSel);
        btn.setAttribute("aria-selected", isSel ? "true" : "false");
      });
    }

    function applyCarPreset(car) {
      if (!car) return;
      state.catalog.category = car.category;
      state.catalog.width = "all";
      state.catalog.profile = "all";
      state.catalog.diameter = "all";
      state.catalog.season = "all";
      state.catalog.studs = "all";
      state.catalog.search = "";
      state.catalog.inStockOnly = false;
      state.catalog.carPresetId = car.id;

      refreshCategoryDependentFilters();
      state.catalog.width = car.width;
      state.catalog.profile = car.profile;
      state.catalog.diameter = car.diameter;
      syncCatalogControlsFromState();
      syncCarPickerUI();
      renderCatalog(true);
    }

    function setupCarPickerAndPriceMode() {
      if (dom.carPickerWrap && dom.carPickerBtn && dom.carPickerMenu) {
        dom.carPickerMenu.innerHTML = TOMSK_CARS.map(
          (car) =>
            '<button type="button" class="car-picker-item" role="option" data-car-id="' +
            escapeHtml(car.id) +
            '" aria-selected="false">' +
            "<span>" +
            escapeHtml(car.label) +
            "</span>" +
            '<span class="car-picker-size">' +
            escapeHtml(car.size) +
            "</span>" +
            "</button>"
        ).join("");

        function closeCarMenu() {
          dom.carPickerWrap.classList.remove("is-open");
          dom.carPickerBtn.setAttribute("aria-expanded", "false");
        }

        dom.carPickerBtn.addEventListener("click", (evt) => {
          evt.stopPropagation();
          const willOpen = !dom.carPickerWrap.classList.contains("is-open");
          closeAllCustomSelects(null);
          dom.carPickerWrap.classList.toggle("is-open", willOpen);
          dom.carPickerBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        });

        dom.carPickerMenu.addEventListener("click", (evt) => {
          const item = evt.target.closest(".car-picker-item[data-car-id]");
          if (!item) return;
          const car = TOMSK_CARS.find((c) => c.id === item.getAttribute("data-car-id"));
          if (!car) return;
          applyCarPreset(car);
          closeCarMenu();
        });

        document.addEventListener("click", (evt) => {
          if (!dom.carPickerWrap.contains(evt.target)) {
            closeCarMenu();
          }
        });

        document.addEventListener("keydown", (evt) => {
          if (evt.key === "Escape") {
            closeCarMenu();
          }
        });
      }

      if (dom.priceModeToggle) {
        dom.priceModeToggle.addEventListener("click", (evt) => {
          const btn = evt.target.closest("[data-price-mode]");
          if (!btn) return;
          const nextMode = btn.getAttribute("data-price-mode") === "set" ? "set" : "one";
          if (nextMode === state.catalog.priceMode) return;
          state.catalog.priceMode = nextMode;

          dom.priceModeToggle.querySelectorAll("[data-price-mode]").forEach((b) => {
            const active = b.getAttribute("data-price-mode") === nextMode;
            b.classList.toggle("is-active", active);
            b.setAttribute("aria-pressed", active ? "true" : "false");
          });
          syncTabRail(dom.priceModeToggle);

          if (dom.productsGrid) {
            dom.productsGrid.querySelectorAll(".product-card[data-product-id]").forEach((card) => {
              const pid = card.getAttribute("data-product-id");
              const entry = pid ? productById.get(pid) : null;
              if (!entry) return;
              const p = entry.product;
              const isSet = nextMode === "set";
              const targetPrice = isSet ? p.price * 4 : p.price;
              const priceEl = card.querySelector(".product-price");
              if (priceEl) {
                animateNumber(priceEl, targetPrice, "\u00A0\u20BD", false);
              }
              const specEl = card.querySelector(".product-specs");
              if (specEl) {
                specEl.textContent = buildProductSpecLine(p);
              }
              const addBtn = card.querySelector(".product-add-btn");
              if (addBtn) {
                const inCart = state.cart.find((item) => item.id === String(p.id));
                addBtn.setAttribute("data-add-qty", isSet ? "4" : "1");
                if (isSet) {
                  addBtn.removeAttribute("data-add-one");
                  addBtn.setAttribute("data-add-set", String(p.id));
                } else {
                  addBtn.removeAttribute("data-add-set");
                  addBtn.setAttribute("data-add-one", String(p.id));
                }
                addBtn.textContent = inCart
                  ? "В корзине (" + inCart.qty + ")"
                  : isSet
                    ? "Комплект"
                    : "В корзину";
              }
            });
          }
        });
      }
    }

    function matchesStudsFilter(product, studsFilter) {
      if (!studsFilter || studsFilter === "all") return true;
      const norm = String(studsFilter).toLowerCase();
      if (norm === "studded" || norm === "true" || norm === "yes" || norm === "1") {
        return product.studded === true;
      }
      if (norm === "non-studded" || norm === "unstudded" || norm === "friction" || norm === "false" || norm === "no" || norm === "0") {
        return product.studded === false;
      }
      return true;
    }

    function getFilteredProducts() {
      const f = state.catalog;
      const query = f.search.trim().toLowerCase();

      const matched = products.filter((p) => {
        if (f.category !== "all" && p.category !== f.category) return false;
        if (f.width !== "all" && String(p.width) !== String(f.width)) return false;
        if (f.profile !== "all" && String(p.profile) !== String(f.profile)) return false;
        if (f.diameter !== "all" && String(p.diameter) !== String(f.diameter)) return false;
        if (f.category !== "wheels") {
          if (f.season !== "all" && p.season !== f.season) return false;
          if (!matchesStudsFilter(p, f.studs)) return false;
        }
        if (f.inStockOnly && !p.inStock) return false;
        if (query) {
          const haystack = [
            p.brand,
            p.model,
            p.fullTitle,
            p.specsLabel,
            p.width,
            p.profile,
            p.diameter
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        return true;
      });

      const sorted = matched.slice();
      if (f.sort === "price-asc") {
        sorted.sort((a, b) => a.price - b.price);
      } else if (f.sort === "price-desc") {
        sorted.sort((a, b) => b.price - a.price);
      }
      return sorted;
    }

    function getNearestFallbackProducts() {
      const f = state.catalog;
      const inStockPool = products.filter((p) => p.inStock);
      const scored = inStockPool.map((p, idx) => {
        let score = 0;
        if (f.category !== "all" && p.category === f.category) score += 10;
        if (f.diameter !== "all" && String(p.diameter) === String(f.diameter)) score += 5;
        if (f.season !== "all" && p.season === f.season) score += 3;
        if (f.width !== "all" && String(p.width) === String(f.width)) score += 2;
        return { product: p, score: score, idx: idx };
      });
      scored.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.idx - b.idx));
      return scored.slice(0, 4).map((entry) => entry.product);
    }

    function getCompactSizeLabel(product) {
      if (product.category === "wheels") {
        return [product.width + "x" + String(product.diameter || "").replace(/^R/i, ""), product.profile]
          .filter(Boolean)
          .join(", ");
      }
      if (product.width && product.profile && product.profile !== "Full" && product.diameter) {
        return product.width + "/" + product.profile + " " + product.diameter;
      }
      return [product.width, product.diameter].filter(Boolean).join(" ");
    }

    function getShortSeasonLabel(product) {
      if (product.category === "wheels") {
        return product.wheelType === "steel" ? "штампованный" : "литой диск";
      }
      if (product.season === "winter") {
        return product.studded ? "зима, шипы" : "зима, липучка";
      }
      if (product.season === "summer") return "лето";
      if (product.season === "allseason") return "всесезон";
      return "";
    }

    function buildProductSpecLine(product) {
      const sizeStr = getCompactSizeLabel(product);
      const seasonStr = getShortSeasonLabel(product);
      return [sizeStr, seasonStr].filter(Boolean).join(" · ");
    }

    function renderProductCard(product) {
      const isSetMode = state.catalog.priceMode === "set";
      const photoSrc = product.cutout || product.image;
      const titleStr = [product.brand, product.model].filter(Boolean).join(" ") || product.fullTitle;
      const specLine = buildProductSpecLine(product);
      const displayPrice = isSetMode ? product.price * 4 : product.price;

      const stockHtml = product.inStock
        ? '<span class="product-stock"><span class="product-stock-dot" aria-hidden="true"></span>В наличии</span>'
        : '<span class="product-stock is-order"><span class="product-stock-dot" aria-hidden="true"></span>Под заказ</span>';

      const promoHtml =
        product.promoType === "free_mount_4"
          ? '<span class="product-promo-cue">Монтаж 0\u00A0\u20BD от 4 шт.</span>'
          : product.promoType === "discount_25"
            ? '<span class="product-promo-cue">Монтаж −25%</span>'
            : "";

      const inCartItem = state.cart.find((item) => item.id === String(product.id));
      const addLabel = inCartItem
        ? "В корзине (" + inCartItem.qty + ")"
        : isSetMode
          ? "Комплект"
          : "В корзину";
      const addClass = inCartItem ? "product-add-btn is-in-cart" : "product-add-btn";
      const addModeAttr = isSetMode
        ? 'data-add-set="' + escapeHtml(product.id) + '"'
        : 'data-add-one="' + escapeHtml(product.id) + '"';
      const addQty = isSetMode ? "4" : "1";

      return (
        '<article class="product-card" data-product-id="' +
        escapeHtml(product.id) +
        '">' +
        '<div class="product-visual" tabindex="0" role="button" aria-label="Подробнее: ' +
        escapeHtml(titleStr) +
        '">' +
        '<img class="product-photo" src="' +
        escapeHtml(photoSrc) +
        '" alt="' +
        escapeHtml(product.fullTitle) +
        '" width="300" height="300">' +
        "</div>" +
        '<div class="product-body">' +
        '<div class="product-cues">' +
        stockHtml +
        promoHtml +
        "</div>" +
        '<h3 class="product-title" tabindex="0" role="button" aria-label="Подробнее: ' +
        escapeHtml(titleStr) +
        '">' +
        escapeHtml(titleStr) +
        "</h3>" +
        '<div class="product-specs tabular">' +
        escapeHtml(specLine) +
        "</div>" +
        '<div class="product-footer">' +
        '<div class="product-price tabular">' +
        escapeHtml(formatPrice(displayPrice)) +
        "</div>" +
        '<button type="button" class="' +
        addClass +
        '" ' +
        addModeAttr +
        ' data-add-cart="' +
        escapeHtml(product.id) +
        '" data-add-qty="' +
        addQty +
        '">' +
        escapeHtml(addLabel) +
        "</button>" +
        "</div>" +
        "</div>" +
        "</article>"
      );
    }

    function runProductGridFlip(firstRects) {
      if (!dom.productsGrid || prefersReducedMotion()) return;

      const cards = Array.from(dom.productsGrid.querySelectorAll(".product-card[data-product-id]"));
      let enteringIdx = 0;

      cards.forEach((card) => {
        if (typeof card.animate !== "function") return;
        const id = card.getAttribute("data-product-id");
        const first = firstRects.get(id);

        cancelElementAnimations(card);

        if (first) {
          const last = card.getBoundingClientRect();
          const dx = first.left - last.left;
          const dy = first.top - last.top;
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            card.animate(
              [
                { transform: "translate3d(" + dx.toFixed(1) + "px, " + dy.toFixed(1) + "px, 0)" },
                { transform: "translate3d(0, 0, 0)" }
              ],
              {
                duration: 320,
                easing: "cubic-bezier(0.23, 1, 0.32, 1)"
              }
            );
          }
        } else {
          const delay = GRID_STAGGER_MS[Math.min(enteringIdx, GRID_STAGGER_MS.length - 1)];
          enteringIdx += 1;
          card.animate(
            [
              { opacity: 0, transform: "scale(0.96) translateY(8px)" },
              { opacity: 1, transform: "scale(1) translateY(0)" }
            ],
            {
              duration: 280,
              delay: delay,
              easing: "cubic-bezier(0.23, 1, 0.32, 1)",
              fill: "backwards"
            }
          );
        }
      });
    }

    function renderCatalog(shouldAnimate) {
      if (!dom.productsGrid) return;

      const firstRects = new Map();
      if (shouldAnimate && !prefersReducedMotion()) {
        dom.productsGrid.querySelectorAll(".product-card[data-product-id]").forEach((card) => {
          const id = card.getAttribute("data-product-id");
          if (id) firstRects.set(id, card.getBoundingClientRect());
        });
      }

      const matched = getFilteredProducts();
      const totalCatalogStr = formatNumber(shop.totalCatalogCount || 5281);
      const hasActiveFilter =
        state.catalog.category !== "all" ||
        state.catalog.width !== "all" ||
        state.catalog.profile !== "all" ||
        state.catalog.diameter !== "all" ||
        state.catalog.season !== "all" ||
        state.catalog.studs !== "all" ||
        state.catalog.inStockOnly ||
        Boolean((state.catalog.search || "").trim());

      if (matched.length === 0) {
        const fallback = getNearestFallbackProducts();
        if (dom.emptyFallbackBanner) {
          dom.emptyFallbackBanner.hidden = false;
          dom.emptyFallbackBanner.innerHTML =
            "<p>По выбранным параметрам совпадений нет. Показаны ближайшие позиции в наличии.</p>" +
            '<button type="button" class="text-btn text-btn--underline" data-reset-filters>Сбросить фильтры</button>';
        }
        if (dom.resultsSummary) {
          dom.resultsSummary.textContent = "Совпадений нет";
        }
        if (dom.catalogMoreWrap) {
          dom.catalogMoreWrap.hidden = true;
        }
        dom.productsGrid.innerHTML = fallback.map(renderProductCard).join("");
      } else {
        if (dom.emptyFallbackBanner) {
          dom.emptyFallbackBanner.hidden = true;
          dom.emptyFallbackBanner.innerHTML = "";
        }
        const canCollapse = !hasActiveFilter && matched.length > 8;
        let visible = matched;
        if (canCollapse && !state.catalog.expanded) {
          if (state.catalog.sort === "popular") {
            const byId = new Map(matched.map((p) => [String(p.id), p]));
            const featured = FEATURED_DEFAULT_IDS.map((id) => byId.get(id)).filter(Boolean);
            visible = featured.length === 8 ? featured : matched.slice(0, 8);
          } else {
            visible = matched.slice(0, 8);
          }
        }

        if (dom.resultsSummary) {
          dom.resultsSummary.textContent = hasActiveFilter
            ? "Найдено " + matched.length + " из " + totalCatalogStr + " на складе"
            : totalCatalogStr + " позиция на складе";
        }
        if (dom.catalogMoreWrap && dom.catalogToggleBtn) {
          dom.catalogMoreWrap.hidden = !canCollapse;
          dom.catalogToggleBtn.textContent = state.catalog.expanded
            ? "Свернуть"
            : "Показать все " + matched.length;
        }
        dom.productsGrid.innerHTML = visible.map(renderProductCard).join("");
      }

      if (shouldAnimate) {
        runProductGridFlip(firstRects);
      }
    }

    function clearActiveTireTransitionNames() {
      document.querySelectorAll('[style*="view-transition-name"]').forEach((el) => {
        if (el.style.viewTransitionName === "active-tire") {
          el.style.viewTransitionName = "";
        }
      });
      if (dom.quickviewImg) {
        dom.quickviewImg.style.viewTransitionName = "";
      }
    }

    function populateQuickView(product) {
      state.quickviewProductId = String(product.id);
      const photoSrc = product.cutout || product.image;

      if (dom.quickviewTitle) dom.quickviewTitle.textContent = product.fullTitle || "";
      if (dom.quickviewImg) {
        dom.quickviewImg.src = photoSrc;
        dom.quickviewImg.alt = product.fullTitle || "";
      }
      if (dom.quickviewMeta) {
        const stockStr = product.inStock
          ? "В наличии на Источной, 38: " + product.stockCount + " шт."
          : "Под заказ: поставка со склада от 4 шт.";
        const promoStr =
          product.promoType === "free_mount_4"
            ? "Шиномонтаж 0\u00A0\u20BD от 4 шт."
            : product.promoType === "discount_25"
              ? "Скидка 25% на грузовой монтаж"
              : "Примерка на ступицу в боксе";
        dom.quickviewMeta.innerHTML =
          '<span class="badge ' +
          (product.inStock ? "badge-success" : "badge-warning") +
          ' tabular">' +
          escapeHtml(stockStr) +
          "</span>" +
          '<span class="badge badge-accent">' +
          escapeHtml(promoStr) +
          "</span>";
      }

      if (dom.quickviewSpecs) {
        const rows = [
          { label: "Бренд", value: product.brand || CATEGORY_LABELS[product.category] || "" },
          { label: "Модель", value: product.model || "" },
          { label: "Категория", value: CATEGORY_LABELS[product.category] || "" },
          { label: "Параметры", value: product.specsLabel || getCompactSizeLabel(product) }
        ];
        dom.quickviewSpecs.innerHTML = rows
          .map(
            (r) =>
              '<div class="quickview-spec-row"><dt>' +
              escapeHtml(r.label) +
              "</dt><dd>" +
              escapeHtml(r.value) +
              "</dd></div>"
          )
          .join("");
      }

      if (dom.quickviewPrice) dom.quickviewPrice.textContent = formatPrice(product.price);
      if (dom.quickviewSetPrice) dom.quickviewSetPrice.textContent = formatPrice(product.price * 4);
      if (dom.quickviewAddOne) dom.quickviewAddOne.setAttribute("data-product-id", String(product.id));
      if (dom.quickviewAddSet) dom.quickviewAddSet.setAttribute("data-product-id", String(product.id));
    }

    function openQuickView(productId, triggerEl) {
      if (!dom.quickviewDialog) return;
      const found = productById.get(String(productId));
      if (!found) return;
      const product = found.product;

      clearActiveTireTransitionNames();

      const cardEl =
        (triggerEl && triggerEl.closest(".product-card")) ||
        (dom.productsGrid &&
          dom.productsGrid.querySelector('.product-card[data-product-id="' + product.id + '"]'));
      const sourcePhoto = cardEl ? cardEl.querySelector(".product-photo") : null;

      const canViewTransition =
        typeof document.startViewTransition === "function" &&
        !prefersReducedMotion() &&
        Boolean(sourcePhoto) &&
        Boolean(dom.quickviewImg);

      if (canViewTransition) {
        sourcePhoto.style.viewTransitionName = "active-tire";
        try {
          const transition = document.startViewTransition(() => {
            sourcePhoto.style.viewTransitionName = "";
            populateQuickView(product);
            dom.quickviewImg.style.viewTransitionName = "active-tire";
            closingDialogs.delete(dom.quickviewDialog);
            cancelElementAnimations(dom.quickviewDialog);
            if (typeof dom.quickviewDialog.showModal === "function") {
              if (!dom.quickviewDialog.open) dom.quickviewDialog.showModal();
            } else {
              dom.quickviewDialog.setAttribute("open", "");
            }
          });
          if (transition && transition.finished && typeof transition.finished.finally === "function") {
            transition.finished.catch(() => {}).finally(clearActiveTireTransitionNames);
          } else {
            clearActiveTireTransitionNames();
          }
          return;
        } catch (_err) {
          clearActiveTireTransitionNames();
        }
      }

      populateQuickView(product);
      openDialogAnimated(dom.quickviewDialog);
    }

    function resetAllFilters() {
      state.catalog.category = "all";
      state.catalog.width = "all";
      state.catalog.profile = "all";
      state.catalog.diameter = "all";
      state.catalog.season = "all";
      state.catalog.studs = "all";
      state.catalog.search = "";
      state.catalog.inStockOnly = false;
      state.catalog.sort = "popular";
      state.catalog.expanded = false;
      state.catalog.carPresetId = null;

      if (dom.heroWidth) dom.heroWidth.value = "all";
      if (dom.heroProfile) dom.heroProfile.value = "all";
      if (dom.heroDiameter) dom.heroDiameter.value = "all";
      if (dom.heroCarSelect) dom.heroCarSelect.value = "";

      refreshCategoryDependentFilters();
      syncCarPickerUI();
      renderCatalog(true);
    }

    function applyCategory(category) {
      state.catalog.category = category || "all";
      state.catalog.width = "all";
      state.catalog.profile = "all";
      state.catalog.diameter = "all";
      state.catalog.season = "all";
      state.catalog.studs = "all";
      state.catalog.carPresetId = null;

      refreshCategoryDependentFilters();
      syncCarPickerUI();
      renderCatalog(true);
    }

    function bindCatalogControls() {
      if (dom.categoryTabs) {
        dom.categoryTabs.addEventListener("click", (evt) => {
          const tabBtn = evt.target.closest(".cat-tab[data-category]");
          if (!tabBtn) return;
          applyCategory(tabBtn.getAttribute("data-category"));
        });
      }

      const selectBindings = [
        [dom.filterWidth, "width"],
        [dom.filterProfile, "profile"],
        [dom.filterDiameter, "diameter"],
        [dom.filterSeason, "season"],
        [dom.filterStuds, "studs"],
        [dom.filterSort, "sort"]
      ];

      selectBindings.forEach(([el, key]) => {
        if (!el) return;
        el.addEventListener("change", () => {
          state.catalog[key] = el.value;
          if (key !== "sort") {
            state.catalog.carPresetId = null;
            syncCarPickerUI();
            updateMobileFiltersBadge();
          }
          renderCatalog(true);
        });
      });

      if (dom.filterSearch) {
        dom.filterSearch.addEventListener("input", () => {
          state.catalog.search = dom.filterSearch.value;
          renderCatalog(true);
        });
      }

      if (dom.filterInStock) {
        dom.filterInStock.addEventListener("change", () => {
          state.catalog.inStockOnly = dom.filterInStock.checked;
          updateMobileFiltersBadge();
          renderCatalog(true);
        });
      }

      if (dom.filterResetBtn) {
        dom.filterResetBtn.addEventListener("click", resetAllFilters);
      }

      if (dom.catalogToggleBtn) {
        dom.catalogToggleBtn.addEventListener("click", () => {
          state.catalog.expanded = !state.catalog.expanded;
          renderCatalog(true);
        });
      }

      document.addEventListener("click", (evt) => {
        if (evt.target.closest("[data-reset-filters]")) {
          resetAllFilters();
        }
      });

      if (dom.productsGrid) {
        dom.productsGrid.addEventListener("click", (evt) => {
          const addOneBtn = evt.target.closest("[data-add-one]");
          if (addOneBtn) {
            addToCart(addOneBtn.getAttribute("data-add-one"), 1);
            return;
          }

          const addSetBtn = evt.target.closest("[data-add-set]");
          if (addSetBtn) {
            addToCart(addSetBtn.getAttribute("data-add-set"), 4);
            return;
          }

          const addBtn = evt.target.closest("[data-add-cart]");
          if (addBtn) {
            const productId = addBtn.getAttribute("data-add-cart");
            const qty = parseInt(addBtn.getAttribute("data-add-qty"), 10) || 1;
            addToCart(productId, qty);
            return;
          }

          const visualEl = evt.target.closest(".product-visual, .product-title");
          if (visualEl) {
            const cardEl = visualEl.closest(".product-card[data-product-id]");
            if (cardEl) {
              openQuickView(cardEl.getAttribute("data-product-id"), visualEl);
            }
          }
        });

        dom.productsGrid.addEventListener("keydown", (evt) => {
          if (evt.key !== "Enter" && evt.key !== " ") return;
          const triggerEl = evt.target.closest(".product-visual, .product-title");
          if (!triggerEl) return;
          evt.preventDefault();
          const cardEl = triggerEl.closest(".product-card[data-product-id]");
          if (cardEl) {
            openQuickView(cardEl.getAttribute("data-product-id"), triggerEl);
          }
        });
      }

      if (dom.quickviewAddOne) {
        dom.quickviewAddOne.addEventListener("click", () => {
          const pid = dom.quickviewAddOne.getAttribute("data-product-id") || state.quickviewProductId;
          if (!pid) return;
          addToCart(pid, 1);
          closeDialogAnimated(dom.quickviewDialog);
        });
      }

      if (dom.quickviewAddSet) {
        dom.quickviewAddSet.addEventListener("click", () => {
          const pid = dom.quickviewAddSet.getAttribute("data-product-id") || state.quickviewProductId;
          if (!pid) return;
          addToCart(pid, 4);
          closeDialogAnimated(dom.quickviewDialog);
        });
      }
    }

    function renderBrandsStrip() {
      if (!dom.brandsStrip || brands.length === 0) return;

      dom.brandsStrip.innerHTML = brands
        .map(
          (brand) =>
            '<div class="brand-tile" title="' +
            escapeHtml(brand.name) +
            '">' +
            '<img class="brand-logo" src="' +
            escapeHtml(brand.logo) +
            '" alt="' +
            escapeHtml(brand.name) +
            '" width="136" height="36">' +
            "</div>"
        )
        .join("");
    }

    /* ------------------------------------------------------------------------
       8. Audit Dialog, Verbatim 2GIS Reviews, Booking Slots & Section Scroll
       ------------------------------------------------------------------------ */

    function renderAuditCards() {
      if (!dom.auditCardsContainer || !Array.isArray(data.auditFindings)) return;
      dom.auditCardsContainer.innerHTML = data.auditFindings
        .map((item, idx) => {
          const badgeText = item.badge || "Правка " + (idx + 1);
          const pageMarkup = item.oldPageUrl
            ? '<a class="badge badge-neutral" href="' +
              escapeHtml(item.oldPageUrl) +
              '" target="_blank" rel="noopener noreferrer">' +
              escapeHtml(item.oldPageLabel || item.oldPageUrl) +
              "</a>"
            : '<span class="badge badge-neutral">' + escapeHtml(item.oldPageLabel || "") + "</span>";

          return (
            '<article class="audit-card">' +
            '<div class="audit-card-head">' +
            '<span class="badge badge-accent">' +
            escapeHtml(badgeText) +
            "</span>" +
            pageMarkup +
            "</div>" +
            '<h3 class="audit-card-title">' +
            escapeHtml(item.title) +
            "</h3>" +
            '<div class="audit-compare-grid">' +
            '<div class="audit-col audit-col--before">' +
            '<div class="audit-col-label">Было на сайте</div>' +
            '<p class="audit-col-text">' +
            escapeHtml(item.beforeText) +
            "</p>" +
            "</div>" +
            '<div class="audit-col audit-col--after">' +
            '<div class="audit-col-label">Стало в новой версии</div>' +
            '<p class="audit-col-text">' +
            escapeHtml(item.afterText) +
            "</p>" +
            "</div>" +
            "</div>" +
            '<div class="audit-card-foot">' +
            '<button type="button" class="text-btn text-btn--underline" data-jump-section="' +
            escapeHtml(item.targetSectionId) +
            '">Перейти к разделу</button>' +
            "</div>" +
            "</article>"
          );
        })
        .join("");
    }

    function renderReviews() {
      if (!dom.reviewsGrid || !Array.isArray(data.reviews)) return;
      dom.reviewsGrid.innerHTML = data.reviews
        .map((rev) => {
          const starsCount = clamp(parseInt(rev.rating, 10) || 5, 1, 5);
          const starsHtml = new Array(starsCount).fill(STAR_SVG).join("");
          const dateSource = [rev.date, rev.source].filter(Boolean).join(" · ");
          return (
            '<article class="review-card">' +
            '<div class="review-stars" aria-label="Оценка ' +
            starsCount +
            ' из 5">' +
            starsHtml +
            "</div>" +
            '<p class="review-text">' +
            escapeHtml(rev.text) +
            "</p>" +
            '<footer class="review-meta">' +
            '<span class="review-author">' +
            escapeHtml(rev.author || "") +
            "</span>" +
            '<span class="tabular">' +
            escapeHtml(dateSource) +
            "</span>" +
            "</footer>" +
            "</article>"
          );
        })
        .join("");
    }

    function renderBookingSlots() {
      if (!dom.bookingSlots || !Array.isArray(tariffs.timeSlots)) return;
      dom.bookingSlots.innerHTML = tariffs.timeSlots
        .map((slot) => {
          const isBusy = Boolean(slot.busy);
          const isSelected = !isBusy && state.calc.selectedSlot === slot.time;
          const classes = ["slot-btn"];
          if (isBusy) classes.push("is-busy");
          if (isSelected) classes.push("is-selected");
          const label = isBusy ? slot.time + " (занято)" : slot.time;
          return (
            '<button type="button" class="' +
            classes.join(" ") +
            '" data-slot="' +
            escapeHtml(slot.time) +
            '"' +
            (isBusy ? ' disabled title="Время занято"' : "") +
            ' aria-label="' +
            escapeHtml(label) +
            '" aria-pressed="' +
            (isSelected ? "true" : "false") +
            '">' +
            escapeHtml(slot.time) +
            "</button>"
          );
        })
        .join("");
    }

    function scrollToAndHighlight(targetId) {
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      targetEl.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });

      if (state.highlightTimer) window.clearTimeout(state.highlightTimer);
      if (state.highlightedEl) state.highlightedEl.classList.remove("section-highlight");
      void targetEl.offsetWidth;
      targetEl.classList.add("section-highlight");
      state.highlightedEl = targetEl;

      state.highlightTimer = window.setTimeout(() => {
        targetEl.classList.remove("section-highlight");
        state.highlightedEl = null;
        state.highlightTimer = null;
      }, 1400);
    }

    function bindAuditAndJumpControls() {
      if (dom.openAuditBtn && dom.auditDialog) {
        dom.openAuditBtn.addEventListener("click", () => {
          openDialogAnimated(dom.auditDialog);
        });
      }

      document.addEventListener("click", (evt) => {
        const jumpBtn = evt.target.closest("[data-jump-section]");
        if (!jumpBtn) return;

        const targetId = jumpBtn.getAttribute("data-jump-section");
        if (!targetId) return;

        if (dom.auditDialog && dom.auditDialog.open) {
          closeDialogAnimated(dom.auditDialog, () => {
            window.requestAnimationFrame(() => scrollToAndHighlight(targetId));
          });
        } else {
          scrollToAndHighlight(targetId);
        }
      });
    }

    /* ------------------------------------------------------------------------
       9. Confirmation Ticket (Zero Fake QR, 2GIS Route + Call Buttons)
       ------------------------------------------------------------------------ */

    function formatTicketValueHtml(rawValue) {
      const escaped = escapeHtml(rawValue);
      return escaped
        .replace(/(\+?\d[\d\s()-]{8,}\d)/g, '<span class="nowrap">$1</span>')
        .replace(/(\d{2}:\d{2}[\u2013-]\d{2}:\d{2})/g, '<span class="nowrap">$1</span>');
    }

    function renderConfirmationPassHtml(opts) {
      const rowsHtml = (opts.rows || [])
        .map(
          (row) =>
            "<div><span>" +
            escapeHtml(row.label) +
            ': </span><strong class="tabular">' +
            formatTicketValueHtml(row.value) +
            "</strong></div>"
        )
        .join("");

      const listHtml =
        Array.isArray(opts.items) && opts.items.length > 0
          ? "<div><strong>Состав заказа:</strong><ul>" +
            opts.items
              .map(
                (item) =>
                  "<li>" +
                  escapeHtml(item.title) +
                  " × " +
                  item.qty +
                  ' шт.: <strong class="tabular nowrap">' +
                  escapeHtml(formatPrice(item.lineTotal)) +
                  "</strong></li>"
              )
              .join("") +
            "</ul></div>"
          : "";

      const gisUrl = shop.url2gis || "https://2gis.ru/tomsk/firm/422740746057484";
      const hoursHtml =
        formatTicketValueHtml(shop.hoursWeekdays || "Будни 09:00–19:00") +
        ", " +
        formatTicketValueHtml(shop.hoursWeekend || "Выходные 09:00–17:00");

      return (
        '<div class="confirm-ticket">' +
        '<div class="confirm-ticket-header">' +
        '<span class="confirm-ticket-brand">' +
        escapeHtml(opts.passType || "Талон записи") +
        "</span>" +
        '<span class="confirm-ticket-code tabular nowrap">' +
        escapeHtml(opts.code) +
        "</span>" +
        "</div>" +
        '<div class="confirm-ticket-body">' +
        rowsHtml +
        listHtml +
        "<div><span>" +
        escapeHtml(opts.totalLabel || "Итого") +
        ': </span><strong class="tabular nowrap">' +
        escapeHtml(formatPrice(opts.totalAmount)) +
        "</strong></div>" +
        "</div>" +
        '<div class="confirm-ticket-tear" aria-hidden="true"></div>' +
        '<div class="confirm-ticket-footer">' +
        '<div class="confirm-ticket-address">' +
        "<strong>" +
        escapeHtml(shop.address || "г. Томск, ул. Источная, 38") +
        "</strong>" +
        '<span class="tabular">' +
        hoursHtml +
        "</span>" +
        "</div>" +
        '<div class="confirm-ticket-actions">' +
        '<a href="' +
        escapeHtml(gisUrl) +
        '" target="_blank" rel="noopener noreferrer" class="btn btn-accent">Маршрут в 2ГИС</a>' +
        '<a href="tel:+73822510417" class="btn btn-outline">Позвонить</a>' +
        "</div>" +
        "</div>" +
        "</div>" +
        '<p class="calc-note" style="margin-top:12px">Предпросмотр сайта: заявка на ' +
        escapeHtml(shop.email || "2000-disk@mail.ru") +
        " не отправлена.</p>"
      );
    }

    /* ------------------------------------------------------------------------
       10. Phone Input Mask (Digits-Only Russian +7 (XXX) XXX-XX-XX, 11 Digits)
       ------------------------------------------------------------------------ */

    function normalizeRussianPhoneDigits(raw) {
      let digits = String(raw || "").replace(/\D/g, "");
      if (!digits) return "";
      if (digits[0] === "8") {
        digits = "7" + digits.slice(1);
      } else if (digits[0] !== "7") {
        digits = "7" + digits;
      }
      return digits.slice(0, 11);
    }

    function formatRussianPhone(digits) {
      if (!digits) return "";
      const clean = normalizeRussianPhoneDigits(digits);
      if (!clean) return "";
      let out = "+7";
      if (clean.length > 1) out += " (" + clean.slice(1, 4);
      if (clean.length > 4) out += ") " + clean.slice(4, 7);
      if (clean.length > 7) out += "-" + clean.slice(7, 9);
      if (clean.length > 9) out += "-" + clean.slice(9, 11);
      return out;
    }

    function caretIndexAfterNDigits(formatted, digitCount) {
      if (digitCount <= 0) return 0;
      let seen = 0;
      for (let i = 0; i < formatted.length; i += 1) {
        if (/\d/.test(formatted[i])) {
          seen += 1;
          if (seen === digitCount) return i + 1;
        }
      }
      return formatted.length;
    }

    function setPhoneFieldError(inputEl, message) {
      if (!inputEl) return;
      const errId = inputEl.getAttribute("aria-describedby");
      const errEl = errId ? document.getElementById(errId) : null;
      const hasError = Boolean(message);
      inputEl.classList.toggle("is-invalid", hasError);
      inputEl.setAttribute("aria-invalid", hasError ? "true" : "false");
      if (typeof inputEl.setCustomValidity === "function") {
        inputEl.setCustomValidity(message || "");
      }
      if (errEl) {
        errEl.textContent = message || "";
        errEl.hidden = !hasError;
      }
    }

    function validatePhoneField(inputEl) {
      if (!inputEl) return true;
      const digits = normalizeRussianPhoneDigits(inputEl.value);
      if (digits.length < 11) {
        const msg =
          digits.length === 0
            ? "Введите номер телефона (11 цифр)"
            : "Введите полный номер из 11 цифр, например +7 (913) 000-00-00";
        setPhoneFieldError(inputEl, msg);
        return false;
      }
      setPhoneFieldError(inputEl, "");
      return true;
    }

    function setupPhoneInputs() {
      const telInputs = Array.from(document.querySelectorAll('input[type="tel"]'));
      telInputs.forEach((inputEl) => {
        inputEl.setAttribute("inputmode", "numeric");
        inputEl.setAttribute("autocomplete", "tel");
        inputEl.setAttribute("maxlength", "18");

        inputEl.addEventListener("keydown", (evt) => {
          if (evt.ctrlKey || evt.metaKey || evt.altKey) return;

          if (evt.key === "Backspace") {
            const start = inputEl.selectionStart;
            const end = inputEl.selectionEnd;
            if (start != null && start === end && start > 0) {
              const val = inputEl.value;
              if (/\D/.test(val[start - 1])) {
                evt.preventDefault();
                const digitsBefore = val.slice(0, start).replace(/\D/g, "").length;
                const allDigits = val.replace(/\D/g, "");
                if (digitsBefore <= 1) {
                  inputEl.value = "";
                  setPhoneFieldError(inputEl, "");
                  return;
                }
                const nextRawDigits =
                  allDigits.slice(0, digitsBefore - 1) + allDigits.slice(digitsBefore);
                const formatted = formatRussianPhone(nextRawDigits);
                inputEl.value = formatted;
                const nextCaret = caretIndexAfterNDigits(formatted, digitsBefore - 1);
                inputEl.setSelectionRange(nextCaret, nextCaret);
                setPhoneFieldError(inputEl, "");
              }
            }
            return;
          }

          if (evt.key.length === 1 && !/^\d$/.test(evt.key)) {
            evt.preventDefault();
          }
        });

        inputEl.addEventListener("beforeinput", (evt) => {
          if (
            (evt.inputType === "insertText" || evt.inputType === "insertCompositionText") &&
            typeof evt.data === "string" &&
            evt.data.length > 0 &&
            !/\d/.test(evt.data)
          ) {
            evt.preventDefault();
          }
        });

        inputEl.addEventListener("paste", (evt) => {
          const clip = evt.clipboardData ? evt.clipboardData.getData("text") : "";
          evt.preventDefault();
          const pastedDigits = String(clip || "").replace(/\D/g, "");
          if (!pastedDigits) return;

          let formatted = "";
          if (pastedDigits.length >= 10) {
            formatted = formatRussianPhone(pastedDigits);
          } else {
            const start = inputEl.selectionStart != null ? inputEl.selectionStart : inputEl.value.length;
            const end = inputEl.selectionEnd != null ? inputEl.selectionEnd : inputEl.value.length;
            const merged = inputEl.value.slice(0, start) + pastedDigits + inputEl.value.slice(end);
            formatted = formatRussianPhone(merged);
          }
          inputEl.value = formatted;
          inputEl.setSelectionRange(formatted.length, formatted.length);
          setPhoneFieldError(inputEl, "");
        });

        inputEl.addEventListener("input", (evt) => {
          const raw = inputEl.value;
          const isBackwardDelete = evt && evt.inputType === "deleteContentBackward";
          const rawDigits = raw.replace(/\D/g, "");

          if (!rawDigits || (isBackwardDelete && rawDigits === "7" && raw.indexOf("(") !== -1)) {
            inputEl.value = "";
            setPhoneFieldError(inputEl, "");
            return;
          }

          const start = inputEl.selectionStart != null ? inputEl.selectionStart : raw.length;
          const wasAtEnd = start >= raw.length;
          const digitsBeforeCaret = raw.slice(0, start).replace(/\D/g, "").length;
          const normalized = normalizeRussianPhoneDigits(rawDigits);
          const formatted = formatRussianPhone(normalized);
          inputEl.value = formatted;

          if (wasAtEnd) {
            inputEl.setSelectionRange(formatted.length, formatted.length);
          } else {
            const nextCaret = caretIndexAfterNDigits(formatted, Math.min(digitsBeforeCaret, normalized.length));
            inputEl.setSelectionRange(nextCaret, nextCaret);
          }
          setPhoneFieldError(inputEl, "");
        });
      });
    }

    /* ------------------------------------------------------------------------
       10b. Cart Drawer + Promos + B2B Checkout
       ------------------------------------------------------------------------ */

    function getCartStats() {
      let totalQty = 0;
      let subtotal = 0;
      let passengerQty = 0;
      let hasCommercial = false;
      const detailedItems = [];

      state.cart.forEach((entry) => {
        const found = productById.get(String(entry.id));
        if (!found) return;
        const p = found.product;
        const lineTotal = p.price * entry.qty;
        totalQty += entry.qty;
        subtotal += lineTotal;
        if (p.category === "passenger") passengerQty += entry.qty;
        if (p.category === "truck" || p.category === "special") hasCommercial = true;
        detailedItems.push({ product: p, qty: entry.qty, lineTotal: lineTotal });
      });

      return {
        totalQty: totalQty,
        subtotal: subtotal,
        passengerQty: passengerQty,
        hasCommercial: hasCommercial,
        items: detailedItems
      };
    }

    function syncCartPromoToCalculator(stats, immediate) {
      const eligible = stats && stats.passengerQty >= 4;
      if (eligible) {
        if (!state.calc.boughtTires) {
          state.calc.boughtTires = true;
          state.calc.cartAutoFreeMount = true;
          renderCalculator(Boolean(immediate));
        }
      } else if (state.calc.cartAutoFreeMount) {
        state.calc.boughtTires = false;
        state.calc.cartAutoFreeMount = false;
        renderCalculator(Boolean(immediate));
      }
    }

    function addToCart(productId, qty) {
      const idStr = String(productId);
      const found = productById.get(idStr);
      if (!found) return;

      const prevStats = getCartStats();
      const addCount = Math.max(1, parseInt(qty, 10) || 1);
      const existing = state.cart.find((item) => item.id === idStr);
      if (existing) {
        existing.qty = clamp(existing.qty + addCount, 1, 99);
      } else {
        state.cart.push({ id: idStr, qty: clamp(addCount, 1, 99) });
      }
      saveCartToStorage();
      const nextStats = getCartStats();

      renderCartUI(false);
      syncCartPromoToCalculator(nextStats, false);
      renderCatalog(false);
      showCartToast(found.product, addCount, prevStats, nextStats);

      if (dom.openCartBtn && !prefersReducedMotion() && typeof dom.openCartBtn.animate === "function") {
        cancelElementAnimations(dom.openCartBtn);
        dom.openCartBtn.animate(
          [{ transform: "scale(1)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }],
          { duration: 240, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
        );
      }
    }

    function updateCartQty(productId, delta) {
      const idStr = String(productId);
      const idx = state.cart.findIndex((item) => item.id === idStr);
      if (idx === -1) return;
      const nextQty = state.cart[idx].qty + delta;
      if (nextQty <= 0) {
        state.cart.splice(idx, 1);
      } else {
        state.cart[idx].qty = clamp(nextQty, 1, 99);
      }
      saveCartToStorage();
      renderCartUI(false);
      syncCartPromoToCalculator(getCartStats(), false);
      renderCatalog(false);
    }

    function removeCartItem(productId) {
      const idStr = String(productId);
      state.cart = state.cart.filter((item) => item.id !== idStr);
      saveCartToStorage();
      renderCartUI(false);
      syncCartPromoToCalculator(getCartStats(), false);
      renderCatalog(false);
    }

    function renderCartUI(immediate) {
      const stats = getCartStats();

      if (dom.cartCountBadge) dom.cartCountBadge.textContent = String(stats.totalQty);
      if (dom.openCartBtn) dom.openCartBtn.classList.toggle("has-items", stats.totalQty > 0);
      if (dom.cartSubtotal) animateNumber(dom.cartSubtotal, stats.subtotal, "\u00A0\u20BD", Boolean(immediate));

      if (dom.cartPromoBanner) {
        const promoLines = [];
        let isSuccessBanner = false;

        if (stats.passengerQty >= 4) {
          isSuccessBanner = true;
          promoLines.push("<p>Акция применена: шиномонтаж комплекта (снятие, монтаж, балансировка) за 0\u00A0\u20BD</p>");
        } else if (stats.passengerQty >= 1 && stats.passengerQty <= 3) {
          const remaining = 4 - stats.passengerQty;
          promoLines.push("<p>Добавьте ещё " + remaining + " шт. легковых шин для бесплатного шиномонтажа.</p>");
        }

        if (stats.hasCommercial) {
          promoLines.push("<p>Скидка 25% на грузовой и спецшиномонтаж на Источной, 38</p>");
        }

        dom.cartPromoBanner.classList.remove("is-success", "is-warning");
        if (promoLines.length > 0) {
          dom.cartPromoBanner.hidden = false;
          dom.cartPromoBanner.classList.add(isSuccessBanner ? "is-success" : "is-warning");
          dom.cartPromoBanner.innerHTML = promoLines.join("");
        } else {
          dom.cartPromoBanner.hidden = true;
          dom.cartPromoBanner.innerHTML = "";
        }
      }

      if (dom.cartItemsList) {
        if (stats.items.length === 0) {
          dom.cartItemsList.innerHTML =
            '<div class="cart-empty"><p>Корзина пока пуста. Добавьте шины или диски из каталога, чтобы оформить заявку или получить шиномонтаж за 0\u00A0\u20BD.</p></div>';
        } else {
          dom.cartItemsList.innerHTML = stats.items
            .map(
              ({ product, qty, lineTotal }) =>
                '<div class="cart-item" data-cart-id="' +
                escapeHtml(product.id) +
                '">' +
                "<div>" +
                '<div class="cart-item-title">' +
                escapeHtml(product.fullTitle) +
                "</div>" +
                '<div class="cart-item-meta tabular">' +
                escapeHtml(formatPrice(product.price)) +
                " за шт., итого " +
                escapeHtml(formatPrice(lineTotal)) +
                "</div>" +
                "</div>" +
                '<div class="cart-item-controls">' +
                '<div class="qty-stepper">' +
                '<button type="button" class="qty-btn" data-cart-dec="' +
                escapeHtml(product.id) +
                '" aria-label="Уменьшить количество">\u2212</button>' +
                '<span class="tabular">' +
                qty +
                "</span>" +
                '<button type="button" class="qty-btn" data-cart-inc="' +
                escapeHtml(product.id) +
                '" aria-label="Увеличить количество">+</button>' +
                "</div>" +
                '<button type="button" class="icon-btn" data-cart-remove="' +
                escapeHtml(product.id) +
                '" aria-label="Удалить позицию">' +
                TRASH_SVG +
                "</button>" +
                "</div>" +
                "</div>"
            )
            .join("");
        }
      }
    }

    function setCartCustomerType(type) {
      const normalized = type === "b2b" ? "b2b" : "b2c";
      state.cartCustomerType = normalized;

      if (dom.cartCheckoutForm) {
        dom.cartCheckoutForm.querySelectorAll("[data-cart-customer]").forEach((btn) => {
          const active = btn.getAttribute("data-cart-customer") === normalized;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
      }

      const isB2b = normalized === "b2b";
      if (dom.cartB2bFields) dom.cartB2bFields.hidden = !isB2b;
      if (dom.cartCompany) dom.cartCompany.required = isB2b;
      if (dom.cartInn) dom.cartInn.required = isB2b;
    }

    function getSelectedOptionLabel(selectEl) {
      if (!selectEl) return "";
      const opt = selectEl.options[selectEl.selectedIndex];
      return opt ? opt.textContent.trim() : selectEl.value;
    }

    function bindCartControls() {
      if (dom.openCartBtn && dom.cartDialog) {
        dom.openCartBtn.addEventListener("click", () => {
          renderCartUI(true);
          openDialogAnimated(dom.cartDialog);
        });
      }

      if (dom.cartItemsList) {
        dom.cartItemsList.addEventListener("click", (evt) => {
          const decBtn = evt.target.closest("[data-cart-dec]");
          if (decBtn) {
            updateCartQty(decBtn.getAttribute("data-cart-dec"), -1);
            return;
          }
          const incBtn = evt.target.closest("[data-cart-inc]");
          if (incBtn) {
            updateCartQty(incBtn.getAttribute("data-cart-inc"), 1);
            return;
          }
          const remBtn = evt.target.closest("[data-cart-remove]");
          if (remBtn) {
            removeCartItem(remBtn.getAttribute("data-cart-remove"));
          }
        });
      }

      if (dom.cartCheckoutForm) {
        dom.cartCheckoutForm.addEventListener("click", (evt) => {
          const toggleBtn = evt.target.closest("[data-cart-customer]");
          if (!toggleBtn) return;
          setCartCustomerType(toggleBtn.getAttribute("data-cart-customer"));
        });

        dom.cartCheckoutForm.addEventListener("submit", (evt) => {
          evt.preventDefault();
          const stats = getCartStats();
          if (stats.items.length === 0) {
            if (dom.cartPromoBanner) {
              dom.cartPromoBanner.hidden = false;
              dom.cartPromoBanner.classList.remove("is-success");
              dom.cartPromoBanner.classList.add("is-warning");
              dom.cartPromoBanner.innerHTML = "<p>Сначала добавьте хотя бы один товар из каталога.</p>";
            }
            return;
          }

          const customerName = dom.cartCustomerName ? dom.cartCustomerName.value.trim() : "";
          const customerPhone = dom.cartCustomerPhone ? dom.cartCustomerPhone.value.trim() : "";
          const company = dom.cartCompany ? dom.cartCompany.value.trim() : "";
          const inn = dom.cartInn ? dom.cartInn.value.trim() : "";

          if (!customerName) {
            if (dom.cartCustomerName) dom.cartCustomerName.focus();
            if (dom.cartCheckoutForm.reportValidity) dom.cartCheckoutForm.reportValidity();
            return;
          }
          if (!validatePhoneField(dom.cartCustomerPhone)) {
            if (dom.cartCustomerPhone) dom.cartCustomerPhone.focus();
            if (dom.cartCheckoutForm.reportValidity) dom.cartCheckoutForm.reportValidity();
            return;
          }
          if (state.cartCustomerType === "b2b" && (!company || !inn)) {
            if (dom.cartCheckoutForm.reportValidity) dom.cartCheckoutForm.reportValidity();
            return;
          }

          const orderId = "УШ-" + String(Date.now()).slice(-5);
          const fulfillmentLabel =
            getSelectedOptionLabel(dom.cartFulfillment) || "Самовывоз (ул. Источная, 38)";
          const paymentLabel = getSelectedOptionLabel(dom.cartPayment) || "При получении";

          const appliedPromos = [];
          if (stats.passengerQty >= 4) appliedPromos.push("Бесплатный шиномонтаж комплекта (0\u00A0\u20BD)");
          if (stats.hasCommercial) appliedPromos.push("Скидка 25% на грузовой и спецшиномонтаж на Источной, 38");

          const passRows = [{ label: "Покупатель", value: customerName + " (" + customerPhone + ")" }];
          if (state.cartCustomerType === "b2b") {
            passRows.push({ label: "Организация", value: company + " (ИНН " + inn + ")" });
          }
          passRows.push(
            { label: "Получение", value: fulfillmentLabel },
            { label: "Оплата", value: paymentLabel }
          );
          if (appliedPromos.length > 0) {
            passRows.push({ label: "Применённые акции", value: appliedPromos.join("; ") });
          }

          if (dom.cartDialog && dom.cartDialog.open) {
            cancelElementAnimations(dom.cartDialog);
            closingDialogs.delete(dom.cartDialog);
            dom.cartDialog.close();
          }

          if (dom.confirmDialogTitle) dom.confirmDialogTitle.textContent = "Заказ " + orderId + " оформлен";
          if (dom.confirmTicketBody) {
            dom.confirmTicketBody.innerHTML = renderConfirmationPassHtml({
              passType: state.cartCustomerType === "b2b" ? "Счёт для организации" : "Заказ со склада",
              code: orderId,
              rows: passRows,
              items: stats.items.map(({ product, qty, lineTotal }) => ({
                title: product.fullTitle,
                qty: qty,
                lineTotal: lineTotal
              })),
              totalLabel: "Итого по заказу",
              totalAmount: stats.subtotal
            });
          }

          openDialogAnimated(dom.confirmDialog);

          state.cart = [];
          saveCartToStorage();
          dom.cartCheckoutForm.reset();
          setPhoneFieldError(dom.cartCustomerPhone, "");
          setCartCustomerType("b2c");
          renderCartUI(true);
          renderCatalog(false);
        });
      }
    }

    /* ------------------------------------------------------------------------
       11. Service & Seasonal Storage Calculator + Booking
       ------------------------------------------------------------------------ */

    function computeCalculatorTotals() {
      const baseRadius = (tariffs.baseByRadius && tariffs.baseByRadius[state.calc.radius]) || 0;
      const surcharge = (tariffs.vehicleSurcharge && tariffs.vehicleSurcharge[state.calc.vehicle]) || 0;
      const baseMount = baseRadius + surcharge;
      const mountCost = state.calc.boughtTires ? 0 : baseMount;
      const perWheel = Number(tariffs.storagePerWheel) || 500;
      const storageQty = clamp(parseInt(state.calc.storageQty, 10) || 4, 1, 8);
      const storageCost = state.calc.addStorage ? storageQty * perWheel : 0;
      return {
        baseMount: baseMount,
        mountCost: mountCost,
        storageQty: storageQty,
        storageCost: storageCost,
        totalCost: mountCost + storageCost
      };
    }

    function renderCalculator(immediate) {
      const totals = computeCalculatorTotals();

      if (dom.calcVehicleGroup) {
        dom.calcVehicleGroup.querySelectorAll("[data-vehicle]").forEach((btn) => {
          const active = btn.getAttribute("data-vehicle") === state.calc.vehicle;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
        syncTabRail(dom.calcVehicleGroup);
      }

      if (dom.calcRadiusGroup) {
        dom.calcRadiusGroup.querySelectorAll("[data-radius]").forEach((btn) => {
          const active = btn.getAttribute("data-radius") === state.calc.radius;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", active ? "true" : "false");
        });
        syncTabRail(dom.calcRadiusGroup);
      }

      if (dom.calcBoughtTires) dom.calcBoughtTires.checked = Boolean(state.calc.boughtTires);
      if (dom.calcAddStorage) dom.calcAddStorage.checked = Boolean(state.calc.addStorage);
      if (dom.storageQtyRow) dom.storageQtyRow.hidden = !state.calc.addStorage;
      if (dom.calcStorageQty && String(dom.calcStorageQty.value) !== String(totals.storageQty)) {
        dom.calcStorageQty.value = String(totals.storageQty);
      }

      if (dom.calcMountOldPrice) {
        dom.calcMountOldPrice.hidden = !state.calc.boughtTires;
        dom.calcMountOldPrice.textContent = formatPrice(totals.baseMount);
      }

      animateNumber(dom.calcMountPrice, totals.mountCost, "\u00A0\u20BD", Boolean(immediate));
      animateNumber(dom.calcStoragePrice, totals.storageCost, "\u00A0\u20BD", Boolean(immediate));
      animateNumber(dom.calcTotalPrice, totals.totalCost, "\u00A0\u20BD", Boolean(immediate));
    }

    function bindCalculatorAndBooking() {
      if (dom.calcVehicleGroup) {
        dom.calcVehicleGroup.addEventListener("click", (evt) => {
          const btn = evt.target.closest("[data-vehicle]");
          if (!btn) return;
          state.calc.vehicle = btn.getAttribute("data-vehicle") || "sedan";
          renderCalculator(false);
        });
      }

      if (dom.calcRadiusGroup) {
        dom.calcRadiusGroup.addEventListener("click", (evt) => {
          const btn = evt.target.closest("[data-radius]");
          if (!btn) return;
          state.calc.radius = btn.getAttribute("data-radius") || "R15-16";
          renderCalculator(false);
        });
      }

      if (dom.calcBoughtTires) {
        dom.calcBoughtTires.addEventListener("change", () => {
          state.calc.boughtTires = dom.calcBoughtTires.checked;
          state.calc.cartAutoFreeMount = false;
          renderCalculator(false);
        });
      }

      if (dom.calcAddStorage) {
        dom.calcAddStorage.addEventListener("change", () => {
          state.calc.addStorage = dom.calcAddStorage.checked;
          renderCalculator(false);
        });
      }

      if (dom.calcStorageQty) {
        dom.calcStorageQty.addEventListener("input", () => {
          const parsed = parseInt(dom.calcStorageQty.value, 10);
          if (Number.isFinite(parsed)) {
            state.calc.storageQty = clamp(parsed, 1, 8);
            renderCalculator(false);
          }
        });
        dom.calcStorageQty.addEventListener("change", () => {
          const parsed = parseInt(dom.calcStorageQty.value, 10);
          state.calc.storageQty = clamp(Number.isFinite(parsed) ? parsed : 4, 1, 8);
          dom.calcStorageQty.value = String(state.calc.storageQty);
          renderCalculator(false);
        });
      }

      document.addEventListener("click", (evt) => {
        const stepBtn = evt.target.closest("[data-qty-step]");
        if (!stepBtn) return;
        const delta = parseInt(stepBtn.getAttribute("data-qty-step"), 10);
        if (!Number.isFinite(delta)) return;
        state.calc.storageQty = clamp(state.calc.storageQty + delta, 1, 8);
        if (dom.calcStorageQty) dom.calcStorageQty.value = String(state.calc.storageQty);
        renderCalculator(false);
      });

      if (dom.bookingSlots) {
        dom.bookingSlots.addEventListener("click", (evt) => {
          const slotBtn = evt.target.closest(".slot-btn[data-slot]");
          if (!slotBtn || slotBtn.disabled || slotBtn.classList.contains("is-busy")) return;
          state.calc.selectedSlot = slotBtn.getAttribute("data-slot") || "";
          renderBookingSlots();
        });
      }

      if (dom.bookingForm) {
        dom.bookingForm.addEventListener("submit", (evt) => {
          evt.preventDefault();

          const nameVal = dom.bookingName ? dom.bookingName.value.trim() : "";
          const phoneVal = dom.bookingPhone ? dom.bookingPhone.value.trim() : "";
          const carVal = dom.bookingCar ? dom.bookingCar.value.trim() : "";

          if (!nameVal) {
            if (dom.bookingName) dom.bookingName.focus();
            if (dom.bookingForm.reportValidity) dom.bookingForm.reportValidity();
            return;
          }

          if (!validatePhoneField(dom.bookingPhone)) {
            if (dom.bookingPhone) dom.bookingPhone.focus();
            if (dom.bookingForm.reportValidity) dom.bookingForm.reportValidity();
            return;
          }

          if (!state.calc.selectedSlot) {
            const firstFree = dom.bookingSlots
              ? dom.bookingSlots.querySelector(".slot-btn:not([disabled])")
              : null;
            if (firstFree) firstFree.focus();
            return;
          }

          const totals = computeCalculatorTotals();
          const dayLabel = getSelectedOptionLabel(dom.bookingDay) || "Сегодня";
          const vehicleLabel = VEHICLE_LABELS[state.calc.vehicle] || state.calc.vehicle;
          const bookingId = "ШМ-" + String(Date.now()).slice(-5);

          const mountLine = state.calc.boughtTires
            ? formatPrice(0) + " (акция от 4 шин; базово " + formatPrice(totals.baseMount) + ")"
            : formatPrice(totals.mountCost);

          const storageLine = state.calc.addStorage
            ? formatPrice(totals.storageCost) +
              " (" +
              totals.storageQty +
              " шт. × " +
              formatPrice(tariffs.storagePerWheel || 500) +
              ")"
            : "Не выбрано";

          const passRows = [
            { label: "Дата и время", value: dayLabel + ", " + state.calc.selectedSlot },
            { label: "Клиент", value: nameVal + " (" + phoneVal + ")" }
          ];
          if (carVal) passRows.push({ label: "Автомобиль", value: carVal });
          const radiusDisplay = String(state.calc.radius || "").replace(/-/g, "\u2013");
          passRows.push(
            { label: "Тип и диаметр", value: vehicleLabel + ", " + radiusDisplay },
            { label: "Переобувка", value: mountLine },
            { label: "Сезонное хранение", value: storageLine }
          );

          if (dom.confirmDialogTitle) {
            dom.confirmDialogTitle.textContent = "Запись на шиномонтаж " + bookingId;
          }
          if (dom.confirmTicketBody) {
            dom.confirmTicketBody.innerHTML = renderConfirmationPassHtml({
              passType: "Талон записи на шиномонтаж",
              code: bookingId,
              rows: passRows,
              totalLabel: "Ориентировочный итог",
              totalAmount: totals.totalCost
            });
          }

          openDialogAnimated(dom.confirmDialog);
          dom.bookingForm.reset();
          setPhoneFieldError(dom.bookingPhone, "");
          if (dom.bookingDay) syncCustomSelect(dom.bookingDay);
        });
      }
    }

    /* ------------------------------------------------------------------------
       12. Readable OpenStreetMap Centered on 56.4741965, 84.9461497
       ------------------------------------------------------------------------ */

    function setupTomskMap() {
      if (!dom.customDarkMap || !dom.mapTilesLayer) return;

      const coords =
        Array.isArray(shop.coords) && shop.coords.length === 2
          ? shop.coords
          : [56.4741965, 84.9461497];
      const SHOP_LAT = Number(coords[0]) || parseFloat(dom.customDarkMap.getAttribute("data-lat")) || 56.4741965;
      const SHOP_LON = Number(coords[1]) || parseFloat(dom.customDarkMap.getAttribute("data-lng")) || 84.9461497;
      const MIN_ZOOM = 15;
      const MAX_ZOOM = 17;
      const DEFAULT_ZOOM = clamp(
        parseInt(dom.customDarkMap.getAttribute("data-zoom"), 10) || 16,
        MIN_ZOOM,
        MAX_ZOOM
      );
      const TILE_SIZE = 256;

      let zoom = DEFAULT_ZOOM;
      let panX = 0;
      let panY = 0;
      let loadedTiles = 0;
      let failedTiles = 0;

      const pinEl = dom.customDarkMap.querySelector(".map-pin");

      function latLonToTileFloat(lat, lon, z) {
        const n = Math.pow(2, z);
        const x = ((lon + 180) / 360) * n;
        const latRad = (lat * Math.PI) / 180;
        const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
        return { x: x, y: y };
      }

      function clampPan() {
        const maxPan = 220 * (zoom - MIN_ZOOM + 1);
        panX = clamp(panX, -maxPan, maxPan);
        panY = clamp(panY, -maxPan, maxPan);
      }

      function syncPinAndControls() {
        if (pinEl) {
          pinEl.style.left = "calc(50% + " + Math.round(panX) + "px)";
          pinEl.style.top = "calc(50% + " + Math.round(panY) + "px)";
        }
        if (dom.mapZoomIn) dom.mapZoomIn.disabled = zoom >= MAX_ZOOM;
        if (dom.mapZoomOut) dom.mapZoomOut.disabled = zoom <= MIN_ZOOM;
        dom.customDarkMap.setAttribute("data-zoom", String(zoom));
      }

      function renderTiles() {
        const rect = dom.customDarkMap.getBoundingClientRect();
        const viewW = Math.max(320, Math.round(rect.width) || 640);
        const viewH = Math.max(260, Math.round(rect.height) || 410);

        clampPan();

        const shopTile = latLonToTileFloat(SHOP_LAT, SHOP_LON, zoom);
        const centerTileX = shopTile.x - panX / TILE_SIZE;
        const centerTileY = shopTile.y - panY / TILE_SIZE;

        const halfCols = Math.ceil(viewW / TILE_SIZE / 2) + 1;
        const halfRows = Math.ceil(viewH / TILE_SIZE / 2) + 1;

        const baseX = Math.floor(centerTileX);
        const baseY = Math.floor(centerTileY);
        const maxTile = Math.pow(2, zoom) - 1;

        const frag = document.createDocumentFragment();
        loadedTiles = 0;
        failedTiles = 0;

        for (let dy = -halfRows; dy <= halfRows; dy++) {
          for (let dx = -halfCols; dx <= halfCols; dx++) {
            const tx = baseX + dx;
            const ty = baseY + dy;
            if (tx < 0 || ty < 0 || tx > maxTile || ty > maxTile) continue;

            const left = Math.round(viewW / 2 + (tx - centerTileX) * TILE_SIZE);
            const top = Math.round(viewH / 2 + (ty - centerTileY) * TILE_SIZE);

            const img = document.createElement("img");
            img.className = "map-tile";
            img.alt = "";
            img.width = TILE_SIZE;
            img.height = TILE_SIZE;
            img.draggable = false;
            img.decoding = "async";
            img.style.left = left + "px";
            img.style.top = top + "px";
            img.style.opacity = "0";

            img.addEventListener("load", () => {
              loadedTiles += 1;
              img.style.opacity = "1";
              dom.customDarkMap.classList.remove("is-offline");
              dom.customDarkMap.classList.add("has-tiles");
            });

            img.addEventListener("error", () => {
              failedTiles += 1;
              img.style.display = "none";
              if (loadedTiles === 0 && failedTiles >= 4) {
                dom.customDarkMap.classList.add("is-offline");
                dom.customDarkMap.classList.remove("has-tiles");
              }
            });

            img.src = "https://tile.openstreetmap.org/" + zoom + "/" + tx + "/" + ty + ".png";
            frag.appendChild(img);
          }
        }

        dom.mapTilesLayer.innerHTML = "";
        dom.mapTilesLayer.appendChild(frag);
        syncPinAndControls();
      }

      let dragging = false;
      let dragPointerId = null;
      let startX = 0;
      let startY = 0;
      let originPanX = 0;
      let originPanY = 0;

      dom.customDarkMap.addEventListener("pointerdown", (evt) => {
        if (evt.target.closest(".map-controls, button, a")) return;
        if (evt.pointerType === "mouse" && evt.button !== 0) return;
        dragging = true;
        dragPointerId = evt.pointerId;
        startX = evt.clientX;
        startY = evt.clientY;
        originPanX = panX;
        originPanY = panY;
        dom.customDarkMap.classList.add("is-dragging");
        try {
          if (typeof dom.customDarkMap.setPointerCapture === "function") {
            dom.customDarkMap.setPointerCapture(evt.pointerId);
          }
        } catch (_err) {
          /* Ignore synthetic pointer events */
        }
      });

      dom.customDarkMap.addEventListener("pointermove", (evt) => {
        if (!dragging) return;
        if (dragPointerId != null && evt.pointerId !== dragPointerId) return;
        panX = originPanX + (evt.clientX - startX);
        panY = originPanY + (evt.clientY - startY);
        clampPan();
        const appliedDx = panX - originPanX;
        const appliedDy = panY - originPanY;
        dom.mapTilesLayer.style.transform =
          "translate3d(" + Math.round(appliedDx) + "px, " + Math.round(appliedDy) + "px, 0)";
        syncPinAndControls();
      });

      function finishMapDrag(evt) {
        if (!dragging) return;
        if (dragPointerId != null && evt.pointerId !== dragPointerId) return;
        dragging = false;
        dom.customDarkMap.classList.remove("is-dragging");
        dom.mapTilesLayer.style.transform = "";
        try {
          if (
            dragPointerId != null &&
            typeof dom.customDarkMap.releasePointerCapture === "function" &&
            dom.customDarkMap.hasPointerCapture(dragPointerId)
          ) {
            dom.customDarkMap.releasePointerCapture(dragPointerId);
          }
        } catch (_err) {
          /* Ignore release failure */
        }
        dragPointerId = null;
        renderTiles();
      }

      dom.customDarkMap.addEventListener("pointerup", finishMapDrag);
      dom.customDarkMap.addEventListener("pointercancel", finishMapDrag);

      if (dom.mapZoomIn) {
        dom.mapZoomIn.addEventListener("click", () => {
          if (zoom >= MAX_ZOOM) return;
          zoom += 1;
          panX *= 2;
          panY *= 2;
          renderTiles();
        });
      }

      if (dom.mapZoomOut) {
        dom.mapZoomOut.addEventListener("click", () => {
          if (zoom <= MIN_ZOOM) return;
          zoom -= 1;
          panX *= 0.5;
          panY *= 0.5;
          renderTiles();
        });
      }

      if (dom.mapResetBtn) {
        dom.mapResetBtn.addEventListener("click", () => {
          zoom = DEFAULT_ZOOM;
          panX = 0;
          panY = 0;
          renderTiles();
        });
      }

      if (typeof ResizeObserver === "function") {
        let mapResizeTimer = 0;
        const ro = new ResizeObserver(() => {
          if (mapResizeTimer) window.clearTimeout(mapResizeTimer);
          mapResizeTimer = window.setTimeout(() => {
            mapResizeTimer = 0;
            renderTiles();
          }, 120);
        });
        ro.observe(dom.customDarkMap);
      }

      renderTiles();
    }

    /* ------------------------------------------------------------------------
       13. Delivery Tabs & Dialog Close Handlers
       ------------------------------------------------------------------------ */

    function bindDeliveryTabs() {
      if (!dom.deliveryTabs) return;
      dom.deliveryTabs.addEventListener("click", (evt) => {
        const btn = evt.target.closest("[data-audience]");
        if (!btn) return;
        const audience = btn.getAttribute("data-audience");
        const isB2b = audience === "b2b";

        dom.deliveryTabs.querySelectorAll("[data-audience]").forEach((tab) => {
          const active = tab.getAttribute("data-audience") === audience;
          tab.classList.toggle("is-active", active);
          tab.setAttribute("aria-selected", active ? "true" : "false");
        });
        syncTabRail(dom.deliveryTabs);

        if (dom.deliveryPanelB2c) dom.deliveryPanelB2c.hidden = isB2b;
        if (dom.deliveryPanelB2b) dom.deliveryPanelB2b.hidden = !isB2b;
      });
    }

    function bindDialogs() {
      [dom.auditDialog, dom.cartDialog, dom.confirmDialog, dom.quickviewDialog].forEach(
        setupDialogCloseBehaviors
      );

      if (dom.quickviewDialog) {
        dom.quickviewDialog.addEventListener("close", clearActiveTireTransitionNames);
      }

      document.addEventListener("click", (evt) => {
        const closeBtn = evt.target.closest("[data-close-dialog]");
        if (!closeBtn) return;
        const dialogId = closeBtn.getAttribute("data-close-dialog");
        const targetDialog = dialogId
          ? document.getElementById(dialogId)
          : closeBtn.closest("dialog");
        closeDialogAnimated(targetDialog);
      });
    }

    /* ------------------------------------------------------------------------
       Boot Sequence
       ------------------------------------------------------------------------ */

    renderBrandsStrip();
    renderAuditCards();
    renderReviews();
    renderBookingSlots();

    enhanceCustomSelects();
    setupHeroQuickSelector();
    refreshCategoryDependentFilters();
    renderCatalog(false);
    setCartCustomerType("b2c");
    renderCartUI(true);
    renderCalculator(true);
    syncCartPromoToCalculator(getCartStats(), true);

    setupHeaderAndNavSpy();
    renderTomskLiveStatus();
    setupCarPickerAndPriceMode();
    setupMobileFiltersToggle();
    setupFacadePins();
    bindPresetButtons();
    setupTomskMap();

    bindToastStack();
    setupPhoneInputs();
    bindAuditAndJumpControls();
    bindCatalogControls();
    bindCartControls();
    bindCalculatorAndBooking();
    bindDeliveryTabs();
    bindDialogs();

    setupScrollReveals();
    setupTabRailObservers();

    window.requestAnimationFrame(() => {
      syncAllTabRails();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
