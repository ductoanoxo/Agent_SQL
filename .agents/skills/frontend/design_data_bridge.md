# Data Bridge Design System

## 1. Theme & Colors
- **Mode:** Dark Mode (Glassmorphism & Gradient Accents).
- **Background:** Dark background (`#0b1326`) with Vanta.js net canvas or dark looping video background to prevent light flashes or borders.
- **Text Primary:** Bright White / Light Blue (`#ffffff` or `#e7efff`).
- **Text Secondary:** Muted Light Blue (`#9fb0cf` or `#c4d0ea`).
- **Text Muted:** Gray Blue / Translucent (`rgba(255, 255, 255, 0.4)` or `#64748b`).
- **Primary Accent (Buttons/Links):** Vibrant Blue to Purple Gradient (`#2563eb` to `#4f46e5`).
- **Borders:** Thin semitransparent borders (`rgba(255, 255, 255, 0.1)`).

## 2. Typography
- **Font Families:** **Inter** (sans-serif) configured globally for clean, unified rendering.
- **Headings:** Bold, tight tracking (`letter-spacing: -2px`), light colors, and snug line heights.
- **Body:** Extremely clean, modern, and highly readable, ranging from 12px (subtexts) to 15px (inputs/paragraph text).

## 3. UI Components & Layout
- **Navigation Bar (Floating Pill):**
  - Position: Fixed at top, centered floating pill shape.
  - Background: Dark transparent glass (`rgba(15, 23, 42, 0.8)`) with `backdrop-filter: blur(12px)`.
  - Border-radius: `9999px`.
  - Border: `1px solid rgba(255, 255, 255, 0.1)`.
  - Features: Integrates a language switch toggle button (`🌐 VI` / `🌐 EN`).
- **Hero Section:**
  - Layout: Centered.
  - Badges: Small pill badge with smooth glow, indicating new status.
  - Chat Box Input: 
    - Textarea-based layout with auto-resizing height (`min-height: 40px`, `max-height: 160px`).
    - Standard word wrapping using `word-break: break-word; white-space: pre-wrap;` to prevent text overflows.
    - Hidden scrollbars using Webkit display-none selectors.
    - Support for `Enter` (Submit) and `Shift + Enter` (New line).
- **Bilingual & Localization:**
  - Integrates `LanguageContext` dynamically with persistent local storage.
  - All standard copy matches translation keys.
  - Automatic prompt expansion (`prompt_lang_hint`) appended to the prompt string to instruct the backend AI model to respond in the selected language.

## 4. Branding
- **Name:** Data Bridge
- **Logo:** Custom no-border Sparkle SVG icon + "Data Bridge" text in bold.
