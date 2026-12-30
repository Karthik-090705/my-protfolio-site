# Education section: "My Journey"

Add an Education section below About (`id="education"`) that looks and moves like `reference/education_preview_v3.mp4`. If you cannot play the video, follow this spec. Keep the existing design, fonts, hero and About unchanged. If an Education section exists, replace it. Show your plan first.

## Colours
Black `#000000`, white `#F2F0EB`, red `#FF2E3E`, grey `#969490`, green `#4ADE80`

## Layout (1280x720 canvas, scale proportionally, min-height 100svh)
- Red line + "EDUCATION" at 64, 59. Heading "MY JOURNEY" at 62, 88, Inter 900 72px, "MY" white, "JOURNEY" red
- A dotted particle path (canvas) climbing left to right in smooth S-curves through (-20,660), (250,575), (640,470), (1030,365), then a dashed line to (1250,295) labelled "GRADUATION" just below the end
- A 10px node at each of the three points, joined to its card by a thin vertical line
- Large years made of dots (Inter 900, about 98px) centred under the nodes: 2021, 2023, 2027
- Cards 340x160, radius 16, background `#100B0C`, red border (brightest on the third), top-left at (80,365), (470,260), (870,155)

## Content (use exactly this)
| Year | Badge | Title | School | State |
|---|---|---|---|---|
| 2021 | Completed (green) | 10th Grade | Victory High School | Telangana |
| 2023 | Completed (green) | Intermediate | Aditya Junior College | Andhra Pradesh |
| 2023–2027 | In Progress (red) | B.Tech | Sasi Institute of Technology and Engineering | Andhra Pradesh |

## Animation (seconds after the section is 40% visible)
| Time | What happens |
|---|---|
| 0.3 | Heading dragged into place by a fake cursor (the same build-in as the hero) |
| 1.2 to 2.1 | A large white cursor draws the path to node 1; the dots appear behind it |
| 2.1 | Node 1 pulses, its year counts up, and a cursor drags card 1 into place |
| 3.3 to 4.2 | The cursor draws to node 2; then the same for card 2 |
| 5.4 to 6.3 | The cursor draws to node 3; then card 3. Node 3 keeps pulsing |
| 6.6 to 7.6 | Dashed path draws to GRADUATION |

Build-in: cursor flies in, drags the card, with a red selection box, square handles, "+" sparkles and guide lines, all gone 1.4s after it starts.

## Dot effects
- Same look as my hero portrait: 3px square dots, mostly red `#FF2E3E` and `#C4162A`, a few pink and off-white
- Path: about 520 dots per segment, scattered within 3px of the curve, appearing behind the drawing cursor and drifting slightly
- Years: sample the text every 4px; dots start scattered (about 150px away) and assemble over 1s after the cursor reaches that node
- The mouse pushes dots away (radius 100px, up to 60px) and they return
- After all three stages, a bright pulse travels up the path about every 2s
- Draw dots with ImageData, handle high-DPI screens, pause when off screen

## Cursors
Use the existing site-wide cursor component: they trail the moving mouse in a line, and when the mouse stops they spread out and settle here and there, clear of the cards. No circle.

## Extra
- Hovering a card lifts it 6px and brightens its node and border
- Replay everything on every visit using the same replay hook as other sections
- Nav "Education" scrolls here and is highlighted
- Under 768px: vertical path on the left with the cards stacked beside it
- `prefers-reduced-motion`: show the finished timeline with dots in place, no movement or extra cursors
- Do not add marks, scores or other facts
