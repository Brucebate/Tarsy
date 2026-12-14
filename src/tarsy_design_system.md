---
name: "TARSY — Personal AI Operating System"
description: "A crisp, editorial white-and-black intelligence interface inspired by Perplexity, with hairline slate borders, ink-black primary controls, and restrained teal accents."
---

## Overview

TARSY is a private personal AI operating system ("Your Mind, Amplified.") designed for an engineer to manage knowledge, memories, tasks, projects, and daily decisions. The interface follows a Perplexity-inspired light-mode aesthetic: pure paper-white surfaces, crisp ink-black typography and primary actions, and restrained teal accents.

- **Brand Personality:** Intelligent, calm, editorial, helpful, and focused.
- **Target Audience:** Engineers and knowledge workers who want a clean, distraction-free second-brain OS.
- **Design Style:** Minimalist light-mode intelligence workspace with pure white backgrounds, soft off-white cards, hairline slate borders, and high-contrast ink-black controls.

## Colors

The palette anchors on pure white (`#FFFFFF` primary background) and soft off-white surfaces (`#F8FAFC` card surface, `#F1F5F9` elevated surface) paired with deep ink-black (`#0F172A`) for typography and primary actions, plus a restrained Perplexity-style teal (`#20808D`) for active intelligence states.

- **Primary (`#0F172A`):** Crisp ink-black for primary actions, active navigation pills, and key focal elements.
- **Secondary (`#1B727E`):** Restrained teal-cyan for orbital rings, active voice indicators, and semantic links.
- **Surfaces (`#FFFFFF`, `#F8FAFC`, `#F1F5F9`):** Clean paper-white and stepped off-white layers separated by hairline `#E2E8F0` borders.
- **Semantic Status:** `#0F766E` for system readiness and completed states, `#B45309` for upcoming reminders and attention states, `#B91C1C` for error states.

```yaml
colors:
  background: "#FFFFFF"
  on-background: "#0F172A"
  surface-dim: "#F8FAFC"
  surface: "#FFFFFF"
  surface-container: "#F8FAFC"
  surface-container-high: "#F1F5F9"
  on-surface: "#0F172A"
  on-surface-variant: "#475569"
  primary: "#0F172A"
  on-primary: "#FFFFFF"
  primary-container: "#F1F5F9"
  on-primary-container: "#0F172A"
  secondary: "#1B727E"
  on-secondary: "#FFFFFF"
  secondary-container: "#E6F4F6"
  on-secondary-container: "#0F4C54"
  outline: "#E2E8F0"
  outline-variant: "#CBD5E1"
  success: "#0B5D56"
  on-success: "#FFFFFF"
  warning: "#92400E"
  on-warning: "#FFFFFF"
  error: "#B91C1C"
  on-error: "#FFFFFF"
```

## Typography

TARSY pairs **Instrument Serif** for editorial display and section headlines with **Plus Jakarta Sans** for crisp, legible UI titles, body copy, and controls, alongside **Spline Sans Mono** for system telemetry, timestamps, and status indicators.

```yaml
typography:
  display-lg:
    fontFamily: "Instrument Serif"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Instrument Serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Instrument Serif"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.5px
```

## Layout & Spacing

The application uses a persistent three-zone shell on desktop: a collapsible left navigation rail (`256px` expanded, `72px` collapsed), a fluid central workspace centered around a generous `max-w-5xl` container, and an optional collapsible right Contextual Intelligence Panel (`340px`). On tablet (`md`), the right panel collapses behind a toggle. On mobile (`< 768px`), the layout stacks into a single column with a compact top bar and a fixed bottom navigation bar.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Depth is communicated through tonal surface stepping (`#070B12` -> `#0C1220` -> `#101827` -> `#162033`) and crisp `1px` low-opacity blue-gray hairline borders (`#1E293B`). Subtle glassmorphism (`backdrop-blur-md` with translucent surface fills) is reserved for floating command palettes, sticky top bars, and overlays. Soft ambient radial cyan lighting sits exclusively behind the central AI Core.

## Shapes

Corners are crisp and technical: `8px` for inputs and buttons, `12px` for standard cards and panels, `16px` for modals and drawers, and `9999px` for status pills, orbital rings, and avatars.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 30px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, precise, and purposeful. State changes on buttons and nav items snap within `120ms`. Surfaces and drawers enter with a smooth `240ms` deceleration curve. The central TARSY AI Core uses continuous, low-CPU CSS `transform` and `opacity` orbital animations that shift speed and luminosity across `IDLE`, `LISTENING`, `THINKING`, `SPEAKING`, and `ERROR` states, honoring `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, precise, slightly futuristic, and respectful of the engineer's focus. Never overly chatty, bubbly, or generic.
- **Capitalisation:** Sentence case for greetings, messages, and descriptions; concise title case for navigation items and widget headers; uppercase tracked monospace (`mono-sm`) for system telemetry (`TARSY CORE ONLINE`, `SYSTEM READY`, `LOCAL-FIRST`).
- **Action Labels:** Direct verb phrases (`Capture Memory`, `Generate Briefing`, `Create Reminder`, `Export Data`).
- **Data & Timestamps:** Use `tabular-nums` for all counts, percentages, and timestamps (`10:00 AM`, `Dec 11, 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
