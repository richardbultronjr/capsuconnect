# CAPSU Connect — v0 Frosted Glass Design Update

This update refines the existing CAPSU Connect visual layer to follow the supplied v0 Frosted Glass CRM Dashboard reference.

## Scope

- Presentation-only change in `public/css/crm-frosted.css`.
- Retains the existing HTML structure, element IDs, classes, forms, event handlers, JavaScript, API routes, server code, database access, authentication, permissions, messaging, announcements, meetings, notifications, and other services.
- Desktop uses a warm smoked-glass palette, translucent panels, amber highlights, soft blur, and layered shadows.
- Mobile uses compact top bars, full-width glass cards, readable feed spacing, touch-friendly controls, and overflow-safe layouts.
- Existing mobile navigation behavior is retained; no features or controls are removed.

## Apply

1. Back up the currently deployed project.
2. Extract this archive and merge the `capsuconnect` folder into the existing deployment, or deploy it as the full project.
3. Keep the current environment variables and hosting configuration.
4. Run `npm install` if dependencies are not already installed, then start/deploy as usual.
5. Hard-refresh the browser or clear cached CSS after deployment.

## Validation

- All JavaScript source files passed `node --check`.
- The shared CSS has balanced braces.
- The existing shared frosted stylesheet is linked by 20 of the 21 HTML files; `public/settings.html` was empty in the supplied source and remains untouched.
- This is not a live end-to-end test. API integrations and authenticated browser flows should still be smoke-tested in the deployment environment.
