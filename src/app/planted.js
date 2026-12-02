// The sample's planted weaknesses, numbered as on the "Show me where" markers.
// `axe: true` means an automated checker (axe-core) is expected to catch it.
export const PLANTED = [
  { id: 'chips', n: 1, title: 'Status by colour alone', text: '"On time" and "Delayed" chips differ only by green and red, with white text on top.', axe: true },
  { id: 'faint-text', n: 2, title: 'Faint helper text', text: '"Updated 2 min ago" is light grey, about 2.5 : 1 on the page background.', axe: true },
  { id: 'chart', n: 3, title: 'Chart told by hue', text: '"Today" and "Usually" bars differ only by colour; the legend uses colour dots.', axe: false },
  { id: 'colour-error', n: 4, title: 'Warning by colour only', text: 'The low balance is shown only by turning the amount red.', axe: false },
  { id: 'thin-text', n: 5, title: 'Thin, small text', text: 'Fare notes are 11 px at weight 300: fine on a good screen, fragile on a bad day.', axe: false },
  { id: 'link', n: 6, title: 'Link by colour only', text: '"service changes" is a link only because it is teal: no underline.', axe: false },
];
export const DONE_WELL = 'Done well on purpose: large high-contrast departure times, route badges with a number and a shape, and buttons with an icon and a label.';
