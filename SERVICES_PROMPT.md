# Navbar update and Services section

Match `reference/services_preview_v2.mp4`. If you cannot play it, follow this spec. Read the existing code first, reuse the cursor and replay components, do not change other sections, and show your plan before editing.

## Navbar
- Pill nav, in this order: Home, About, Education, Skills, Projects, Services, Achievements
- "Contact" stays INSIDE the same pill, as the last item. It has a 2px gradient outline (cyan #23D3EE, purple #8B5CF6, pink #EC2DAA, orange #FF8C3C, yellow #FACC46) that rotates slowly, one turn every 3s, with a dark inside and white text. Hover: a soft glow. No solid fill, no separate button
- Each link scrolls to its section and is highlighted while that section is visible
- Page order: ... Projects, Services, Achievements, Contact. Add empty placeholder sections for Achievements and Contact if missing
- Mobile: links go in a menu; "Contact" stays visible

## Services section (`id="services"`)
Colours: black `#000000`, white `#F2F0EB`, red `#FF2E3E`, grey `#969490`, green dots `#4ADE80`

- Red line + "SERVICES", heading "WHAT I OFFER" (Inter 900, 64px, "OFFER" red)
- Right of heading: "Ideas and collaborations I can help bring to life"
- Five vertical panels in one row (1192x440 on a 1280x720 canvas, 8px gaps). One is open (about 520px wide), the other four closed (160px)
- Closed panel: number, a dotted icon, a short label
- Open panel: dark red background, bright red border, dotted icon, title, description, bullet points and a progress line at the bottom

## Content (use exactly this)
1. Web / Web Development: "Responsive full stack websites with React and Node.js, built with clean code and a modern interface." Responsive design, React and Node.js, Clean code, Modern UI/UX
2. AI apps / AI-Powered Apps: "AI features for your product, like document chat, quiz generation and summaries." Document chat, Quiz generation, Summaries, REST APIs
3. Debugging / Code Debugging: "Help finding and fixing logic errors and bugs in your C or Python code." Logic debugging, Code review, Performance optimization
4. Collaborate / Collaborations: "Open-source and academic projects. Let’s learn and build things together." Open source, Academic projects, Hackathons, Knowledge sharing
5. Hire me / Internships and Freelance: "Open to internships and freelance work where I can solve real problems and grow." Real experience, Flexible timing, Dedicated work

## Animation
- When 40% visible: a fake cursor drags the heading in (0.4s), then each panel up from below, 0.25s apart, with red selection boxes
- Icons (globe, sparkles, bug, people, briefcase) assemble from scattered 3px square dots
- Panels open one after another every 1.9s, with smooth width changes and text fading in
- Hover or tap opens a panel and pauses the cycle
- Cursors trail the mouse and settle here and there when it stops (no circle)
- Replay everything on every visit

## Rules
- Under 768px: stack the panels as an accordion
- `prefers-reduced-motion`: no movement or extra cursors; all services readable
- Keyboard users can open each panel; screen readers get all the text
- Do not add prices, client numbers or services not listed
