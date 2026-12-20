# Apex Swing launch site

This is a standalone static site. To preview it, open PowerShell in the directory containing `index.html` and run:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000`.

## Open the waitlist

1. Create a short Google Form and add a required email question for launch updates. Tell respondents what you will use their email for.
2. Publish the form and grant responder access to anyone with the link. Turn off sign-in requirements if you want responses from people without a Google account.
3. Copy the public `https://docs.google.com/forms/.../viewform` URL into `responderUrl` at the top of [waitlist.js](./waitlist.js). If you have a `forms.gle` link, open it and copy the final `viewform` URL from your browser. Do not use the edit link.
4. From a signed-out browser, verify the embedded form and its new-tab link both work. Submit a test response and confirm it appears in Google Forms.

With the URL blank, the page shows “Signups open soon” and does not contact Google. Once configured, responses are stored in Google Forms, not on the website.

## Publish

The site needs no build step or server-side code. Publish `index.html`, `site.css`, `app-preview.js`, `waitlist.js`, and `assets/` together. In the website-only GitHub repository, set **Settings → Pages** to **Deploy from a branch**, then select **`main`** and **`/ (root)`**. Updates to `main` redeploy the site.

## Preview assets and branding

- The Garmin preview uses a simulator screenshot; the Wear OS preview uses a project Play Store screenshot. The interactive phone preview recreates the Android companion app's visual layout and navigation for a single cross-platform demo. It uses fictional match data and does not pair, sync, or store anything.
- The web demo covers Home, duration filters in Matches, match charts and radar comparisons, Insights, and simulated watch sync. Experimental Labs shows fixed, fictional examples of unvalidated wrist-motion estimates and stroke splits. Share Match Card is not included. Roboto is hosted locally with its [SIL Open Font License](./assets/roboto-OFL.txt).
- The [official Garmin Connect IQ logo](https://developer.garmin.com/brand-guidelines/connect-iq/) links to the [published Apex Swing listing](https://apps.garmin.com/apps/ba083730-59c0-40c0-9983-a08b1a5d0cf0). Android and iPhone are named in text. Do not add the Android robot unless its required Creative Commons credit is also shown.
- Wear OS and iPhone are described in text. Use standalone platform logos only after confirming the relevant permission under the [Garmin](https://developer.garmin.com/brand-guidelines/), [Google](https://about.google/brand-resource-center/guidance/), and [Apple](https://www.apple.com/legal/intellectual-property/guidelinesfor3rdparties.html) guidelines.
