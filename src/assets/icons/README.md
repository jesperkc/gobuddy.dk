# Activity icons

Source files for the activity icons shown in the component library.

- 36×36 viewBox, outline drawing, stroke width 2.25.
- Colour is `currentColor` (no fixed hex), so an icon takes the colour of the element around it.
- File names are lowercase and describe the activity (`cycling.svg`, `padel.svg`, ...).
- To update an icon, replace the file with the same name. A new icon is a new file.

Not wired into `InterestIcon` / `interest-icons.tsx` yet.

## File names vs the `icon` values in the `interests` table

Most file names match the database value. These do not, and need a mapping when the icons are wired in:

| File | `interests.icon` today |
| --- | --- |
| `cycling` | `biking` |
| `padel` | `padel-tennis` |
| `hike` | `hiking` |
| `icehockey` | `hockey` (Ishockeykampe) |
| `hockey` | `hockey` (Hockey, field hockey) |
| `bell`, `calendar`, `pin`, `plus`, `arrow`, `festival` | interface icons, not interests |

`canoeing.svg` and `kayaking.svg` are currently the same drawing.
