const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Header: solid after the top, hides on the way down, returns on the way up
const header = document.querySelector('.site-header');
let lastScroll = window.scrollY;

function updateHeader() {
  const scroll = Math.max(window.scrollY, 0);
  if (Math.abs(scroll - lastScroll) < 6 && scroll > 20) return;
  header.classList.toggle('is-solid', scroll > 20);
  header.classList.toggle('is-hidden', scroll > lastScroll && scroll > 300 && !document.querySelector('.menu-page'));
  lastScroll = scroll;
}

window.addEventListener('scroll', updateHeader, { passive: true });
header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
updateHeader();

// Golden oval around links, the line length depends on the link size
const ovalSizes = new ResizeObserver((entries) => entries.forEach(({ target }) => target.style.setProperty('--oval-length', Math.ceil(2.1 * (target.offsetWidth + target.offsetHeight)))));
document.querySelectorAll('.oval').forEach((link) => {
  link.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true"><path d="M62 3C30 0 3 9 4 23S30 43 55 41s42-8 41-20S72 3 40 6"/></svg>');
  ovalSizes.observe(link);
});

// Emblem: on hover the moon and the fork swing against each other, then settle back
const emblem = document.querySelector('.emblem');

if (emblem) {
  const parts = [[emblem.querySelector('.emblem-moon'), 5], [emblem.querySelector('.emblem-fork'), -8]];
  let isLit = false;
  let isMoving = false;
  let swings = [];
  let timer = 0;

  const swing = () => {
    isMoving = true;
    swings = parts.map(([part, angle]) => part.animate([
      { transform: 'rotate(0deg)', easing: 'ease-out' },
      { transform: `rotate(${angle}deg)`, easing: 'ease-in-out', offset: .25 },
      { transform: `rotate(${-angle}deg)`, easing: 'ease-in', offset: .75 },
      { transform: 'rotate(0deg)' },
    ], { duration: 2400, iterations: Infinity }));
  };

  const settle = () => {
    const returns = parts.map(([part]) => part.animate([{ transform: getComputedStyle(part).transform }, { transform: 'rotate(0deg)' }], { duration: 800, easing: 'cubic-bezier(.22, .8, .26, 1)' }));
    swings.forEach((animation) => animation.cancel());
    returns[0].onfinish = () => {
      isMoving = false;
      if (isLit) swing();
    };
  };

  const light = (on) => {
    clearTimeout(timer);
    if (isLit === on) return;
    isLit = on;
    emblem.classList.toggle('is-lit', on);
    if (reducedMotion) return;
    if (on && !isMoving) swing();
    if (!on && swings.some((animation) => animation.playState === 'running')) settle();
  };

  emblem.addEventListener('pointerenter', () => light(true));
  emblem.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') light(false);
    else timer = setTimeout(() => light(false), 4800);
  });
}

// Blocks appear on scroll
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    observer.unobserve(entry.target);
  });
}, { rootMargin: '0px 0px -12% 0px' });

document.querySelectorAll('.reveal, .curtain').forEach((element) => observer.observe(element));

// Moving strip: copies of the group make the loop seamless on any screen width
const track = document.querySelector('.strip-track');

if (track && !reducedMotion) {
  const group = track.firstElementChild;
  for (let i = 0; i < 3; i += 1) {
    const copy = group.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.append(copy);
  }
  track.classList.add('is-moving');
}

// A favourite dish flies into its place on the menu page
document.querySelectorAll('.favourite a').forEach((link) => link.addEventListener('click', () => {
  document.querySelectorAll('.favourite-photo').forEach((photo) => { photo.style.viewTransitionName = ''; });
  link.querySelector('.favourite-photo').style.viewTransitionName = 'dish';
}));

// Soft page change for browsers without cross-page view transitions
if (!('PageSwapEvent' in window) && !reducedMotion) {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.origin !== location.origin) return;
    event.preventDefault();
    document.documentElement.classList.add('is-leaving');
    setTimeout(() => { location.href = link.href; }, 250);
  });
  window.addEventListener('pageshow', () => document.documentElement.classList.remove('is-leaving'));
}
