# Authentication flows

- **Supabase Auth**: email, magic link, OAuth and phone login tied to Postgres row-level security. Fits when: the data already lives in Supabase. https://supabase.com/docs/guides/auth
- **Clerk** (web, mobile): hosted sign-in, user management and organisations, with ready UI components. Fits when: you want login and accounts done in an afternoon. https://clerk.com
- **Better Auth** (web, service): an open-source TypeScript auth library that runs in your own app and database. Fits when: you want to own the user table and avoid a hosted service. https://better-auth.com
- **Firebase Authentication** (mobile, web): Google's hosted auth with SDKs for every platform. Fits when: the app is already on Firebase. https://firebase.google.com/docs/auth
- **OWASP Session Management Cheat Sheet**: how session ids are made, renewed and ended. Fits when: you run sessions yourself, or check a library that does. https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
