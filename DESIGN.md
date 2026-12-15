---
name: GoBuddy
description: Find nogen tæt på dig at dele træningen, kampen eller koncerten med.
colors:
  paper: "#f6f5f2"
  ink: "#111313"
  ink-muted: "#5b5f5e"
  rule: "#d6d4ce"
  night-fg: "#f1f1ef"
  night-muted: "#a9adab"
  night-soft: "#c9cccb"
  night-rule: "#3a3d3c"
  forest: "#1f4a38"
  forest-fg: "#f4f1ea"
  forest-soft: "#d6e2d9"
  forest-label: "#cfe7c4"
  cobalt: "#3049b8"
  white: "#ffffff"
typography:
  display-xl:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(64px, 9vw, 144px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.015em"
  display-l:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(48px, 6vw, 96px)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.015em"
  date:
    fontFamily: "New Amsterdam, Arial Narrow, sans-serif"
    fontSize: "40px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.005em"
  title:
    fontFamily: "New Amsterdam, Arial Narrow, sans-serif"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "0.005em"
  lead:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: 1.45
  body:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  link:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
  label:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    letterSpacing: "0.02em"
rounded:
  none: "0px"
  pill: "999px"
  circle: "50%"
spacing:
  gutter: "24px"
  pad-x: "40px"
  pad-x-phone: "20px"
  section-y: "120px"
  section-y-phone: "80px"
  container: "1440px"
components:
  button-light:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.link}"
    rounded: "{rounded.pill}"
    padding: "16px 28px"
  button-outline:
    textColor: "{colors.white}"
    typography: "{typography.link}"
    rounded: "{rounded.pill}"
    padding: "16px 28px"
  button-forest:
    backgroundColor: "{colors.forest-fg}"
    textColor: "{colors.forest}"
    typography: "{typography.link}"
    rounded: "{rounded.none}"
    padding: "18px 28px"
  event-row:
    textColor: "{colors.night-fg}"
    padding: "24px 0"
  event-tag:
    textColor: "{colors.night-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  event-card-date:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "7px 14px"
  step:
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "20px 28px 28px"
  interest-tile:
    typography: "{typography.title}"
    rounded: "{rounded.circle}"
---

# Design System: GoBuddy

This is the target look for the whole site. The front page (`app/routes/index.tsx`, styles in `src/components/landing/landing.css`) is built in it. The inside of the app still uses the older look described in `DESIGN-legacy.md` (see **Not moved over yet** under Components). When a page moves over, build it from this file, not from the legacy one.

## Overview

**Creative North Star: "Nordisk feltnotat"**

GoBuddy is for ordinary men, roughly 30 to 60, who want someone to cycle, run, play padel or go to the match with. The page should feel like a calm Nordic outdoor brand (Outnorth, Patagonia, Instrument's work): photo-led, plenty of room, a confident serif headline and plain Danish copy. It is grown-up and a bit understated. It never shouts, never winks and never explains its own design.

Big serif headlines (Instrument Serif) carry the voice. A narrow condensed face (New Amsterdam) does the practical work of titles, dates and the wordmark, like the labels on a map or a match programme. Inter does everything else. Photography shows real, ordinary hobby exercisers with their mates, not athletes in race kit, often in black and white. A few full-width colour blocks (night black, forest green, cobalt) give the page its rhythm, and the "how it works" steps are plain line drawings that read like an assembly guide without ever saying so.

Rejected on purpose: the old cream-and-white card look with Baloo 2 and the glow button, highlighter bars behind headline words, quirky display fonts (Unbounded), bright saturated colours, pastel blocks, symbols replacing letters in words, coloured full stops, mono captions and crosshairs, and labels that describe the design ("Byggevejledning", "Du skal bruge", "Trin 1 af 3").

**Key Characteristics:**

- Full-bleed black-and-white hero photo with the serif headline set low over a dark gradient
- Instrument Serif at two sizes only (XL and L), New Amsterdam for 28px item titles and 40px dates
- Off-white paper and near-black ink, with full-width night, forest and cobalt blocks
- Round photo crops for interests, 3:4 portrait photos for big events
- Pill buttons; square-cornered outlined boxes for steps and the forest button
- Line drawings in the text colour, with no text except measurements such as "2 km"
- Dark mode follows the visitor's system setting
- Everything self-hosted: no Google Fonts, no CDNs

## Colors

A restrained paper-and-ink palette with three deep, toned-down colour blocks; colour arrives as whole sections, never as decoration on words.

### Primary

- **Ink** (#111313): Text on paper, and the background of the night blocks (match list, footer). Also the dark-mode page background.
- **Paper** (#F6F5F2): Page background, and the date pill on event photos. Not cream, not white: a cool off-white.

### Secondary

- **Forest** (#1F4A38): The "Det meste er sjovere sammen." panel, beside a colour photo. Text on it is **Forest Paper** (#F4F1EA), body copy **Forest Mist** (#D6E2D9), and the small uppercase kicker **Forest Shoot** (#CFE7C4).

### Tertiary

- **Cobalt** (#3049B8): The closing "Hvem tager du med?" block only, with white text and a white pill button.

### Neutral

- **Ink Grey** (#5B5F5E): Secondary text on paper (step and FAQ text, event card subtitles), and the outline of event tags.
- **Rule** (#D6D4CE): The thin centred divider on paper.
- **Night text** (#F1F1EF), **Night Soft** (#C9CCCB), **Night Muted** (#A9ADAB), **Night Rule** (#3A3D3C): text, secondary text, captions and row dividers on night blocks. In dark mode the page itself switches to Ink, Night text, Night Muted and Night Rule.

### Named Rules

**The Colour Is a Room Rule.** Colour comes as a full-width section (night, forest, cobalt), never as a highlight, dot, coloured full stop or underline on a word. One coloured block per idea; do not stack two coloured blocks next to each other.

**The Toned-Down Rule.** Jesper likes colour but not brightness. New accents sit near the existing ones in strength (deep, slightly greyed); no neon, no pastels.

**The Old Scales Stay Inside Rule.** The Tailwind `green`/`blue`/`violet` brand scales (#2AD489, #2E7CC5 and friends) belong to the legacy app UI. Do not use them on the front page or on any page built in this direction.

## Typography

**Display font:** Instrument Serif (400), fallback Georgia, serif. A narrow, elegant serif that gives the headlines a magazine voice.
**Title font:** New Amsterdam (400), fallback Arial Narrow, sans-serif. A tall condensed sans for the wordmark, item titles, step titles, FAQ questions and dates.
**Body font:** Inter Variable, fallback Inter, system-ui, sans-serif.

All three are self-hosted through npm (`@fontsource/instrument-serif`, `@fontsource/new-amsterdam`, `@fontsource-variable/inter`, imported in `src/vendor-styles.ts`).

### Hierarchy

- **Display XL** (Instrument Serif 400, clamp(64px, 9vw, 144px), line-height 1, tracking -0.015em): The hero headline and the closing block only. Max width about 11em.
- **Display L** (Instrument Serif 400, clamp(48px, 6vw, 96px), line-height 1, tracking -0.015em): Every section heading.
- **Date** (New Amsterdam 400, 40px, line-height 1): The day number in event rows, with the month under it as a Label.
- **Title** (New Amsterdam 400, 28px, line-height 1.1; 24px for event rows on phones): Interest names, event titles, step titles, FAQ questions. The wordmark "gobuddy" uses the same face at 26px in the nav and 22px in the footer.
- **Lead** (Inter 400, 22px, line-height 1.45, max 560px; 19px on phones): The hero line under the headline. The forest panel body uses 20px at 1.55.
- **Body** (Inter 400, 17px, line-height 1.6): Running text.
- **Link** (Inter 600, 15px, underlined with 4px offset): "Se alle kampe →" style text links, and button labels.
- **Label** (Inter 600, 13px, tracking 0.02em): Months, tags, date pills. Uppercased with 0.08em tracking only for the forest kicker.

### Named Rules

**The Two Sizes Rule.** The serif comes in exactly two sizes, XL and L. Anything smaller than a section heading is New Amsterdam or Inter.

**The Plain Word Rule.** Words are spelled as words: no icons standing in for letters, no coloured full stops, no highlight bars behind words.

## Layout

- **Container:** max 1440px, centred, with 40px side padding (20px on phones, below 600px).
- **Section rhythm:** 120px top and bottom padding per section (80px on phones). Full-width colour blocks run edge to edge; their content sits in the same container.
- **Dividers:** between two paper sections, a thin centred rule (1.5px, Rule colour, 70% width) instead of a background change.
- **Grids:** interests are an auto-fit grid of circles (min 200px, 24px gap; two columns on phones). Event cards and steps are auto-fit grids (min 300px and 320px, 24px gap). The forest panel splits into photo and text halves (min 480px each) and stacks on phones.
- **Split sections:** headline and intro on the left (max 420px), list on the right (the match list, the FAQ), wrapping to stacked on narrow screens.
- **Wordmark position:** the "gobuddy" wordmark sits 25px from the top edge (as measured on the front page), at 26px with line-height 1.6, and on the same left edge as the page content (40px from the screen edge, 20px on phones). Every page uses this, the front page nav and the focus pages (signup) alike. On a focus page whose content is a narrow centred column, the wordmark lines up with that column's left edge instead, so it never sticks out past the form. Never position it with a one-off offset.
- **Breakpoints:** 600px (phone padding, two-column interests, nav shrinks to logo and "Log ind") and 768px (step drawings switch from phone to wide versions).

## Elevation & Depth

Flat. There are no shadows anywhere in this direction. Depth comes from photography, from full-width colour blocks, and from rules: 1.5px top rules on lists, 1px row dividers, 2px outlines on steps, 3px top rules on FAQ items. The only gradient is the dark shade over the hero photo (from 45% ink at the top, clear at 25%, to 80% ink at the bottom), there to keep white text readable.

**The No Lift Rule.** Hover never lifts or shadows. Links fade to 85% opacity, event rows get a faint 5% white wash, and their "Find følgeskab →" arrow nudges 4px right.

## Shapes

Three shapes only: the pill (999px) for buttons, tags and date pills; the circle for interest photos and the dashed "Se alle interesser" tile; and the square corner for everything boxed (steps, the forest button, photos in cards, colour blocks). No 8px or 16px rounded cards. Photos are either full-bleed, circles or 3:4 portraits.

Line drawings (`src/components/landing/StepIllustrations.tsx`) use a 2px round-capped stroke in `currentColor`, 45° hatching for filled areas, dashed outlines for "add more", and the paper colour to punch holes. Each drawing has a phone version and a wide version.

## Components

### Buttons

Plain and confident. Pill shape, Inter 600, 16px 28px padding.
- **Light pill:** white with ink text. The main "Opret gratis profil" CTA on photos and on cobalt.
- **Outline pill:** transparent with a 1.5px white border at 70%, for the secondary hero action.
- **Forest button:** square-cornered, Forest Paper fill with Forest text, 18px 28px. Only in the forest panel.
- Focus: a 2px outline in the current text colour, 3px offset, on every interactive element. Hover: 85% opacity.

### Navigation

Sits on the hero photo in white: the wordmark "gobuddy" in New Amsterdam on the left, then "Sådan virker det", "Interesser" and "Log ind" on the right (Inter 500, 15px, with 10px vertical padding for touch). On phones only the wordmark and "Log ind" stay. The logo stays on the left; a centred logo was considered and parked.

### Interest tiles

A circular photo with the interest name in New Amsterdam 28px under it, linking to `/interesser/:slug`. Photos are in colour or black and white per photo (the `bw` flag adds `grayscale(1) contrast(1.15)`). The last tile is a dashed circle "45 flere" leading to all interests.

### Match list

A night block. Headline and a short line on the left, a list on the right with a 1.5px top rule. Each row: date (40px New Amsterdam day, Label month), the match title in New Amsterdam 28px with a pill tag ("Fodbold"), competition and venue in Night Muted, and "Find følgeskab →" on the right. On phones the arrow wraps under the title.

### Event cards

For concerts and other big events: a 3:4 photo with a paper date pill in the top left corner, the title in New Amsterdam 28px, the place in Ink Grey, and "Find nogen at mødes med →". When an event has no photo, one of the three concert fallbacks is used.

### Steps

"Sådan kommer du i gang": three boxes with a 2px outline in the text colour and no background, so they turn light in dark mode. Number and title in New Amsterdam 28px, a line drawing, then Ink Grey text. The build-guide feel comes from the numbered boxes and drawings, never from words that say "guide".

### FAQ

"Godt at vide." on the left in Display L, a 2×2 grid of questions on the right. Each item has a 3px top rule, the question in New Amsterdam 28px and the answer in Ink Grey.

### Forest panel and closing block

The forest panel pairs a colour photo with an uppercase kicker, a Display L headline, Forest Mist body text and the forest button. The closing block is cobalt, at least 560px tall (440px on phones), with the Display XL question bottom-left and a short line plus light pill bottom-right. The footer is a night bar with the wordmark and plain links.

### Not moved over yet

Everything inside the app still follows `DESIGN-legacy.md`: the cream `--background`, Baloo 2 headings, white `rounded-2xl` cards with hover lift, the shadcn `Button` pills, `InterestBadge` in the Tailwind blue/violet/gray scales, blue avatars, the Tailwind green/blue brand scales in `tailwind.config.js`, the interest directory and interest pages (`/interesser`), `/home`, `/buddies`, `/activities`, chat, onboarding and signup, and the admin design system page. `HeroInterestPicker` and the glow button are no longer used by the front page.

## Do's and Don'ts

### Do:

- **Do** use Instrument Serif only at Display XL (clamp(64px, 9vw, 144px)) and Display L (clamp(48px, 6vw, 96px)), New Amsterdam at 28px for item titles and 40px for dates, and Inter for everything else.
- **Do** use Paper (#F6F5F2) and Ink (#111313) as the base, and Forest (#1F4A38), Cobalt (#3049B8) and night blocks as full-width sections.
- **Do** keep 120px section padding (80px on phones) and divide paper sections with the centred 70% rule.
- **Do** show ordinary hobby exercisers, men 30 to 60 with their mates, in black and white where the design asks for it.
- **Do** draw illustrations in `currentColor` with a 2px stroke and no box background, so they follow dark mode.
- **Do** let dark mode follow the visitor's system setting.
- **Do** write all copy in plain Danish.
- **Do** self-host every font, image and stylesheet; third-party requests must be listed in the privacy policy.

### Don't:

- **Don't** replace letters with symbols (a wheel for an "o"), add coloured full stops, or put highlight bars behind headline words.
- **Don't** add labels that describe the design or the step ("Byggevejledning", "Du skal bruge", "Udført", "Trin 1 af 3"), or decorative coloured dots.
- **Don't** put text in drawings; use icons. Measurements such as "2 km" are the only exception.
- **Don't** show a specific football team as a default or example interest. Real match listings are fine.
- **Don't** put participation events (marathons, races) in the event lists; they are for watching: matches, concerts, festivals.
- **Don't** use photos of professional or very fit athletes in race kit.
- **Don't** use shadows, hover lifts or 16px rounded cards in this direction.
- **Don't** use bright or pastel colours, or the Tailwind green/blue brand scales, on pages built in this direction.
- **Don't** load Google Fonts or any CDN.
