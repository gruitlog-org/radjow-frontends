# gruitlog-frontends

gruitlog's screens. No address of its own:
[gruitlog-bff](https://github.com/gruitlog-org/gruitlog-bff) serves them. What
gruitlog is: [gruitlog](https://github.com/gruitlog-org/gruitlog).

| Screen | Address | |
|---|---|---|
| `brew` | `/` | the phone in the brewhouse: delivery, brew day, fermentation, packaging, release |
| `admin` | `/console` | the office: what waits, stock, brews, lots, tracing, reports, recipes, lists, users, settings |
| `login-prompt` | any, signed out | the way in |

Each is a page and a bundle of its own (`vite.config.ts` says how to add
one), under one strict Content-Security-Policy (`worker/csp.ts`).

What both screens use to record is in `src/register/`: the forms, the client,
and how a typed number is read (`numbers.ts`: "1.250" is refused, since it can
mean two things).

Texts are plain typed objects in Dutch, French and English, next to the
screen that uses them (`messages.ts`). Dutch comes first; a missing
translation does not compile.

## Run it

Everything at once: `node dev.mjs` in the `gruitlog` repo. While that runs and
you are signed in, `npm run dev` here gives hot reload:
http://localhost:5173/admin.html.

| | |
|---|---|
| `npm test` | unit tests |
| `npm run test:e2e` | every screen in a browser, with a fake backend (`npx playwright install chromium webkit` once) |
| `npm run test:full` | a brewer's whole round through the real thing: start `node dev.mjs` first, with an empty database |
| `npm run build` | typecheck and build |
| `npm run icons` | the app icons, after changing `scripts/app-icons.mjs` |

## Where it comes from

Started from [arcanum-frontends](https://github.com/arcanum-pos/arcanum-frontends)
at `2108d54`. A security fix there after that commit may be needed here too.

AGPL-3.0-or-later.
