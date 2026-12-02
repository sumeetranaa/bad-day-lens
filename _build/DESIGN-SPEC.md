# Design spec — Bad Day Lens, Milestone 0

## The look: decided by Sumeet

The brief asked for three art directions at Milestone 0. Before they were drawn,
Sumeet decided: "keep it clean, minimal kind of appearance that we have already
provided for Payment Motion Studio. I want the same kind of treatment." So
Milestone 0 renders that one direction as a real screen, early, instead of
three rival themes (the main lesson from Payment Motion Studio: the owner's
first look at a real screen is worth more than any spec).

What "the same treatment" means, concretely:
- White chrome, a soft grey stage (#F3F3F1) for the preview, so the design
  under test is the only colourful thing on screen.
- One typeface for the tool: Inter Tight (self-hosted), tabular numbers for readouts.
- Controls in grey and black only; selected = black outline or white pill on grey.
- A slim top bar: name, one plain line of what it does, the device switcher,
  one primary action. No guide, no extra sections.
- No visible scroll bars; the desktop page fits the window, only the panel scrolls.
- Plain rounded device frames, no brand.

## Layout (per the brief)

Settings panel on the LEFT (~360 px), preview on the RIGHT. The panel follows
the order light travels: SCREEN → ROOM → EYES → CHECKS. A one-line honesty
footer: approximations, not a diagnostic tool, nothing leaves your device.

## Trust labels: shape first, colour never

Three labels, each with its own shape so they never depend on colour:

| Label | Shape | Meaning |
| --- | --- | --- |
| Standard model | ● filled circle | A published, widely used model, applied as published |
| Approximation | ◐ half-filled circle | A reasonable model with known gaps, or an author's assumption |
| Checks only | □ outlined square | Not a simulation: a real rule applied to the sample's own CSS |

Rendered as small grey pills: shape + word. The label text is read from
METHODS data, not typed twice.

## Sample design: Ridebell, a neighbourhood bus and tram tracker

Fictional brand Ridebell, fictional city Marrow Bay. Chosen because:
- it is a screen people really do read outdoors in sun, on a moving bus, on a
  cheap phone: the exact situations Bad Day Lens simulates ("noon, on a bus");
- transit apps lean on red/green status and colour-coded lines, so the planted
  issues arise naturally rather than looking like a strawman;
- it has real content (times, stops, crowding, fares), so copy can be genuine.

Screen: next departures from a stop, a crowding chart, service alerts,
travel-card balance and fare notes. Responsive at 1366, 820, 393 and 320 CSS px.

### Planted issues (what "Show me where" will outline)

1. Status chips "On time" / "Delayed" that differ only by green vs red.
2. Light grey helper text near 2.5:1 ("Updated 2 min ago").
3. Crowding chart: "Today" vs "Usually" series that differ only by hue.
4. Error by colour only: a low-balance warning shown only as red text colour.
5. A block of thin small text: the fare notes.
6. An in-text link distinguished only by colour ("service changes").

### Done well, on purpose (so the contrast teaches)

- Departure times: large, high contrast, tabular figures.
- Route badges carry the route number and a distinct shape, not only colour.
- Primary button with icon + label, strong contrast.

## Devices (from the brief's StatCounter India 2026 data)

| Mode | Viewport (CSS px) | Source |
| --- | --- | --- |
| Desktop | 1366 × 768 | StatCounter India 2026, most common desktop |
| Tablet | 820 × 1180 | Convention, not researched (labelled so) |
| Mobile | 360 × 800 | StatCounter India 2026, most common mobile |

Physical size and viewing distance per device (for pixels per degree) are
author's assumptions, listed in METHODS.md.
