---
name: GoBuddy
description: Find nogen tæt på dig at dele træningen, kampen eller koncerten med.
colors:
  white: "#ffffff"
  ink: "#111313"
  ink-muted: "#4a4e4e"
  rule: "#d9d3c7"
  notify: "#d45735"
  paper-front: "#f6f5f2"
  night-fg: "#f1f1ef"
  night-muted: "#a9adab"
  night-soft: "#c9cccb"
  night-rule: "#3a3d3c"
  forest: "#1f4a38"
  forest-fg: "#f4f1ea"
  forest-soft: "#d6e2d9"
  forest-label: "#cfe7c4"
  cobalt: "#3049b8"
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
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "26px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.005em"
  title:
    fontFamily: "Oswald, Arial Narrow, sans-serif"
    fontSize: "28px"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "0.01em"
  wordmark:
    fontFamily: "New Amsterdam, Arial Narrow, sans-serif"
    fontSize: "26px"
    fontWeight: 400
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
    backgroundColor: "{colors.white}"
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

This is the design system for the whole site. It follows the component library (https://claude.ai/artifact/DjMFk8YhAsJbqWErbKuUvx). Where this file, the library and older pages disagree, build new work from the library.

The app pages are built this way. The front page (`src/components/landing/landing.css`), and signup, login and the password pages (`src/components/signup/signup.css`), still use an earlier version: off-white paper #F6F5F2 and New Amsterdam item titles. Keep them consistent when making small changes there, and don't restyle them unless asked.

## Direction

GoBuddy is for ordinary men, roughly 30 to 60, who want someone to cycle, run, play padel or go to the match with. It should feel like a calm Nordic outdoor brand (Outnorth, Patagonia, Instrument): photo-led, plenty of room, a confident serif headline and plain Danish copy. It never shouts, never winks and never explains its own design.

## Colour

- **White** (#FFFFFF) is the background of every page. Not off-white, not cream.
- **Ink** (#111313, `ink`) for text, primary buttons and strong rules. **Ink muted** (#4A4E4E, `ink-muted`) for secondary text.
- **Rule** (#D9D3C7, `rule`) for hairlines.
- **Vermilion** (#D45735, `notify`) is the action colour: the one main action on a page, with text in off-white (#F5ECE3, `heath`). Also the notification badge and unread dots. Off-white on vermilion is for bold button labels, not small text.
- The palette names in `tailwind.config.js` (`rice`, `fog`, `sand`, `heath`, `apricot`, `shelduck`, `bice`, `russian`, `jungle`, `rifle`, `indian`, `chestnut`, `sienna`) are for big fields in strong colours: activity tiles and blocks, hero blocks. Black on white is the default and colour is never required.
- **No pale fills.** Never use mint, peach, cream or other pastels as a background. A panel that needs marking gets a black rule or outline, not a tint and not a dark fill. `heath` is for text and icons on dark colours.
- The same activity always has the same colour (`ActivityTile` and `ActivityBlock`). Activities without their own share `jungle`.
- The front page also has its own forest, cobalt and night blocks, defined in `landing.css`.
- The older Tailwind `blue`/`green`/`violet` brand scales are not for new work.

## Type

All fonts are self-hosted through npm (`src/vendor-styles.ts`).

| Use | Font | Tailwind |
| --- | --- | --- |
| Headings (h1, h2) and date lines | Instrument Serif 400 | `font-serif` (automatic on h1, h2) |
| Item titles (h3 to h6) | Oswald 500 | `font-item` (automatic) |
| Body, labels, buttons | Inter | `font-sans` |
| Wordmark and step numbers only | New Amsterdam | `font-mark` |

Words are spelled as words: no icons standing in for letters, no coloured full stops, no highlight bars behind words.

## Shapes and depth

- Boxes, cards, inputs, date tags and photos have square corners.
- Buttons and filter pills are fully round. Avatars are circles.
- Flat: no shadows and no hover lift. Hover fades the element. The one exception is the save bar on Rediger profil: light grey (#F1F1EF), a slightly darker top border and a soft, even shadow.
- Lists and sections are divided by rules: 1.5px ink above a section (`SectionHeader`), hairlines between rows.

## Components

Use the shared ones in `src/components/`.

- **Button** (`ui/button.tsx`): ink pill by default, `action` (vermilion) for the one main action, e.g. "Jeg skal med" or "Gem ændringer", `outline` as the quiet partner, `link` for lists.
- **Toggle** `variant="ink"` for filters: outlined pill, filled when active.
- **Input** and **Textarea**: square, ink border, white.
- **Keyboard mark**: a 3px ink ring with a 3px gap on everything that can be focused (`:focus-visible` in `src/index.css`). Put `on-dark` on ink and colour fields to make it off-white. Don't remove the outline in components.
- **MeetupRow**: an activity made by a buddy. Large serif date, activity tile, title, faces (`Faces`) and the answer in the row. Rows that wait for the viewer's answer come first. It follows its own width, so use it in narrow columns too.
- **ProposalMessage**: a suggested trip in the chat. Yes, no or another time right in the card, which then shows what was agreed.
- **BuddyCard**: what you share as icons in the activity colours, one line in the person's own words, other interests as plain text, and "Foreslå en tur".
- **InterestBadge**: no fill. `shared` is bold with an ink outline, `related` has a thin grey outline, `other` has none.
- **ActivityTile** is the small tile for lists. **ActivityBlock** is the large field with the icon running off the edge, for profiles, posts without a photo, interest pages and proposals.
- **BuddyPhoto**: a person's picture, large and square-cornered, or big initials on a palette colour. Small avatars stay round.
- **SectionHeader** and **PageTitle** for headings.
- **Status** is plain text, not a coloured chip. No red "waiting for your answer" tags.
- **Official events** always show an image.
- **Photo captions** are black on white. No coloured day tags in match lists.

## Layout

- **Wordmark position:** "gobuddy" sits 25px from the top edge at 26px with line-height 1.6, on the same left edge as the page content (40px from the screen edge, 20px on phones). On a focus page with a narrow centred column, it lines up with the column's left edge and is never wider than the column.
- **Front page:** max width 1440px, 40px side padding (20px below 600px), 120px section padding (80px on phones), headlines in two sizes only (clamp(64px, 9vw, 144px) and clamp(48px, 6vw, 96px)). Line drawings are 2px `currentColor` strokes with no text except measurements. Dark mode follows the system.

## Do and don't

- Do write all copy in plain Danish.
- Do show ordinary hobby exercisers, men 30 to 60 with their mates, not athletes in race kit.
- Don't show a specific football team as a default or example. Real match listings are fine.
- Don't put participation events (marathons, races) in the event lists; they are for watching.
- Don't add labels that describe the design or the step ("Byggevejledning", "Trin 1 af 3").
- Don't load Google Fonts or any CDN.
