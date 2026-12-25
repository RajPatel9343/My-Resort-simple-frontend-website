# My Resort — Final Website Release (Phases 1–22)

Static resort website built with HTML, CSS and vanilla JavaScript for GitHub Pages.

## Pages
Home, room listing and room details, booking request, booking confirmation, booking history, printable receipt, admin demo, facilities, about, contact, gallery, reviews, FAQ & Help, and custom 404 page.

## Technology
- HTML5
- CSS3
- Vanilla JavaScript
- Browser localStorage/sessionStorage for demonstration data

## Room prices (preserved)
- Small Room: ₹3,500 per night
- Big Room: ₹5,000 per night
- Large Room: ₹7,500 per night

## Contact
myresort@gmail.com · +91 12345 67890 · Indore, Madhya Pradesh, India · Availability information: 24/7.

## Important demo limitations
Booking requests, booking history, admin statuses and review entries are stored only in the visitor's browser. They are not synchronized, are not a secure online database and may be cleared by browser settings. No real availability check, confirmed reservation, online payment processing, public review publishing or server-side email is implemented. Contact form opens an email application.

## Deployment
See `DEPLOYMENT-GUIDE.md` for GitHub Pages instructions and a live-site checklist. Upload the contents of this folder to the publishing root, not the ZIP file or an extra nested directory.

## Latest release additions (Phases 17–19)
- Added Open Graph and Twitter summary metadata to HTML pages for improved link previews.
- Added a search-engine crawler policy file (`robots.txt`).
- Corrected malformed image attribute separators while preserving existing image sources and descriptions.
- Rechecked page metadata, local navigation/assets, room prices, contact information, JavaScript syntax, CSS structure and ZIP integrity.

## Release validation
Static checks passed for JavaScript syntax, CSS brace balance, duplicate IDs, local references and page metadata, including social-preview metadata. Graphical browser/mobile testing and actual GitHub Pages deployment remain to be performed.

## Latest release additions (Phases 20–22)
- Guarded browser storage access and clearer booking-save failure handling.
- Added sensible maximum lengths to booking and contact form fields.
- Improved gallery lightbox keyboard focus handling and mobile-menu close behavior.
- Added browser theme-color and referrer-policy metadata.
- Added `release-audit.py` for repeatable local static checks.

## Run the static release audit
From this folder, run `python release-audit.py`. Python 3 is required. This audit does not run a browser or verify a live deployment. See `PHASE-20-22-RELEASE-NOTES.md` for scope and limitations.
