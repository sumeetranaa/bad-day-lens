export function showIntroduction() {
  const root = document.documentElement;
  const intro = document.getElementById('app-intro');
  if (!root.classList.contains('intro-active') || new URLSearchParams(location.search).has('still')) {
    root.classList.remove('intro-active');
    return;
  }
  const skip = document.getElementById('intro-skip');
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    skip.removeEventListener('click', finish);
    document.removeEventListener('keydown', escape);
    const focused = intro.contains(document.activeElement);
    root.classList.remove('intro-active');
    intro.remove();
    if (focused) document.getElementById('upload').focus({preventScroll:true});
  };
  const escape = (event) => { if (event.key === 'Escape') finish(); };
  const timer = setTimeout(finish, 2400);
  skip.addEventListener('click', finish);
  document.addEventListener('keydown', escape);
}
