# BandLink – Frontend

Web de BandLink (red social para músicos): Next.js 16, React 19, Tailwind 4, TanStack Query y Zustand.

## Desarrollo

Requiere Node 22, pnpm 10 y el backend corriendo.

```bash
pnpm install
pnpm dev      # http://localhost:3000
```

Variables (`.env`):

| Variable | Para qué |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL del backend, ej. `http://localhost:3001` |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Token público de Mapbox |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Mail de soporte que se muestra en Ayuda (opcional) |

## Rutas

Todo lo que está en `src/app/(app)` pide sesión, salvo `/eventos` y `/eventos/[eventId]`: sin sesión muestran
la versión pública (`components/events/PublicEvents.tsx`).

## Deploy

Se despliega junto con el backend: ver `infra/prod/DEPLOY.md` en ese repo.
