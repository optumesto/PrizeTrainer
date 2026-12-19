# RdyDeck for iOS

The iOS app is a Capacitor shell around the RdyDeck web app in this repo. The web files stay in the
repo root; each build copies them into `app/www` and packs them inside the app, so everything works
offline and nothing loads from a web view pointed at rdydeck.com.

## What is in here

- `package.json`: Capacitor 9 and the plugins I use (App, Filesystem, Haptics, Share, Splash Screen, Status Bar).
- `capacitor.config.json`: app id `com.rdydeck.app` (the same id as the Play app), name RdyDeck, dark launch color.
- `copy-web.mjs`: copies the site into `www/` and adds `js/capacitor.js` and `js/native.js` to every page.
- `native.js`: the iOS side of the app (only the iOS build loads it):
  - the Play app's rules: no ads, no Install button, no store buy links, no links to other app stores
  - pages that open in a new tab on the website open in the app; swipe from the left edge to go back
  - saved decks and settings backed up to the app's Library folder (kept by iOS, backed up by iCloud)
  - weekly data (meta, matchups, top lists) fetched fresh from rdydeck.com, last copy kept for offline
  - the iOS share sheet for every Share button, grade pictures included
  - light haptic taps in Prize Check, Quickest Win and the drills
  - `rdydeck://open/index.html#deck=...` deck links and `rdydeck://screen/<name>` open in the app
- `ios/`: the Xcode project. iPhone only, portrait, iOS 16 and up.
- `assets/`: the app icon and launch picture, drawn from the site's `icon.svg` by `make-icons.py`.
- `ci/`: the cloud Simulator screenshot run (`shots.js`, `screens.sh`). The app that ships never has it.

## Builds

`.github/workflows/ios-build.yml` builds the app for the iOS Simulator on a free GitHub macOS runner,
runs it on the largest iPhone Simulator, and saves a screenshot of each screen (Actions > the run >
Artifacts > ios-simulator-screens). No Mac, iPhone or Apple account is needed for this.

On a Mac (not needed): `npm ci`, then `node copy-web.mjs && npx cap sync ios`, then open
`ios/App/App.xcodeproj` in Xcode 26.

## After enrolling with Apple (January)

These need the Apple Developer account, so they wait until Optume Ventures LLC is enrolled:

1. In App Store Connect, create the app record: name RdyDeck, bundle id `com.rdydeck.app`, primary language English (U.S.).
2. Create an App Store Connect API key (Users and Access > Integrations), role App Manager.
3. Create the iOS Distribution certificate and an App Store provisioning profile for `com.rdydeck.app`.
4. Add these as GitHub repository secrets (Settings > Secrets and variables > Actions). Never commit them:
   - `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` (the API key)
   - `IOS_DIST_CERT_P12`, `IOS_DIST_CERT_PASSWORD` (the certificate, base64)
   - `IOS_PROFILE` (the provisioning profile, base64)
   - `APPLE_TEAM_ID`
5. Then I add a signed build and TestFlight upload job to `ios-build.yml`, and set `DEVELOPMENT_TEAM` in the project.
6. A tester with an iPhone installs it from TestFlight. Submitting for review stays a manual step in App Store Connect.
