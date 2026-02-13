## Packages
(none needed)

## Notes
Uses existing shadcn/ui components already present in client/src/components/ui
SSE streaming uses EventSource to GET /api/ai/generate and /api/ai/refine with query params (no POST body)
Auth via Replit: redirect to /api/login on 401; logout via /api/logout
No Monaco dependency: editor is a polished textarea “Monaco-like” with syntax vibe + glow
Tailwind already configured; fonts imported via client/src/index.css
