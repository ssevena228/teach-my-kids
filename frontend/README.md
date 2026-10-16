# React + Vite

## Local API connection

Use `VITE_API_URL=/api` in `frontend/.env`. Vite forwards API requests to
`VITE_DEV_API_TARGET` (default `http://localhost:5000`). When the backend uses
port 5055, set `VITE_DEV_API_TARGET=http://localhost:5055` and start the backend
with `npm run dev` from `backend`.

Keep browser requests relative so login works through forwarded development URLs
and on other devices. Restart Vite after changing `.env`. The backend and MySQL
must be running for admin login to succeed.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
