# PCW Foto-upload PWA

Mobilná web appka pre nahrávanie fotiek z montáže.

**URL:** https://pcwoodcraft.github.io/foto-upload-pwa/

## Lokálny vývoj

```bash
cp .env.example .env   # doplň VITE_UPLOAD_KEY z GAS printKeys()
npm install
npm run dev
```

## Deploy

GitHub Actions pri pushi do `main` → GitHub Pages.

Secrets v repozitári:
- `VITE_UPLOAD_KEY` — z GAS `printKeys()` → UPLOAD_KEY
- `VITE_GAS_URL` — URL Apps Script web app

## Peter — jednorazovo

1. V GAS editore: `runSetup()` → `printKeys()` → UPLOAD_KEY
2. List `Uploaders`: riadky s `id`, `name`, `code` (6 číslic), `active=true`
3. `public/logo-watermark.png` — priehľtransparentné logo PCW
4. Buffer spike: `BufferSpike.js` funkcie v GAS editore
