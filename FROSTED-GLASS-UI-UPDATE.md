# CAPSU Connect — Frosted Glass UI Update

This update applies a shared, responsive frosted-glass visual layer based on the v0.app template's Apple-inspired, minimal, premium glass direction.

## What changed

- Added `public/css/crm-frosted.css` as the shared visual skin.
- Linked the stylesheet after the existing stylesheets on the app's HTML pages so the new appearance takes precedence without replacing page-specific layouts.
- Updated shared surfaces with translucent glass gradients, backdrop blur, soft borders, inset highlights, and layered shadows.
- Added warm amber/orange accents consistent with CAPSU Connect's existing visual identity.
- Added matching light-mode surfaces for pages that already expose the theme toggle.
- Refined sidebar, topbar, navigation, cards, forms, tables, messaging panels, dialogs, and authentication screens.
- Kept meeting video tiles dark so the video image remains visible and controls retain their existing structure.

## Compatibility notes

This is a presentation-layer update. It does not intentionally alter API endpoints, HTML element IDs, JavaScript event handlers, authentication, database operations, LiveKit room behavior, notification delivery, or route permissions. Existing page-specific CSS files remain in place.

## Apply / run

1. Extract the ZIP.
2. Keep the current environment variables and deployment configuration.
3. Install backend dependencies with `npm install` if setting up from a clean machine.
4. Deploy the updated project as usual.
5. Hard-refresh the browser (Ctrl+F5) or clear the site's cached CSS after deployment.

The `public/settings.html` file in the provided source was empty, so it was left unchanged.
