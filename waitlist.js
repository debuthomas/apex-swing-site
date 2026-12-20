"use strict";

// Paste the public Google Forms responder URL here when signups open.
const responderUrl = "";

if (responderUrl) {
  if (!/^https:\/\/docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?[\w-]+\/viewform(?:[?#].*)?$/.test(responderUrl)) {
    console.error("Apex Swing waitlist: expected a public Google Forms viewform URL.");
    document.querySelector("#signup-status-title").textContent = "Signups are unavailable";
  } else {
    const url = new URL(responderUrl);
    url.searchParams.delete("embedded");
    document.querySelector("#signup-link").href = url.href;
    url.searchParams.set("embedded", "true");
    document.querySelector("#signup-embed").src = url.href;
    document.querySelector("#signup-status").hidden = true;
    document.querySelector("#signup-form").hidden = false;
  }
}
