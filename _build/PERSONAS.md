# Personas

These are working personas written to steer decisions. They are **author's
assumptions**, not research with real people: no interviews were done. Before
sharing the tool publicly, Sumeet should test it with real designers and with
people who have colour vision deficiency or low vision.

## 1. Priya — product designer at a payments start-up, Bengaluru
- Designs screens that are used on budget Android phones, often outdoors, on the move.
- Uses Figma all day; checks contrast with a plugin, but has never seen her UI "in the sun".
- **Job to be done:** before handoff, a two-minute check that the screen still works on a cheap phone at noon and for colleagues with colour vision deficiency.
- **Needs from Bad Day Lens:** paste a screenshot, flip through a few situations, see the problem instantly; trust that the numbers are honest.
- **Frustrations:** filter extensions that look dramatic but don't say how accurate they are; tools that need an account or upload her client's work.
- **Implication:** paste-to-preview in one step; situations named in plain words; nothing uploaded; trust labels visible.

## 2. Arjun — design lead, reviews a team of six
- Runs design critiques; needs to make a case to product managers ("this status chip fails for one in a dozen men" style arguments — but only with sourced numbers).
- **Job to be done:** show the team a single image that makes a weakness obvious.
- **Needs:** the Share report (six labelled tiles), a permalink so others see exactly the same setup.
- **Implication:** the report image must be self-explanatory out of context; settings listed on it; trust labels on every tile.

## 3. Meera — UX researcher who cares about accessibility
- Reads methods sections. Distrusts anything that says "see like a blind person".
- **Job to be done:** use the tool in a workshop without misrepresenting anyone's experience.
- **Needs:** METHODS.md with sources and limits; respectful language; clear "what this can't tell you".
- **Implication:** no pity language, no field-loss gimmicks, every constant sourced or marked as an assumption, the limits written plainly.

## 4. Rahul — front-end developer
- Implements Priya's designs; wants to check the real build, not the Figma file.
- **Job to be done:** screenshot the staging page and check it the same way, including at mobile width.
- **Needs:** device modes at true CSS widths; drop a screenshot; keyboard-friendly controls; a permalink to attach to a ticket.
- **Implication:** fast keyboard use, hold-P to peek, URL that restores the exact view.

## 5. Kabir — visual designer with deuteranomaly
- Uses the tool to explain to teammates what he sees as "two greys"; is sensitive to tools that exaggerate.
- **Needs:** severity control, an honest note that people vary, no dramatic language.
- **Implication:** default severity moderate, not maximum; the "people vary" note on colour vision.

## What the personas changed
- Paste and drop must work from the very first screen (Priya, Rahul).
- The report and permalink are core, not extras (Arjun).
- The "What this can't tell you" notes and METHODS.md are product, not documentation (Meera, Kabir).
