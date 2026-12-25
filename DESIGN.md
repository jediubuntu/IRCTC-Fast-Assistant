# Design System — IRCTC Fast Assistant

Baseline: **Apple Human Interface Guidelines (Layout)** + **Material Design 3 (Compact Single-Pane Layout)**.

## Layout Grid
- **Window class:** Compact single-pane (`400px` wide popup, `<600dp`).
- **Outer margin:** `16px` horizontal (`--space-4`).
- **Spacing scale (4pt/8pt):** `4px` (`--space-1`), `8px` (`--space-2`), `12px` (`--space-3`), `16px` (`--space-4`), `20px` (`--space-5`).
- **Regions:** Sticky translucent header → scrollable grouped inset cards (`max-height: 468px`) → sticky bottom action bar + live status line.

## Color & Elevation Tokens (Light Mode)
| Token | Value | Role |
| --- | --- | --- |
| `--bg-canvas` | `#f2f2f7` | Apple System Grouped light canvas |
| `--bg-surface` | `#ffffff` | Grouped inset card (`surface-container-lowest`) |
| `--bg-input` | `#f8f9fb` | Input & nested passenger item |
| `--bg-bar` | `rgba(255, 255, 255, 0.88)` | Translucent top/bottom bars |
| `--border-subtle` | `rgba(15, 23, 42, 0.08)` | Hairline separators |
| `--border-strong` | `rgba(15, 23, 42, 0.16)` | Control borders |
| `--text-primary` | `#0f172a` | Primary text & values |
| `--text-secondary` | `#475569` | Labels & subtitles |
| `--text-section` | `#0369a1` | Section headers |
| `--accent-primary` | `#ea580c` | Primary CTA (`Save & Open IRCTC`) |
| `--accent-blue` | `#0284c7` | Focus ring & active highlights |
| `--accent-green` | `#16a34a` | Armed toggle & saved status |
| `--accent-danger` | `rgba(220, 38, 38, 0.10)` | Destructive action (`Remove`) |

## Typography
- **Font stack:** `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, sans-serif`
- **Title:** `15px` / `600` (`-0.01em` tracking)
- **Subtitle:** `11px` / `400`
- **Section header:** `11px` / `600`, uppercase, `0.06em` tracking
- **Field label:** `11.5px` / `500`
- **Input / Button:** `13px` / `400` (inputs), `13px` / `600` (buttons), `tabular-nums` for dates/times

## Shape & Interaction
- **Card radius:** `14px`
- **Input / Button radius:** `10px`
- **Mini button radius:** `8px`
- **Switch / Pill radius:** `999px`
- **Minimum control height:** `36px` (inputs), `40px` (primary/secondary footer CTAs)
- **Motion:** `150ms cubic-bezier(0.2, 0, 0, 1)`; disabled under `prefers-reduced-motion: reduce`.
