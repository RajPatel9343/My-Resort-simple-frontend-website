# GitHub Pages Deployment — My Resort (Phases 1–19)

## Before uploading
1. Extract `My-Resort-Phase-19-Final.zip`.
2. Open the `My-Resort` folder.
3. Upload the files *inside* this folder to the root of your GitHub Pages publishing branch/folder. Do not upload the ZIP itself or create an extra nested folder.

## Git commands
Run these from your local repository after copying the new files into it:

```bash
git status
git add .
git commit -m "Complete My Resort Phase 19 release"
git push origin main
```

Replace `main` if your publishing branch has a different name. These commands are instructions only; this package process has not committed, pushed or deployed the site.

## GitHub Pages settings
1. Open your GitHub repository and select Settings → Pages.
2. Under Build and deployment, choose Deploy from a branch if that is your setup.
3. Select the publishing branch and `/ (root)` folder (or your intended publishing folder).
4. Save and wait for deployment to finish.

## Live-site smoke test
- Homepage, navigation and responsive menu load.
- Room detail pages show Small ₹3,500, Big ₹5,000 and Large ₹7,500 per night.
- Booking estimate and local demo request flow behave as expected.
- Booking history, admin demo, receipt and print action work in the same browser.
- FAQ search, gallery lightbox, review demo and contact email handoff work.
- Keyboard skip link and focus indicators are visible.
- Social preview metadata is present in page source; preview appearance depends on the platform cache.
- An unknown URL displays the custom 404 page.

## Important limitations
This remains a static front-end demonstration. Browser-local data does not sync between users/devices. No online payments, secure database, real booking confirmation or server-side email are included.
