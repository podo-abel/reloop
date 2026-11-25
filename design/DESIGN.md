---
name: Reloop Editorial Archive
colors:
  surface: '#fbf9f5'
  surface-dim: '#dbdad6'
  surface-bright: '#fbf9f5'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f0'
  surface-container: '#efeeea'
  surface-container-high: '#e9e8e4'
  surface-container-highest: '#e4e2df'
  on-surface: '#1b1c1a'
  on-surface-variant: '#404943'
  inverse-surface: '#30312e'
  inverse-on-surface: '#f2f1ed'
  outline: '#707973'
  outline-variant: '#c0c9c2'
  surface-tint: '#316951'
  primary: '#04442f'
  on-primary: '#ffffff'
  primary-container: '#245c45'
  on-primary-container: '#99d2b5'
  inverse-primary: '#99d3b6'
  secondary: '#7b5814'
  on-secondary: '#ffffff'
  secondary-container: '#fdcd7f'
  on-secondary-container: '#785511'
  tertiary: '#5f2c2b'
  on-tertiary: '#ffffff'
  tertiary-container: '#7b4241'
  on-tertiary-container: '#ffb2b0'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#b5efd1'
  primary-fixed-dim: '#99d3b6'
  on-primary-fixed: '#002114'
  on-primary-fixed-variant: '#16503a'
  secondary-fixed: '#ffdeac'
  secondary-fixed-dim: '#eebf72'
  on-secondary-fixed: '#281900'
  on-secondary-fixed-variant: '#5f4100'
  tertiary-fixed: '#ffdad8'
  tertiary-fixed-dim: '#ffb3b0'
  on-tertiary-fixed: '#370d0e'
  on-tertiary-fixed-variant: '#6d3736'
  background: '#fbf9f5'
  on-background: '#1b1c1a'
  surface-variant: '#e4e2df'
typography:
  display-hero:
    fontFamily: Manrope
    fontSize: 56px
    fontWeight: '300'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-hero-mobile:
    fontFamily: Manrope
    fontSize: 36px
    fontWeight: '300'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Manrope
    fontSize: 40px
    fontWeight: '400'
    lineHeight: 48px
    letterSpacing: -0.025em
  headline-lg-mobile:
    fontFamily: Manrope
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Manrope
    fontSize: 28px
    fontWeight: '400'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Manrope
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '300'
    lineHeight: 30px
    letterSpacing: -0.005em
  body-md:
    fontFamily: Manrope
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-sm:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0.005em
  label-caps:
    fontFamily: Manrope
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.12em
  label-md:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
    letterSpacing: 0.02em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-desktop: 2.5rem
  margin: 1.5rem
  margin-desktop: 4rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 2rem
  space-xl: 3.5rem
---

## Brand & Style

This design system expresses a luxury circular fashion aesthetic tailored for contemporary East Africa and a global diaspora. It reconciles the timeless dignity of museum curation with the frictionless clarity of high-end digital consignment. The visual tone is deliberate, architectural, and restrained—evoking the quiet prestige of an independent cultural monograph rather than a promotional e-commerce marketplace.

Targeted toward tastemakers, collectors, and design-conscious urban consumers, the UI rejects rapid-fire retail cliches: there are no countdown timers, harsh discount chips, animated sale banners, or saturated callout badges. Instead, visual authority is achieved through wide margins, disciplined typographic scale, generous negative space, and tactility. Every garment and curated artifact is treated as an archival acquisition. The interface operates as an invisible, pristine gallery frame that privileges provenance, texture, and materiality.

## Colors

The palette is rooted in natural and mineral substrates. The primary canvas rests on a warm ivory tone (`#FAFAF8`), avoiding the sterility of default digital whites while softening optical strain. Active cards, collection displays, and interactive overlays lift out of this backdrop using pure white (`#FFFFFF`) bound by precise, hairline perimeter strokes.

- **Primary Accent (`#245C45` - Deep Forest Green):** Reserved for intentional commitment actions, authentication seals, key interactive states, and editorial highlights. It represents longevity, ecological renewal, and richness.
- **Secondary Accent (`#C69B52` - Muted Gold):** Used sparingly for archival tier markers, condition certifications, curatorial badges, and secondary focal elements. Never used as a glowing gradient or heavy fill.
- **Text & Structure (`#20211F` Deep Charcoal / `#666864` Muted Slate):** Text avoids synthetic pure blacks. Headings carry weight in deep charcoal, while secondary metadata, specifications, and provenance notes recede gracefully into slate.
- **Boundaries (`#E6E5DF` Subtle Ivory-Stone):** Structural grid rules and dividers preserve layout discipline without fragmenting content flow.

## Typography

The type system relies on **Manrope** across all roles to achieve a modern, crisp, and sculptural voice. Hierarchy is guided by contrasting weights (ranging from refined Light `300` for expansive titles to Medium `500` and SemiBold `600` for structural metadata) rather than mixing clashing typefaces.

Headlines employ slight negative tracking to lock characters tightly into architectural headers, paired with open vertical line heights for breathing room. Micro-labels, provenance categories, and pricing units utilize `label-caps`—all-caps typesetting with generous optical tracking (`0.12em`) that echoes fine art cataloging and luxury product documentation.

## Layout & Spacing

The system is configured around an intentional desktop-first grid model, referencing broadsheet publication grids:
- **Desktop (1280px and above):** 12-column asymmetric or balanced fluid grid with `4rem` outer canvas padding and `2.5rem` gutters. The structure allows alternating compositions—such as 7-column primary specimen imagery paired with 5-column editorial provenance narratives.
- **Tablet (768px - 1279px):** 8-column layout with `2.5rem` margin and `1.5rem` gutters.
- **Mobile (Below 768px):** 4-column layout with `1.5rem` margin and `1rem` gutters. Stacks vertically, keeping artifact presentation strictly edge-to-edge or in clean single-column cards.

Negative space is non-negotiable. Editorial sections are insulated by vertical spacing steps (`space-xl` and above) to avoid visual noise and let each authenticated piece command presence.

## Elevation & Depth

Visual hierarchy is communicated via clean plane layering and hair-thin boundaries rather than heavy drop shadows:
- **Level 0 (Backdrop Canvas):** `#FAFAF8` flat surface.
- **Level 1 (Card & Content Blocks):** `#FFFFFF` surfaces defined by a subtle 1px border (`#E6E5DF`). Depth is accented only by an ambient, barely perceptible tint: `0 2px 12px rgba(32, 33, 31, 0.03)`.
- **Level 2 (Popovers, Sticky Filters, Navigation):** Pure white with a crisp structural hairline (`#E6E5DF`) and a calm architectural shadow: `0 8px 30px rgba(32, 33, 31, 0.06)`.
- **Level 3 (Modal Sheets & Inspection Drawers):** Bound by hairline strokes and balanced against a muted warm scrim (`rgba(32, 33, 31, 0.35)` with a 4px backdrop blur).

Skeuomorphic bevels, colored glows, and fuzzy multi-layer shadows are strictly prohibited.

## Shapes

The interface embraces an architectural, near-square silhouette with a minimal radius of `0.25rem` (Level `1` - Soft). This subtle softening removes digital harshness while retaining the structured profile of physical gallery frames, museum mounts, and fine paper stock.

- **Primary Components (Cards, Text Inputs, Modals):** `rounded` (4px).
- **Secondary Containers & Grouping Wrappers:** `rounded-lg` (8px maximum) used sparingly on outer shells.
- **Pill Shapes:** Strictly forbidden for standard UI containers. Fully rounded pills are exclusively permitted for standalone status chips (e.g., authentication seals, size tags) where an organic capsule form creates immediate contrast with rectilinear product viewports.

## Components

### Buttons & CTAs
- **Primary Button:** `#245C45` solid background with pure white typography, 4px border radius, and generous horizontal padding (`1rem` vertical, `2rem` horizontal). Hover transitions smoothly to a darkened shade (`#1C4937`) without scaling or bouncing.
- **Secondary / Archival Button:** Transparent background encased in a 1px `#20211F` solid border. Text set in charcoal. On hover, inverts to solid `#20211F` background with `#FAFAF8` text.
- **Tertiary / Text Link:** Understated body typography accompanied by a persistent hairline underline offset by 4px; transitions to `#245C45` on interaction.

### Item & Curatorial Cards
- Grounded in pure `#FFFFFF` over the ivory canvas.
- 1px border (`#E6E5DF`) surrounding high-resolution product photography with an aspect ratio of 3:4.
- Image containers feature a neutral micro-padding (`0.5rem`) to frame items like archival prints.
- Typography within cards is structured hierarchically: Maker/Designer in `label-caps` (`#666864`), Garment Name in `body-md` (`#20211F`), and Price/Provenance aligned cleanly at the card base.

### Filter & Selection Chips
- Flat, minimal rectangles with 2px or 4px corner radii.
- Inactive: `#FFFFFF` background, 1px border (`#E6E5DF`), `#666864` text.
- Active: `#245C45` background with white text, or pure `#20211F` outline with deep charcoal text. No synthetic neon highlights or glossy finishes.

### Input Fields & Search
- Low-profile inputs configured with warm ivory or white fills and a 1px border (`#E6E5DF`).
- Focus state switches the border to `#245C45` with zero glowing halos or heavy ring spreads.
- Text labels rest above fields in uppercase tracking (`label-caps`).

### Checkboxes & Radios
- Square (checkbox) or circular (radio) forms with refined 1px dark charcoal borders.
- Selected state fills with `#245C45`, presenting a crisp white check or center pip.

### Authentication & Condition Badges
- Small, deliberate markers indicating condition ("Mint", "Archival", "Refurbished").
- Outlined with `#C69B52` or soft forest tones, utilizing tracked typography (`label-caps`) to convey rigorous inspection and certified provenance.