(function () {
  "use strict";

  var GA_ID = "G-9WPMYDTKTE";
  var STORAGE_KEY = "apex_analytics_consent";
  var WAITLIST_MESSAGE = "apex_waitlist_signup";

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }

  function readChoice() {
    try {
      var value = window.localStorage.getItem(STORAGE_KEY);
      return value === "granted" || value === "denied" ? value : null;
    } catch (error) {
      return null;
    }
  }

  function storeChoice(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch (error) {
      /* Storage can be blocked; the choice then lasts for this visit only. */
    }
  }

  function consentState(value) {
    return {
      analytics_storage: value,
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    };
  }

  function track(name, params) {
    gtag("event", name, params || {});
  }

  var saved = readChoice();
  gtag("consent", "default", Object.assign(consentState(saved || "denied"), { wait_for_update: 500 }));
  gtag("js", new Date());
  gtag("config", GA_ID);

  var script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
  document.head.appendChild(script);

  function setConsent(value) {
    var wasGranted = readChoice() === "granted";
    storeChoice(value);
    gtag("consent", "update", consentState(value));
    // The first page_view fired while consent was denied, so record one once analytics is accepted.
    if (value === "granted" && !wasGranted) track("page_view");
  }

  function showBanner() {
    var existing = document.getElementById("consent-banner");
    if (existing) {
      existing.hidden = false;
      return;
    }

    var banner = document.createElement("div");
    banner.id = "consent-banner";
    banner.className = "consent-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-labelledby", "consent-title");
    banner.innerHTML =
      '<p id="consent-title" class="consent-text"><strong>Anonymous site stats?</strong> ' +
      "We use Google Analytics to count visits and waitlist signups. " +
      "It stays off unless you accept.</p>" +
      '<div class="consent-actions">' +
      '<button type="button" class="consent-button" data-consent="denied">Decline</button>' +
      '<button type="button" class="consent-button consent-accept" data-consent="granted">Accept</button>' +
      "</div>";
    banner.addEventListener("click", function (event) {
      var button = event.target.closest("[data-consent]");
      if (!button) return;
      setConsent(button.getAttribute("data-consent"));
      banner.hidden = true;
    });
    document.body.appendChild(banner);
  }

  function onReady() {
    if (!saved) showBanner();

    var settings = document.querySelector("[data-consent-settings]");
    if (settings) settings.addEventListener("click", showBanner);

    document.addEventListener("click", function (event) {
      var link = event.target.closest("a[href]");
      if (!link) return;
      var url;
      try {
        url = new URL(link.href, window.location.href);
      } catch (error) {
        return;
      }
      if (url.hostname && url.hostname !== window.location.hostname) {
        track("outbound_click", { link_url: url.href, link_domain: url.hostname });
      } else if (link.classList.contains("primary-link")) {
        track("waitlist_cta_click", { link_location: "hero" });
      }
    });

    var section = document.getElementById("launch-updates");
    if (section && "IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) {
          track("waitlist_view");
          observer.disconnect();
        }
      }, { threshold: 0.3 });
      observer.observe(section);
    }

    // The waitlist form lives in a cross-origin Apps Script iframe, which posts a message on success.
    window.addEventListener("message", function (event) {
      var host;
      try {
        host = new URL(event.origin).hostname;
      } catch (error) {
        return;
      }
      var fromAppsScript = host === "script.google.com" || /\.googleusercontent\.com$/.test(host);
      if (!fromAppsScript || !event.data || event.data.type !== WAITLIST_MESSAGE) return;
      track("generate_lead", { method: "waitlist" });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
})();
