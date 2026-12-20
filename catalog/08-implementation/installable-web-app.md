# Installable web app

- **WebUtils Web Manifest Generator**: a form that writes a `manifest.json` and the matching head tags; it lists icons but does not make them. Fits when: drafting a first manifest by hand. https://webutils.io/tool/web-manifest
- **Web App Manifest Generator (tomitm/appmanifest)**: an open-source editor that covers the newer manifest members and loads an existing manifest. Fits when: editing a manifest that already exists. https://github.com/tomitm/appmanifest
- **vite-plugin-pwa**: generates the manifest and a service worker from the Vite config, with an update prompt. Fits when: the app builds with Vite. https://github.com/vite-pwa/vite-plugin-pwa
- **Serwist**: a maintained Workbox fork with adapters for Next.js, Vite, Nuxt and webpack. Fits when: a Next.js app needs offline support or a service worker. https://github.com/serwist/serwist
- **Workbox**: Google's service worker libraries and build tools: precaching, runtime caching, background sync. Fits when: any other bundler or a static site. https://github.com/GoogleChrome/workbox
- **pwa-asset-generator**: a CLI that makes every icon and launch screen size, maskable icons included, and updates the manifest and HTML. Fits when: icons should be generated in the build or CI. https://github.com/elegantapp/pwa-asset-generator
- **RealFaviconGenerator**: a hosted generator and checker for icons on every platform, with previews. Fits when: one icon set, no tooling to install. https://realfavicongenerator.net
- **Maskable.app**: previews and adjusts a maskable icon under each platform's mask and safe zone. Fits when: checking a maskable icon is not cropped. https://maskable.app
- **Chrome DevTools Application panel**: the browser's own installability errors, manifest view, and offline and cache emulation. Fits when: finding why Chrome or Edge will not offer the install. https://developer.chrome.com/docs/devtools/progressive-web-apps/
- **PWABuilder**: a report on a public URL's manifest and service worker, and packages for Google Play, the Microsoft Store and iOS. Fits when: the web app should also be listed in stores. https://github.com/pwa-builder/PWABuilder
- **Bubblewrap**: a CLI that builds the Android Trusted Web Activity project for Google Play. Fits when: the Play package should be built in your own CI. https://github.com/GoogleChromeLabs/bubblewrap
