# Error handling

How common hosts serve your own error pages, including the static one for when
the app behind them is down. Check which plans include a feature.

- **Cloudflare** (web): Custom Errors stores your error page on Cloudflare's network and serves it for errors from your origin; a `404.html` serves not-found pages on Pages and Workers static assets. Fits when: the site is behind Cloudflare, and you want a page that shows when the origin fails. https://developers.cloudflare.com/rules/custom-errors/
- **AWS CloudFront** (web): custom error responses for 4xx and 5xx, with the error pages served from a separate origin such as a storage bucket. Fits when: CloudFront is in front of your app. https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/GeneratingCustomErrorResponses.html
- **Nginx** (web, service): `error_page` with `proxy_intercept_errors on` serves a static 502, 503 or 504 page when the app it proxies fails. Fits when: you run your own server in front of the app. https://nginx.org/en/docs/http/ngx_http_core_module.html#error_page
- **Caddy** (web, service): `handle_errors` with `file_server` serves a static page per status code. Fits when: Caddy is your reverse proxy; test it with the app stopped, since errors the app itself returns do not trigger it. https://caddyserver.com/docs/caddyfile/directives/handle_errors
- **Vercel** (web): the framework's not-found page, or `404.html` for static output; a static `500.html` in the build output for the platform's own 5xx errors on some plans. Fits when: the app is deployed on Vercel. https://vercel.com/docs/custom-error-pages
- **Netlify** (web): your own 404 page; its docs describe none for errors from functions, so put a proxy or CDN in front if you need one. Fits when: the site is deployed on Netlify. https://docs.netlify.com/resources/troubleshooting/request-chain
- **Heroku** (web, service): `ERROR_PAGE_URL` and `MAINTENANCE_PAGE_URL` point at pages you host elsewhere, shown when the app is down or in maintenance. Fits when: the app runs on Heroku. https://devcenter.heroku.com/articles/error-pages
- **Render** (web, service): a maintenance page you host elsewhere, served while maintenance mode is on; a crashed or deploying service shows Render's own page. Fits when: the app runs on Render and you plan downtime. https://render.com/docs/maintenance-mode
- **GitHub Pages** (web): a `404.html` or `404.md` at the publishing root; nothing for other errors, since there is no server of yours to fail. Fits when: the site is static on GitHub Pages. https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site
- **Firebase Hosting** (web): a `404.html` in the public folder. Fits when: the site is on Firebase Hosting. https://firebase.google.com/docs/hosting/full-config#404

## Retries

- **Timeouts, retries and backoff with jitter**: how Amazon keeps retries from making an overload worse. Fits when: adding retries to any call. https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/
