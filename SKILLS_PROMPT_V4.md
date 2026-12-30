# Skills section: developer at the desk

Build the Skills section (`id="skills"`) to look and move like `reference/skills_preview_v4.mp4`. If a Skills section exists, replace it. If you cannot play the video, follow this spec. Read the existing code first, reuse the cursor and replay components, and do not change other sections. Show your plan first.

## Character (made of dots, illustrated face)
Use `reference/developer_sprite_v2.png` (copy it to `public/`). It is a sprite sheet of 8 frames side by side, each 640x600, transparent. Do not redraw it, and do not use my photo in this section.
- Draw it on a canvas as dots, not as an image: sample each frame on a 3px grid, skip alpha below 55%, draw 2x2 squares in the sampled colour. Lift very dark colours slightly so legs and chair stay visible on black
- Precompute the dots for all 8 frames, then cycle them at 32 frames per second so the hands type
- Entrance: from 0.6s the dots fly in from a scattered cloud with a small swirl and assemble over about 1.4s (random delay up to 0.6s each)
- The mouse pushes dots away (radius 80px, up to 45px) and they return
- Three code symbols `</>`, `{ }`, `( )` rise and fade above the monitor on a 3s loop, as normal text
- Handle high-DPI screens and pause when off screen

## Colours
Black `#000000`, white `#F2F0EB`, red `#FF2E3E`, grey `#969490`, chip `#380E16`

## Layout (1280x720 canvas, scale proportionally, min-height 100svh)
- Red line + "SKILLS" at 64, 50
- Heading "WHAT I DO" at 62, 88, Inter 900 60px; "DO" in red
- Character at 40, 130, size 640x600
- Skills panel at 700, 80, size 516x560, with red corner brackets (22px, 3px) and no full border

## Scrolling skills panel
A vertical endless loop of categories. The centre one is open (200px tall); the others are closed (66px), showing a grey title (Inter 900 30px) and a red number. The open one has a white title, a short grey subtitle and chips that appear one by one. Rows fade out at the top and bottom edges. A thin dark red line separates rows.

1. FRONTEND (Interfaces): React.js, HTML5, CSS3, Vite, JavaScript
2. BACKEND (Services and data): Node.js, Express.js, MongoDB, Firebase, MySQL
3. AI AND ML (Models and data): NumPy, Pandas, Scikit-learn, OpenCV, Generative AI, Deep Learning, Machine Learning
4. PROGRAMMING (Languages): Python, JavaScript, C, SQL
5. TOOLS AND CORE (Daily kit): Git, GitHub, VS Code, Google Colab, Arduino, DSA, OOP, OS, DBMS
6. SOFT SKILLS (How I work): Problem Solving, Quick Learner, Adaptability, Self-Motivated, Team Collaboration

- Moves up one category every 2.1s, with a 0.7s smooth scroll
- Pauses on hover; clicking a title opens it
- Do not hijack the page's mouse-wheel scrolling

## Entrance (seconds after the section is 40% visible)
- 0.3 heading, 0.6 character dots, 1.6 panel
- A fake cursor drags the heading and panel into place with a red selection box and square handles, gone 1.4s after it starts
- 3.6: the panel starts scrolling

## Cursors and replay
- Site-wide cursors trail the mouse, and settle here and there when it stops (no circle)
- Replay everything on every visit, using the same hook as other sections

## Rules
- Under 768px: character on top, panel below, all categories readable
- `prefers-reduced-motion`: the assembled dotted character without motion, all categories open, no extra cursors
- Screen readers get the full list of skills
- Do not add skills that are not listed
