// Full screen menu
const root = document.documentElement;
const burger = document.querySelector('.burger');
const overlay = document.querySelector('.overlay');
const behindMenu = document.querySelectorAll('main, .site-footer, .site-nav');

function setMenu(open) {
  root.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', open);
  overlay.inert = !open;
  behindMenu.forEach((element) => { element.inert = open; });
}

burger.addEventListener('click', () => setMenu(!root.classList.contains('is-open')));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && root.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
overlay.addEventListener('click', (event) => { if (event.target.closest('[aria-current]')) { event.preventDefault(); setMenu(false); } });
matchMedia('(min-width: 761px)').addEventListener('change', () => setMenu(false));
window.addEventListener('pageshow', (event) => { if (event.persisted) setMenu(false); });

// Menu page: the photo follows the chosen dish
const plate = document.querySelector('.plate');

if (plate) {
  const dishes = [...document.querySelectorAll('.dish')];
  const photo = plate.querySelector('.plate-photo');
  const caption = plate.querySelector('.plate-caption');
  const images = new Map([[dishes[0], photo.querySelector('img')]]);

  const getImage = (dish) => {
    if (!images.has(dish)) {
      const image = new Image(900, 900);
      image.alt = '';
      image.src = dish.dataset.image;
      photo.append(image);
      images.set(dish, image);
    }
    return images.get(dish);
  };

  const showDish = (dish) => {
    if (dish.getAttribute('aria-pressed') === 'true') return;
    const current = getImage(dish);
    dishes.forEach((item) => item.setAttribute('aria-pressed', item === dish));
    caption.querySelector('.plate-name').textContent = dish.querySelector('.dish-name').textContent;
    caption.querySelector('.plate-info').textContent = dish.querySelector('.dish-info').textContent;
    caption.classList.remove('is-changing');
    current.getBoundingClientRect();
    caption.classList.add('is-changing');
    images.forEach((image) => image.classList.toggle('is-current', image === current));
  };

  const showFromHash = () => {
    const dish = location.hash && document.getElementById(location.hash.slice(1))?.querySelector('.dish');
    if (dish) showDish(dish);
  };

  dishes.forEach((dish) => {
    dish.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') showDish(dish); });
    dish.addEventListener('focus', () => showDish(dish));
    dish.addEventListener('click', () => showDish(dish));
  });

  showFromHash();
  window.addEventListener('hashchange', showFromHash);
  window.addEventListener('load', () => dishes.forEach(getImage));
}

// Reservations page: demo form, nothing is sent
const form = document.querySelector('.reserve-form');

if (form) {
  const OPENING_HOUR = 12;
  const LAST_BOOKING_HOUR = 22;
  const MAX_GUESTS = 6;
  const MONTHS_AHEAD = 3;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const chosen = { date: null, time: '18:00', guests: '2' };
  const pickers = Object.fromEntries([...form.querySelectorAll('.picker')].map((picker) => [picker.dataset.picker, picker]));
  const note = form.querySelector('.form-note');
  const error = form.querySelector('.field-error');
  let monthsForward = 0;

  const isToday = (date) => date?.getTime() === today.getTime();
  const isHourGone = (hour) => isToday(chosen.date) && hour <= now.getHours();
  const isDayClosed = (date) => date < today || date.getDay() === 1 || (isToday(date) && now.getHours() >= LAST_BOOKING_HOUR);

  // Phone: spaces appear while typing, a number may start with any country code
  const phone = form.elements.phone;
  const COUNTRY_CODE = /^(1|7|20|27|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58]|\d{3})/;
  const PHONE_GROUPS = { 33: [1, 2, 2, 2, 2], 44: [4, 6], 373: [2, 3, 3] };
  const MIN_PHONE_DIGITS = 8;
  const MAX_PHONE_DIGITS = 15;

  const formatPhone = (text) => {
    const cleaned = text.replace(/[^\d+]/g, '').replace(/^00/, '+');
    const isInternational = cleaned.startsWith('+');
    let digits = cleaned.replace(/\D/g, '').slice(0, MAX_PHONE_DIGITS);
    const code = isInternational ? digits.match(COUNTRY_CODE)?.[0] || '' : '';
    if (isInternational && !code) return `+${digits}`;
    digits = digits.slice(code.length);
    const parts = code ? [`+${code}`] : [];
    [...(PHONE_GROUPS[code] || [3, 3, 4]), MAX_PHONE_DIGITS].forEach((size) => {
      if (digits) parts.push(digits.slice(0, size));
      digits = digits.slice(size);
    });
    return parts.join(' ');
  };

  phone.addEventListener('input', () => {
    const beforeCursor = phone.value.slice(0, phone.selectionStart);
    const isAtEnd = beforeCursor.length === phone.value.length;
    let digitsLeft = beforeCursor.replace(/\D/g, '').length;
    phone.value = formatPhone(phone.value);
    phone.setCustomValidity('');
    if (isAtEnd) return;
    let cursor = 0;
    while (digitsLeft > 0 && cursor < phone.value.length) {
      if (/\d/.test(phone.value[cursor])) digitsLeft -= 1;
      cursor += 1;
    }
    phone.setSelectionRange(cursor, cursor);
  });

  phone.addEventListener('change', () => {
    const count = phone.value.replace(/\D/g, '').length;
    phone.setCustomValidity(count > 0 && count < MIN_PHONE_DIGITS ? 'Please check the phone number.' : '');
  });

  // Opening and closing
  const openPicker = (picker) => {
    Object.values(pickers).forEach((item) => {
      item.classList.toggle('is-open', item === picker);
      item.querySelector('.picker-button').setAttribute('aria-expanded', item === picker);
    });
    if (!picker) return;
    const panel = picker.querySelector('.picker-panel');
    panel.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  // Building the panels
  const createOption = (text, isChosen, isDisabled, onChoose) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'option';
    option.textContent = text;
    option.disabled = isDisabled;
    option.setAttribute('aria-pressed', isChosen);
    option.addEventListener('click', onChoose);
    return option;
  };

  const choose = (name, value, text) => {
    chosen[name] = value;
    pickers[name].querySelector(`#${name}-value`).textContent = text;
    note.textContent = '';
    draw[name]();
    openPicker(null);
    pickers[name].querySelector('.picker-button').focus();
  };

  const drawList = (name, values, isDisabled) => {
    const list = document.createElement('div');
    list.className = `options options-${name}`;
    list.append(...values.map((value) => createOption(value, value === chosen[name], isDisabled(value), () => choose(name, value, value))));
    pickers[name].querySelector('.picker-panel').replaceChildren(list);
  };

  const drawCalendar = () => {
    const first = new Date(today.getFullYear(), today.getMonth() + monthsForward, 1);
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const panel = pickers.date.querySelector('.picker-panel');
    panel.innerHTML = '<div class="calendar-head"><button class="calendar-arrow" type="button" aria-label="Previous month">‹</button><p class="calendar-title" aria-live="polite"></p><button class="calendar-arrow" type="button" aria-label="Next month">›</button></div><div class="options options-date"></div>';
    panel.querySelector('.calendar-title').textContent = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    panel.querySelectorAll('.calendar-arrow').forEach((arrow, index) => {
      arrow.disabled = index === 0 ? monthsForward === 0 : monthsForward === MONTHS_AHEAD;
      arrow.addEventListener('click', () => {
        monthsForward += index === 0 ? -1 : 1;
        drawCalendar();
        const arrows = panel.querySelectorAll('.calendar-arrow');
        (arrows[index].disabled ? arrows[1 - index] : arrows[index]).focus({ preventScroll: true });
      });
    });

    const grid = panel.querySelector('.options');
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach((day) => grid.insertAdjacentHTML('beforeend', `<span class="calendar-weekday">${day}</span>`));

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(first.getFullYear(), first.getMonth(), day);
      const text = date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      const option = createOption(day, date.getTime() === chosen.date?.getTime(), isDayClosed(date), () => chooseDate(date, text));
      option.setAttribute('aria-label', text);
      if (day === 1) option.style.gridColumnStart = ((first.getDay() + 6) % 7) + 1;
      grid.append(option);
    }
  };

  const hours = Array.from({ length: LAST_BOOKING_HOUR - OPENING_HOUR + 1 }, (_, index) => `${OPENING_HOUR + index}:00`);
  const guests = Array.from({ length: MAX_GUESTS }, (_, index) => String(index + 1));
  const drawTime = () => drawList('time', hours, (value) => isHourGone(parseInt(value, 10)));
  const drawGuests = () => drawList('guests', guests, () => false);
  const draw = { date: drawCalendar, time: drawTime, guests: drawGuests };

  const chooseDate = (date, text) => {
    error.textContent = '';
    choose('date', date, text);
    if (isHourGone(parseInt(chosen.time, 10))) {
      chosen.time = hours.find((value) => !isHourGone(parseInt(value, 10)));
      pickers.time.querySelector('#time-value').textContent = chosen.time;
    }
    drawTime();
  };

  Object.values(draw).forEach((drawPanel) => drawPanel());

  Object.values(pickers).forEach((picker) => {
    picker.querySelector('.picker-button').addEventListener('click', () => openPicker(picker.classList.contains('is-open') ? null : picker));
    picker.addEventListener('focusout', (event) => { if (event.relatedTarget && !picker.contains(event.relatedTarget)) openPicker(null); });

    picker.addEventListener('keydown', (event) => {
      if (!picker.classList.contains('is-open')) return;
      if (event.key === 'Escape') {
        openPicker(null);
        picker.querySelector('.picker-button').focus();
        return;
      }
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const options = [...picker.querySelectorAll('.option:not(:disabled)')];
      const current = options.indexOf(document.activeElement);
      if (current < 0) {
        (options.find((option) => option.getAttribute('aria-pressed') === 'true') || options[0])?.focus();
        return;
      }
      const isVertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
      const ordered = step > 0 ? options.slice(current + 1) : options.slice(0, current).reverse();
      const next = isVertical ? ordered.find((option) => option.offsetLeft === options[current].offsetLeft) : ordered[0];
      next?.focus();
    });
  });

  document.addEventListener('pointerdown', (event) => { if (!event.target.closest('.picker')) openPicker(null); });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!chosen.date) {
      error.textContent = 'Please choose a date.';
      pickers.date.querySelector('.picker-button').focus();
      return;
    }
    note.textContent = 'Grazie! This is a demo, so nothing was sent.';
    note.classList.add('is-visible');
  });
}
