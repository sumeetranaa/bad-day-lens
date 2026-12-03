// The sample's planted weaknesses, numbered as on the "Show me where" markers.
// `axe: true` means an automated checker (axe-core) is expected to catch it.
export const PLANTED = [
  { id: 'chips', n: 1, title: 'Status told by tint', text: '"Completed" and "Failed" chips are a green and a red tint with no icon. The words are readable, but at a glance a failed payment stands out only by colour.', axe: false },
  { id: 'faint-text', n: 2, title: 'Faint helper text', text: '"Prices updated 2 min ago" is light grey, about 2.5 : 1 on the page background.', axe: true },
  { id: 'chart', n: 3, title: 'Chart told by hue', text: 'The "You" and "Benchmark" lines differ only by colour; the legend uses colour dots.', axe: false },
  { id: 'colour-error', n: 4, title: 'Warning by colour only', text: 'Cash too low for the next SIP is shown only by turning the amount red.', axe: false },
  { id: 'thin-text', n: 5, title: 'Thin, small text', text: 'The fund disclaimer is 11 px at weight 300: fine on a good screen, fragile on a bad day.', axe: false },
  { id: 'link', n: 6, title: 'Link by colour only', text: '"fund documents" is a link only because it is green: no underline.', axe: false },
];
export const DONE_WELL = 'Done well on purpose: large high-contrast balances, gains and losses shown with an arrow and a sign (not only colour), fund icons with a letter and a shape, and actions with an icon and a label.';
