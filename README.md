# Shahbaj Husain — Developer Portfolio

Interactive 3D night-valley portfolio built with **React**, **TypeScript**, **Three.js**, and **Tailwind CSS**.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Build & Type-Check

```bash
npm run lint
npm run build
npm run preview
```

## Deploy via GitHub Pages (Automatic)

This repository is pre-configured with `base: './'` in `vite.config.ts` and a ready-to-use GitHub Actions workflow in `.github/workflows/deploy.yml`.

1. Push this folder to a GitHub repository (`main` or `master` branch).
2. Open your repository on GitHub → **Settings** → **Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. GitHub Actions will automatically build (`npm run build`) and publish `dist/` to your `github.io` URL.

## Customizing Content

Edit `src/data/portfolioData.ts` to update your projects, skills, stats, bio, or contact links.
