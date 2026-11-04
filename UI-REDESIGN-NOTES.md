# CAPSU Connect UI redesign

## Changes
- Added `public/css/responsive-glass-ui.css` as a shared responsive glassmorphism layer for the authenticated app and admin pages.
- Reworked `public/dashboard.html` into a campus-community dashboard with desktop glass panels and a compact mobile feed layout.
- Updated `public/js/dashboard.js` to populate the announcement feed safely, display the signed-in user's name, and provide a working logout handler.
- Added the shared responsive stylesheet to the app's existing HTML pages without changing their existing page-specific scripts or routes.

## Responsive behavior
- Desktop retains the left navigation rail and uses translucent, blurred surfaces.
- Mobile converts the main app navigation into a fixed bottom bar with safe-area spacing.
- Messaging panels, forms, tables, cards, and media receive narrow-screen overflow safeguards.

## Validation
- All public JavaScript files passed `node --check`.
- All public HTML files were parsed for unclosed-tag issues.
- Runtime integration should still be verified against the configured API and a signed-in test account before deployment.
