# MedPlus Frontend — Specialist Directory & OPD Portal

React 19 + Vite frontend for **MedPlus Specialist Healthcare & OPD**.

- **Repository:** https://github.com/anas-byte-dev/MedPlus-Frontend
- **Backend Repository:** https://github.com/anas-byte-dev/MedPlus-Backend

## Architecture Highlights

- **Code Splitting & Lazy Loading:** Role portals (`PatientPanel`, `DoctorPanel`, `HospitalPanel`, `AdminPanel`, `AiHealthAssistant`, `Login`) and client-side `jsPDF` pass generation (`utils/downloadPdf.js`) are dynamically imported on demand.
- **Single-Call Cached Directory:** `api.js` fetches `/api/doctors/bootstrap` once and caches the directory + filter metadata in memory for 60s; search (`useDebounce`) and filtering run instantaneously without redundant network calls.
- **Theme System:** Supports Light, Dark, and Eye-Comfort Sepia modes via CSS custom properties in `src/index.css`.
- **URL Hash Navigation:** Syncs view state with `window.location.hash` (`#/doctors`, `#/patient`, `#/doctor`, `#/hospital`, `#/admin`, `#/assistant`, `#/login`) and guards protected role views.

## Local Development

```powershell
cd frontend
npm install
npm run dev
```

Create `.env` in `frontend/` using `.env.example`:
- `VITE_API_BASE_URL=http://localhost:8080`
- `VITE_SUPABASE_URL=...` (optional; falls back to Spring Boot `/api/auth/login` when unset)
- `VITE_SUPABASE_ANON_KEY=...`

## Scripts

- `npm run dev` — Start Vite dev server (`http://localhost:5173`)
- `npm run lint` — Run `oxlint`
- `npm run build` — Build production bundle to `dist/`
