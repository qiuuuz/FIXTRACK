# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** FIXTRACK
**Updated:** 2026-11-28
**Category:** Public Service Portal / SaaS Operations
**Design Dials:** Variance 4/10 (Focused dashboard) | Motion 2/10 (Subtle) | Density 8/10 (Dense / Dashboard)

---

## Global Rules

### Color Palette

Source of truth: `web/src/index.css` `@theme`. The accent requested for this build is **`#F26D38`**.

| Role | Hex | CSS Variable | Tailwind token |
|------|-----|--------------|----------------|
| Canvas | `#fbf7f3` with warm ambient gradients | `--color-canvas` | `bg-canvas` |
| Surface | `rgba(255,255,255,.68)` translucent | `--color-surface` | `bg-surface` |
| Ink | `#201408` | `--color-ink` | `text-ink` |
| Muted | `#6b5b50` | `--color-muted` | `text-muted` |
| Line | `rgba(255,255,255,.82)` glass edge | `--color-line` | `border-line` |
| Brand / Accent | `#f26d38` | `--color-brand` | `bg-brand` |
| Brand soft | `#fff0e8` | `--color-brand-soft` | `bg-brand-soft` |
| Brand strong (text on light) | `#b84113` | `--color-brand-strong` | `text-brand-strong` |
| Amber | `#8a5a12` | `--color-amber` | `text-amber` |
| Amber soft | `#fff4dd` | `--color-amber-soft` | `bg-amber-soft` |
| Danger | `#b23a34` | `--color-danger` | `text-danger` |
| Danger soft | `#fdeceb` | `--color-danger-soft` | `bg-danger-soft` |
| Focus | `#201408` | `--color-focus` | focus ring |

**Contrast rules**

- Text on `bg-brand` uses `text-ink`, not white.
- Text on light/orange-tinted surfaces uses `text-brand-strong`.
- Status is never conveyed by color alone: badges carry text labels and charts carry text alternatives.
- Glass panels keep text contrast at 4.5:1 or higher; use opaque fallbacks when backdrop blur is unavailable.

**Skyline aliases** for the adapted 21st.dev component: `--color-background`, `--color-foreground`, `--color-border`. Skyline palette: `["#ffe2d3", "#ffb38c", "#f26d38", "#a53c14"]`.

### Typography

- **Font:** system UI stack (`Inter` if locally installed, then `ui-sans-serif`, `system-ui`, `Segoe UI`, sans-serif).
- **Mono:** system monospace stack for report codes and numbers.
- **Mood:** operational, precise, calm.
- **No external font or image requests.** The tab bar's original Google Fonts import was removed; the folder cards use `art="none"`.

### Spacing Variables

*Density: 8/10 — Dense / Dashboard*

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `2px` / `0.125rem` | Tight gaps |
| `--space-sm` | `4px` / `0.25rem` | Icon gaps |
| `--space-md` | `8px` / `0.5rem` | Standard padding |
| `--space-lg` | `12px` / `0.75rem` | Control padding |
| `--space-xl` | `16px` / `1rem` | Card padding |
| `--space-2xl` | `24px` / `1.5rem` | Section margins |
| `--space-3xl` | `32px` / `2rem` | Page margins |

### Radius, Glass, and Shadows

- `--radius-card: 14px`.
- Use `glass-panel` for primary cards, dialogs, and navigation surfaces: translucent white, 16px backdrop blur, a fine light border, and a restrained warm shadow.
- Use the CSS-only `GlassSurface` wrapper around authentication and dashboard content to separate it from GradientASCII; use a 30px radius, warm translucent white fill, and dark ink text. No SVG refraction or shape assets.
- Authentication pages use a quieter background, 16px form text, 48px controls, visible warm input borders, and a tighter desktop two-column layout.
- Keep error/status tints legible and avoid applying blur to small text or dense data.
- Shadows stay subtle; reserve `shadow-lg` for dialogs and toasts.

---

## Component Specs

### Buttons

- Minimum height: `min-h-9` for compact controls, `min-h-10` for primary actions, `min-h-11` for top-level CTAs.
- Primary: `bg-brand text-ink`, hover `brightness-95`.
- Secondary: `border-line bg-surface text-ink`, hover `border-brand text-brand-strong`.
- Destructive/priority-off: `border-danger/40 bg-danger-soft text-danger`.
- Disabled controls keep their label visible and use `disabled:opacity-50`.

### Cards and sections

- `glass-panel rounded-card border border-line bg-surface`.
- Dense tables on `lg+`; stacked cards below `lg`.
- Section headings use `text-lg font-bold`; supporting copy uses `text-xs text-muted`.

### Inputs

- `min-h-10 rounded-lg border border-line bg-surface px-3 text-sm`; retain readable input contrast over the ambient background.
- Labels are real `<label>` elements tied to `id`.
- Errors use `role="alert"` and `text-danger`; never color alone.
- Focus uses the global `:focus-visible` outline (3px `--color-focus`, 2px offset).

### Modals

- Native `<dialog>` with `showModal()` and `backdrop:bg-ink/40`.
- `Escape` and backdrop click close; focus returns to the opener.
- Completing a report requires a note; the button is disabled with an explanatory `title`.

### Adapted 21st.dev components

The folder cards and contribution skyline are adapted locally in `web/src/components/ui/`; no runtime fetch from 21st.dev. Section navigation is first-party native in-page links.

| Component | Use | Data | Adaptation |
|-----------|-----|------|------------|
| Glass Folder Cards | Quick map of open/priority/done reports | Real report list filtered by active filters | `art="none"`, no add/menu actions; keyed by report signature; opens real detail |
| Contribution Skyline | Reports created per day | Real `created_at` counts | `showStats={false}`, warm palette, Indonesian locale, Monday week start, explicit source footer |
| GradientASCII | Decorative background for authentication and dashboard shells | None | Fixed behind content, gold/ivory horizon, pointer-reactive, WebGL canvas hidden from assistive technology; not used on the homepage |
| Responsive Section Navigation | In-page dashboard sections | Section anchors | Full labels and icons at every size; equal-width links on mobile and compact links on wider screens; no fixed-size canvas scaling |

### Device indicator

The dashboard does not display a device status card. Report priority/status changes continue to synchronize the indicator through the backend; the web UI does not claim a live hardware state.

---

## Style Guidelines

**Style:** Warm Glassmorphism for a SaaS operations dashboard.

**Keywords:** frosted surfaces, layered depth, warm ambient light, clean grids, high contrast, restrained accent.

**Best For:** internal operations dashboards and status tools.

**Key Effects:** 16px backdrop blur, translucent surfaces, fine light borders, soft warm shadows, subtle hover transitions, clear type hierarchy.

### Page Pattern

**Public homepage**

- **Section Order:** Brand header → resident-facing hero → reporting steps → service benefits → report CTA.
- Use a spacious two-column hero on wide screens and a single column on mobile.
- Make resident registration and sign-in obvious; do not imply that administrators can self-register.

**Authentication**

- Keep login and registration forms in a readable, centered glass surface.
- Use visible labels, password-manager autocomplete values, inline errors, and a clear link between login and resident registration.

**Resident dashboard**

- **Section Order:** Account header → personal report summary → resident-owned report list → report form.
- Show only reports owned by the active resident; this is enforced by the API, not the visual layer.
- Do not expose administrative priority/status controls.

**Government operations dashboard**

- **Section Order:** Brand header → responsive section navigation → summary → quick map → queue/filters → activity → form/dialogs.
- **CTAs:** Primary “Laporan baru” after the intro; priority controls inline with each report.
- **Telemetry:** Keep unverified device signals out of the user interface. Never present mock updates as live or hardware-confirmed.

---

## Motion

- Use CSS transitions for ordinary state changes; respect `prefers-reduced-motion`.
- Navigation uses native in-page links with restrained color transitions.
- GradientASCII respects `prefers-reduced-motion` and sits behind all interactive content on authentication and dashboard pages only.
- The skyline's folding animation and folder tilt respect reduced motion.
- Glass surfaces remain static; respect reduced motion for other interactive components.
- No GSAP dependency: the original scroll-reveal example is not used.

---

## Accessibility Checklist

- [ ] No emojis as icons; Lucide/inline SVG only
- [ ] All interactive elements reachable by keyboard
- [ ] In-page navigation links work with Tab and Enter; folders open with Enter/Space
- [ ] Dialogs close with Escape and restore focus
- [ ] Visible `:focus-visible` outline everywhere
- [ ] Status text accompanies every color-coded state
- [ ] `prefers-reduced-motion` respected
- [ ] Responsive: 375px, 768px, 1024px, 1440px
- [ ] No horizontal scroll on mobile
- [ ] No external fonts, images, or trackers fetched
