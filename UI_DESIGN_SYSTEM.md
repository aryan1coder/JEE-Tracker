# UI DESIGN SYSTEM — JEE COMMAND CENTER 2027

## 1. Color & Glass Tokens (`src/styles/index.css`)

| Token | Value | Role |
|---|---|---|
| `--bg-canvas` | `#050814` | Primary midnight foundation |
| `--glass-bg` | `rgba(13, 21, 38, 0.72)` | Standard frosted glass panel (`blur(16px)`) |
| `--glass-bg-elevated` | `rgba(16, 26, 48, 0.86)` | Modals, sticky bars, bottom nav (`blur(20px)`) |
| `--glass-bg-subtle` | `rgba(15, 23, 42, 0.52)` | Nested tiles and summary boxes |
| `--glass-border` | `rgba(148, 163, 184, 0.16)` | Hairline glass border |
| `--text-primary` | `#f8fafc` | Primary headings & values |
| `--text-secondary` | `#cbd5e1` | Body & secondary labels |
| `--text-muted` | `#94a3b8` | Metadata & hints |
| `--accent-blue` | `#3b82f6` | Primary electric blue accent |
| `--accent-cyan` | `#22d3ee` | Icy cyan highlight & focus ring |

## 2. Motion & Accessibility Rules

- **Page & Modal Transitions**: `animate-page-enter` (220ms `cubic-bezier(0.22, 1, 0.36, 1)`) and `animate-modal-enter` (200ms) using GPU-only `transform` and `opacity`.
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` disables animations and hover lifts.
- **Reduced Transparency / Low-End Fallback**: `@media (prefers-reduced-transparency: reduce)` and `@supports not (backdrop-filter: blur(1px))` fall back to solid `#0d1526`.
- **Focus & Touch Targets**: Visible `focus-visible:outline-cyan-400` rings and `>= 36px`–`44px` interactive controls.
