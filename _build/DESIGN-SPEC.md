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

## Sample design: Sprigwell, an investing dashboard

Replaced Ridebell (a bus and tram tracker) on 3 Dec 2026 at Sumeet's request: he
wanted a modern, high-value product as the sample, in the style of current
fintech dashboards. Sprigwell is fictional; the design is original.

Why it works as a sample:
- money screens are read everywhere, on cheap phones and in bright light, and
  their meaning leans on green and red, so the planted issues arise naturally;
- a polished design shows that good-looking products still fail on a bad day;
- it has real content (balances, SIPs, funds, transfers), so copy can be genuine.

Screen: sidebar, greeting, total balance, quick actions, a "Money on its way"
tracker, account card with cash for the next SIP, holdings, a portfolio chart
against a benchmark, recent activity and a safety card. Responsive: sidebar at
desktop, an icon rail at tablet (820), one column with a bottom tab bar on
phones (393, 360). The sidebar is sticky: it stays put, with Settings at its foot, while the dashboard scrolls (desktop and tablet). A one-line note at the foot of the dashboard says it is a made-up sample. The chart is a fixed SVG image (light and dark versions) so
renders are repeatable.

### Planted issues (what "Show me where" will outline)

1. Status chips "Completed" / "Failed": readable tints (dark text, AA contrast), but told apart at a glance only by green vs red, with no icon. axe does not flag them.
2. Faint grey helper text, 2.5:1 ("Prices updated 2 min ago").
3. Portfolio chart: "You" vs "Benchmark" lines that differ only by hue.
4. Warning by colour only: cash below the next SIP shown only as a red amount.
5. Thin small text: the fund disclaimer (11 px, weight 300).
6. An in-text link distinguished only by colour ("fund documents").

### Done well, on purpose (so the contrast teaches)

- Balances: large, high contrast, tabular figures.
- Gains and losses carry an arrow and a sign, not only colour.
- Fund icons carry a letter and a distinct shape.
- Actions and navigation pair an icon with a label.

## Devices (from the brief's StatCounter India 2026 data)

| Mode | Viewport (CSS px) | Source |
| --- | --- | --- |
| Desktop | 1366 × 768 | StatCounter India 2026, most common desktop |
| Tablet | 820 × 1180 | Convention, not researched (labelled so) |
| Mobile | 360 × 800 | StatCounter India 2026, most common mobile |

Physical size and viewing distance per device (for pixels per degree) are
author's assumptions, listed in METHODS.md.
