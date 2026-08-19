# Map Picker — "Current Location" + "Pick from Map" Enhancement Plan

## Goal
Enhance the admin property **location picker** (`src/components/admin/PropertyLocationPicker.tsx`) with two explicit, user-friendly ways to set the pin:

1. **Select current location** — a "Use my location" button that reads the browser's Geolocation API (`navigator.geolocation.getCurrentPosition`), centers the map on the user, drops the pin there, and writes `latitude`/`longitude`.
2. **Pick location from map** — the existing click-to-drop behaviour, made explicit with a visible "Pick on map" affordance and clearer instructions (already functional; this phase polishes UX + adds a manual-clear).

Both write into the existing `latitude`/`longitude`/`mapZoom` fields via `dispatchFields` (unchanged data model).

## Current state (verified)
- `src/components/admin/PropertyLocationPicker.tsx` (147 lines): OSM/Leaflet map, click-to-drop pin + drag-to-adjust, writes coords on `map.on('click')` and marker `dragend`. Leaflet is lazy-imported client-side (SSR-safe). Default center/zoom come from Site Settings `maps`.
- `writeCoords(lat, lng)` helper already writes `latitude` + `longitude` via `dispatchFields({ type:'UPDATE', ... })`.
- Component is `'use client'` and the map only initializes inside `useEffect` (no `window` access at module scope) — so adding `navigator.geolocation` is safe as long as it stays inside a handler/effect.

## Design decisions
- **Geolocation button** lives in a small toolbar above the map (with the existing helper text). On click → `navigator.geolocation.getCurrentPosition(success, error, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 })`.
  - Success: `map.setView([lat,lng], max(zoom,15))`, drop/refresh pin via `placeMarker`, call `writeCoords`.
  - Error: show an inline message (`Permission denied`, `Unavailable`, `Timed out`) — no throw, no crash. Keep the map usable.
- **Geolocation is client-only** — wrapped in a `typeof navigator !== 'undefined' && navigator.geolocation` guard so SSR never touches it. On unsupported browsers, the button is disabled with a tooltip.
- **"Pick on map"** stays click-to-drop (always on). Add:
  - A clearer instruction line ("Click the map to drop a pin, or use your current location.").
  - A **"Clear pin"** button that removes the marker and blanks `latitude`/`longitude` (sets them to `null` via `UPDATE`) — useful when a property has no fixed coordinate.
- No new deps. No schema changes. No new settings fields (reuses `maps` defaults).

## Phase 0 — Optional: address search ("pick by place name")
Only if you want it: a text input that geocodes via OpenStreetMap **Nominatim** (`https://nominatim.openstreetmap.org/search?q=...&format=json`) and, on select, flies the map to the result and drops the pin. Honor Nominatim's usage policy (1 req/s, identifiable UA). **Deferred** unless you ask — the two core features above are the explicit ask.

## Phase 1 — "Use my location" button
In `PropertyLocationPicker.tsx`:
1. Add state: `const [geoError, setGeoError] = useState<string | null>(null)` and `const [locating, setLocating] = useState(false)`.
2. Add handler (inside the component, referenced from button `onClick`):
   ```ts
   const useMyLocation = () => {
     setGeoError(null)
     if (typeof navigator === 'undefined' || !navigator.geolocation) {
       setGeoError('Geolocation is not supported by this browser.')
       return
     }
     setLocating(true)
     navigator.geolocation.getCurrentPosition(
       (pos) => {
         setLocating(false)
         const { latitude, longitude } = pos.coords
         if (mapRef.current && leafletRef.current) {
           const z = Math.max(mapRef.current.getZoom(), 15)
           mapRef.current.setView([latitude, longitude], z)
           placeMarkerRef.current?.([latitude, longitude]) // same placeMarker fn
           writeCoords(latitude, longitude)
         }
       },
       (err) => {
         setLocating(false)
         setGeoError(
           err.code === 1 ? 'Location permission denied.'
           : err.code === 2 ? 'Location unavailable.'
           : err.code === 3 ? 'Location request timed out.'
           : 'Could not get your location.',
         )
       },
       { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
     )
   }
   ```
   Note: `placeMarker` is currently defined *inside* the init `useEffect`. To reuse it from the button, lift `placeMarker` into a `useRef`/module-scoped helper or define it via `useCallback` at component scope using `mapRef`/`markerRef`/`leafletRef`. Recommended: convert `placeMarker` to a `useCallback` that reads refs.
3. Render a toolbar above the map:
   ```tsx
   <div className="map-picker-toolbar">
     <button type="button" onClick={useMyLocation} disabled={locating}>
       {locating ? 'Locating…' : 'Use my location'}
     </button>
     <button type="button" onClick={clearPin}>Clear pin</button>
   </div>
   {geoError && <p className="field-error">{geoError}</p>}
   ```
4. `clearPin` → `markerRef.current?.remove(); markerRef.current = null; dispatchFields({type:'UPDATE', path:'latitude', value: null}); ... longitude null`.

## Phase 2 — UX polish for "pick from map"
- Update the helper text to: "Click the map to drop a pin, drag to adjust, or use your current location."
- Ensure click-to-drop still works (already does). No logic change required beyond lifting `placeMarker` for reuse.

## Phase 3 — Verification gate
Run (all green before claiming done):
1. `npx tsc --noEmit` — 0 errors.
2. `npx eslint src/components/admin/PropertyLocationPicker.tsx` — 0 errors (only pre-existing `any` warnings allowed).
3. `npm run build` — production build succeeds.
4. Manual smoke (dev server, localhost is a secure context so geolocation is allowed):
   - Click **Use my location** → browser prompts → pin drops at your position, lat/lng fill.
   - Click elsewhere on map → pin moves, coords update.
   - Drag pin → coords update.
   - Click **Clear pin** → marker removed, lat/lng blanked.
   - Deny permission → inline error shown, map stays usable (no crash).
   - Production caveat: Geolocation requires **HTTPS** (or localhost). On a plain-HTTP deploy the button must be disabled — already handled by the `navigator.geolocation` guard + disabled state.

## Files touched
- `src/components/admin/PropertyLocationPicker.tsx` (refactor `placeMarker` to reusable `useCallback`; add `useMyLocation`, `clearPin`, toolbar, error state)
- `src/app/(payload)/admin/importMap.js` — unchanged (same component path/export)
- No schema, no settings, no new deps.

## Assumptions (adjust if wrong)
- "Select current location" = browser Geolocation API (not IP-based lookup).
- Address/place-name search (Nominatim) is **out of scope** unless you ask.
- Geolocation on the admin picker uses OSM regardless of the Site Settings public provider (consistent with current behavior).
