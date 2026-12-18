# FastEngine

**Official Top-Up Center Frontend**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-TypeScript-61DAFB.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-Bundler-646CFF.svg)](https://vitejs.dev/)

FastEngine is a responsive game top-up center web application built with React, TypeScript, Vite, Tailwind CSS, and shadcn/ui. It provides a step-by-step top-up flow, user dashboard, authentication modal, and Binance Pay checkout integration.

---

## Features

- **Step-by-Step Top-Up Flow**: Dedicated sections for player login/UID entry, package/amount selection, payment method selection, and checkout summary (`src/components/topup/`).
- **Dashboard View**: Integrated user dashboard drawer and section navigation (`src/components/dashboard/dashboard-view.tsx`).
- **Authentication Dialog**: Clean login/auth modal (`auth-dialog.tsx`) with toast feedback via Sonner.
- **Theme Support**: Light/dark mode switching via `next-themes`.
- **Modern Component System**: Built with `shadcn/ui`, Radix UI primitives, Lucide icons, and Recharts.

---

## Requirements

- Node.js 18+
- npm 9+

---

## Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/lokeshpkz/fastengine.git
   cd fastengine
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Update `VITE_API_BASE_URL` in `.env` (defaults to `/api/v1`).

4. **Start the development server**
   ```bash
   npm run dev
   ```

### Useful Scripts

- `npm run build` — Build optimized production assets.
- `npm run preview` — Preview the production build locally.
- `npm run lint` — Run ESLint checks.
- `npm run typecheck` — Run TypeScript compiler checks.
- `npm run format` — Format source files with Prettier.

---

## Contributing & Security

- Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before submitting PRs.
- Report security vulnerabilities privately via [SECURITY.md](SECURITY.md).

## License

Licensed under the [MIT License](LICENSE).
