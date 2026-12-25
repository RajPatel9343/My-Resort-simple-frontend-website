# My Resort — Phase 15 & Phase 16 Release Notes

## Phase 15 — Performance, accessibility and SEO
- Added keyboard-accessible skip links to main content.
- Added visible keyboard focus styling.
- Added native lazy loading and asynchronous image decoding to page images (first image remains eager).
- Added a local WebP logo favicon.
- Added a GitHub Pages-compatible `404.html` page.
- Preserved reduced-motion support and responsive styling.
- Existing page titles, viewport metadata and descriptions retained.

## Phase 16 — Final audit and deployment readiness
- Audited all HTML pages for duplicate IDs, missing local references and broken fragment links.
- Verified each page has viewport metadata, a title and shared stylesheet.
- Verified JavaScript syntax using Node.js `--check`.
- Verified CSS brace balance.
- Confirmed all local links and image/script/style references resolve.
- Confirmed room prices and contact details are unchanged.

## Test limitations
This release was checked statically. It was not tested in a full graphical browser, on physical mobile devices, or through real-world screen-reader testing. External Google Fonts and Unsplash images require internet access. GitHub Pages deployment itself has not been performed by this release process.

## Publish to GitHub Pages
1. Download and extract `My-Resort-Phase-16-Final.zip`.
2. Open the extracted `My-Resort` folder.
3. Upload the *contents* of this folder (including `index.html`, `style.css`, `script.js`, image and `404.html`) to the published repository root, not an extra nested folder.
4. Commit and push using the commands in `DEPLOYMENT-GUIDE.md`.
5. In GitHub, open Settings → Pages and select the correct branch and root folder if Pages is not already configured.
6. Wait for deployment, then test the live homepage, FAQ, booking flow, history, receipt, admin page, gallery, contact page and a deliberately invalid URL.

## Front-end demo limitations
Booking requests, admin statuses and reviews use browser-local storage. They do not synchronize across users/devices and are not a secure online database. There is no live room inventory, payment processing, server-side email sending or confirmed reservation service.
