# Apex Swing launch site

This is a standalone static site. To preview it, open PowerShell in the directory containing `index.html` and run:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000`.

## Waitlist

The launch section embeds the waitlist's Google Apps Script web app. The web app handles submissions; the static site does not store responses.

To replace the form, update the iframe in [index.html](./index.html) with the deployed web app's `/exec` URL. Check that the form is visible in a signed-out browser before publishing.

The iframe is taller on mobile so the whole page can scroll without a second scrollbar inside the form. If the Apps Script form changes, verify its full height on a narrow phone before publishing.

## Analytics

[analytics.js](./analytics.js) loads Google Analytics 4 (`G-9WPMYDTKTE`) directly with `gtag.js` and Consent Mode v2. All consent types start as denied; an Accept/Decline banner stores the visitor's choice in `localStorage` (`apex_analytics_consent`), and the footer's **Analytics settings** button reopens it.

Page views and scrolls come from GA4's enhanced measurement. The script also sends these custom events:

| Event | When | Parameters |
|---|---|---|
| `outbound_click` | A link to another domain (Garmin store, etc.) is clicked | `link_url`, `link_domain` |
| `waitlist_cta_click` | The hero button to the waitlist is clicked | `link_location` |
| `waitlist_view` | The waitlist section is scrolled into view (once) | – |
| `generate_lead` | The waitlist form reports a successful signup | `method` |

Mark `generate_lead` as a key event in GA4.

The waitlist form is a cross-origin iframe, so signup is reported by the Apps Script page itself. After a successful submission, its success page must run:

```js
window.top.postMessage({ type: "apex_waitlist_signup" }, "*");
```

The message carries no data, so `"*"` as the target origin is safe and works on any domain. Until this is added, `generate_lead` never fires.

## Publish

The site needs no build step or server-side code. Publish `index.html`, `site.css`, `analytics.js`, `app-preview.js`, and `assets/` together. In the website-only GitHub repository, set **Settings → Pages** to **Deploy from a branch**, then select **`main`** and **`/ (root)`**. Updates to `main` redeploy the site.

## Preview assets and branding

- The Garmin preview uses a simulator screenshot. The Wear OS preview composites the project's performance radar screenshot onto the supplied watch frame, with the previous dark teal backdrop. The interactive phone preview recreates the Android companion app's visual layout and navigation for a single cross-platform demo. It uses fictional match data and does not pair, sync, or store anything.
- The web demo covers Home, duration filters in Matches, match charts and radar comparisons, Insights, and simulated watch sync. Experimental Labs shows fixed, fictional examples of unvalidated wrist-motion estimates and stroke splits. Share Match Card is not included. Roboto is hosted locally with its [SIL Open Font License](./assets/roboto-OFL.txt).
- The [official Garmin Connect IQ logo](https://developer.garmin.com/brand-guidelines/connect-iq/) links to the [published Apex Swing listing](https://apps.garmin.com/apps/ba083730-59c0-40c0-9983-a08b1a5d0cf0). Do not add the Android robot unless its required Creative Commons credit is also shown.
- Wear OS, Android, and iOS are named in text. Use standalone platform logos only after confirming the relevant permission under the [Garmin](https://developer.garmin.com/brand-guidelines/), [Google](https://about.google/brand-resource-center/guidance/), and [Apple](https://www.apple.com/legal/intellectual-property/guidelinesfor3rdparties.html) guidelines.
