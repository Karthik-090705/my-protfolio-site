# Projects section: "Pick a Door"

This is the main section of my portfolio, so build it carefully. Match `reference/projects_preview.mp4`. Read the existing code first, reuse the cursor and replay components, do not change other sections, and show your plan before editing.

## Data first: `src/data/projects.js`
Each project is written ONCE and lists the doors it belongs to. Doors and counts are generated from this file.

| id | Name | Description | Tags | Doors |
|---|---|---|---|---|
| coursewhiz | CourseWhiz | AI learning platform with document chat, quizzes and flashcards. | React, Node.js, MongoDB, Firebase | web, ai |
| shopmate | ShopMate | A web shopping site built during my AI/ML internship. | Full stack | web |
| fintech | FinTech | AI personal finance tool that reads bills and analyses spending. | AI, Hackathon 2K26 | web, ai |
| tailoring | Tailoring Shop App | Customer profiles, measurements and order tracking. | In progress | web, apps |
| plankton | Plankton Detection | AI for plankton detection and water quality monitoring. | Final year project | ai, python |
| voltshare | VoltShare | Short description to be added. | App | apps |

Each project also has `image`, `github` and `demo` fields, empty for now. Show a button or screenshot only when its field is filled. Never invent links or features.

Doors: web "Web Development" (WEB), ai "AI and ML" (AI/ML), python "Python" (PYTHON), apps "Apps" (APPS).

## Door hall (black `#000000`, red `#FF2E3E`, white `#F2F0EB`)
- Red line + "PROJECTS", heading "PICK A DOOR" ("DOOR" in red), and on the right "Open one to see what I built"
- Four doors in a row, 250x420 on a 1280x720 canvas, standing on a thin red floor line
- Each door: dark red panels, red frame, number, a dotted icon (code, neural network, "Py", phone), short name, project count and a round handle
- Entrance: a fake cursor drags each door up into place, 0.3s apart, with a red selection box

## Opening a door (real 3D, CSS `perspective` and `rotateY`, hinge on the left)
1. Hover: door opens about 16 degrees and light shows behind it
2. Click: white ripple at the pointer, door swings to 105 degrees over 0.9s, showing a lit red corridor
3. The camera zooms through the doorway until it fills the section (0.8s)
4. Inside: door number, door name, "Close door" button, and project cards rising in one after another, 0.18s apart
5. Close: cards fade, zoom back out, door swings shut

## Project cards (2 columns)
- Left: screenshot if available, otherwise swirling red dots with the initials
- Right: name, description, tags, and "Also behind: ..." listing its other doors
- Hover: lifts 6px, red border, dots move faster
- More than 4 projects: the room grows and scrolls with the page

## Cursors
Site-wide cursors trail the mouse and settle here and there when it stops. They never block clicks (`pointer-events: none`).

## Quality rules
- Doors and cards are real buttons and links, usable by keyboard, with visible focus
- Escape closes the room; focus moves into the room on open and back to the door on close
- Browser Back closes the room; `#projects/web` opens that room directly
- Ignore extra clicks while a door is animating
- Never trap mouse-wheel scrolling
- Leaving the section closes the room; returning replays the door entrance
- Under 768px: doors in a 2x2 grid, cards in one column
- `prefers-reduced-motion`: no swing or zoom, a simple fade

## Finish by
Testing every door, close button, Escape, Back, mobile width and keyboard use in the browser. Report anything that does not work.
