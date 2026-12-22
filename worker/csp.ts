// The Content-Security-Policy of every screen: the Worker sends it with each
// page, `vite preview` with everything, so the end-to-end tests run under
// exactly this policy and fail on any violation (e2e/csp-guard.ts).
//
//   script-src 'self'          one module script per page, from /assets: no
//                              inline script, no eval, so injected script can't run
//   style-src 'unsafe-inline'  the UI components set some styles inline
//   connect-src 'self'         the API, on the same address
//   everything else            only from here; never inside another site's frame
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')
