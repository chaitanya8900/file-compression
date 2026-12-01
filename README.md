# ImageShrink — Smart Image Compressor

ImageShrink is a responsive, client-side image compression web application built with **React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React, JSZip, and UPNG.js**, packaged and run entirely with **Docker**.

All image decoding, resizing, compression, and ZIP archiving execute locally inside browser **Web Workers** (`OffscreenCanvas` with main-thread fallback) so images never leave the user's device.

## Features

- **Custom Target File Size Compression**: Uses binary search over quality levels—and optional aspect-ratio-preserving progressive downscaling—to reach a desired `KB` or `MB` budget, while honestly reporting when a target cannot be achieved without severe degradation.
- **Three Compression Modes**: `Auto Compress`, `Custom Target Size` (with `50 KB`–`2 MB` presets and custom input), and `Custom Quality` (`1%`–`100%` slider with optional live preview).
- **Format Support & Transparency**: Supports **JPEG**, **PNG** (quantized & lossless via `upng-js` with alpha preservation), and **WebP**, plus `Original Format` mode.
- **Interactive Comparison**: Before/after draggable & keyboard-accessible comparison slider plus responsive side-by-side layout.
- **Batch Processing & ZIP Export**: Individual progress bars, batch totals, individual downloads, and **Download All as ZIP** via `JSZip`.
- **Security & Validation**: Magic-byte file signature verification (`JPG`, `PNG`, `WebP`), configurable max upload limit (`VITE_MAX_UPLOAD_MB` + UI selector), and automatic `URL.revokeObjectURL` cleanup.

## Running with Docker

### Production Container (Nginx)

```bash
docker compose up -d --build
```

The app will be served at `http://localhost:8080` (override port with `PORT=3000 docker compose up -d --build`, or upload cap with `VITE_MAX_UPLOAD_MB=100`).

### Run Typecheck & Automated Tests in Docker

```bash
docker build --target test -t imageshrink:test .
```

### Development Server with HMR in Docker

```bash
docker compose --profile dev up
```

Runs Vite dev server at `http://localhost:5173`.
