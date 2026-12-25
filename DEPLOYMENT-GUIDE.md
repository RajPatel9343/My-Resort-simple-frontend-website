# GitHub Pages Deployment — My Resort

## Before uploading
- Extract `My-Resort-Phase-16-Final.zip`.
- Open the `My-Resort` folder.
- Upload the files *inside* this folder to the root of the GitHub Pages publishing branch/folder. Do not upload the ZIP itself and do not create an extra `My-Resort/My-Resort` nesting level.

## Git commands
Run these commands from your local repository folder after copying the new files into it:

```bash
git status
git add .
git commit -m "Complete My Resort phases 15 and 16 release"
git push origin main
```

If your publishing branch is not `main`, replace `main` with the correct branch name.

## GitHub Pages settings
1. Open your GitHub repository.
2. Select Settings → Pages.
3. Under Build and deployment, choose Deploy from a branch if that is your current setup.
4. Select the publishing branch and `/ (root)` folder (or the folder you intentionally publish from).
5. Save and wait for GitHub Pages to finish deploying.

## Live-site smoke test
- Homepage loads and logo/images appear.
- Navigation works on desktop and mobile.
- Room detail pages show ₹3,500 / ₹5,000 / ₹7,500 per night.
- Booking form calculates an estimate and saves only a local demo request.
- Booking history, admin status changes and printable receipt work in the same browser.
- FAQ search filters questions.
- Gallery images open and close in the lightbox.
- Review form saves a local demo review.
- Contact form opens the visitor's email application.
- An unknown URL displays the custom 404 page.

## Important
The project is a static front-end demonstration. Browser-local data does not sync between devices. No online payments, secure database, real booking confirmation or server-side email are included.
