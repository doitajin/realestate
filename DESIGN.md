---
name: Real Estate Listing Portal
description: Premium Omani property search and management platform
colors:
  primary: "#0f5132"
  secondary: "#c6a664"
  neutral-bg: "#f8f9fa"
  surface: "#ffffff"
  text: "#212529"
typography:
  display:
    fontFamily: "Inter, sans-serif"
    fontSize: "clamp(2rem, 5vw, 3rem)"
    fontWeight: 700
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "1rem"
rounded:
  sm: "4px"
  md: "8px"
  lg: "16px"
  pill: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "12px 24px"
---

# Design System: Real Estate Listing Portal

## Overview

**Creative North Star: "The Premium Oman Gateway"**

This portal provides a clean, premium, and trustworthy platform for property discovery in Oman. The visual system prioritizes clarity and trust, focusing on high-quality imagery and structured information.

**Key Characteristics:**
- Clean and minimal.
- Image-focused property display.
- Structured, data-heavy dashboard interfaces.
- Trustworthy and professional.

## Colors

The palette is professional and grounded, using a deep teal primary to represent stability and a gold accent for premium touches.

### Primary
- **Deep Teal** (#0f5132): [Main branding and primary calls to action.]

### Secondary
- **Desert Gold** (#c6a664): [Accents, highlights, and premium elements.]

### Neutral
- **Neutral Background** (#f8f9fa): [Main page background.]
- **Surface** (#ffffff): [Cards, panels, and input surfaces.]
- **Text** (#212529): [Primary text color.]

## Typography

**Primary Font:** Inter (fallback: sans-serif)

**Character:** Clean, readable, and highly functional across both Arabic and English.

### Hierarchy
- **Display** (Bold, 3rem): [Hero headlines and major page titles.]
- **Body** (Regular, 1rem): [General text content.]

## Layout

The system uses a responsive grid-based layout, building from mobile to desktop. Spacing is consistent and rhythm is prioritized to manage dense data tables in dashboards.

## Elevation & Depth

Surfaces are largely flat at rest to maintain a clean appearance. Depth is conveyed through tonal layering (background vs. surface) and subtle shadows to indicate interactive elements or focus.

## Shapes

Corner radii are standardized to `sm` (4px), `md` (8px), and `lg` (16px), with `pill` shapes for specific tags or badges.

## Components

### Buttons
- **Shape:** `md` (8px).
- **Primary:** Deep Teal background with White text, `md` padding.

### Cards
- **Shape:** `lg` (16px) for property cards, `md` (8px) for dashboard panels.
- **Background:** Surface White.

### Inputs
- **Style:** Light border, 8px radius.
- **Focus:** Subtle border shift to Primary Teal.

## Do's and Don'ts

### Do:
- **Do** prioritize image quality for property galleries.
- **Do** ensure consistent spacing using the defined scale.

### Don't:
- **Don't** use excessive gradients or decorative UI elements.
- **Don't** clutter property detail pages with non-essential information.
