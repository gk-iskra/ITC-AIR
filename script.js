const notice = document.querySelector('.cookies');
const noticeKey = 'itc-air-notice-closed';

try {
  notice.hidden = localStorage.getItem(noticeKey) === 'yes';
} catch {
  // Storage may be disabled in a private window.
}

notice.querySelector('.dismiss').addEventListener('click', () => {
  notice.hidden = true;
  try {
    localStorage.setItem(noticeKey, 'yes');
  } catch {
    // The notice stays closed until this page is reloaded.
  }
});

const details = {
  cookies: {
    title: 'Использование файлов cookie',
    text: 'Страница запоминает закрытие уведомления в локальном хранилище браузера. Чтобы увидеть его снова, очистите данные сайта в настройках браузера.'
  },
  privacy: {
    title: 'Обработка персональных данных',
    text: 'Контактные данные из заявки нужны для обратной связи. При отправке через сайт заявка сохраняется на сервере. В почтовом приложении вы можете проверить данные перед отправкой письма.'
  }
};

const dialog = document.querySelector('[aria-labelledby="details-title"]');
document.querySelectorAll('[data-details]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    const info = details[link.dataset.details];
    dialog.querySelector('h2').textContent = info.title;
    dialog.querySelector('p').textContent = info.text;
    dialog.showModal();
  });
});
document.querySelectorAll('dialog').forEach(modal => {
  modal.querySelector('.dismiss').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target !== modal) return;
    const box = modal.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) modal.close();
  });
});

const form = document.querySelector('form');
const statusMessage = form.querySelector('output');
let solution = '';

// Native smooth scrolling has a browser-defined duration.
let scrollFrame;
document.querySelectorAll('a[href="#top"], a[href="#request"]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    cancelAnimationFrame(scrollFrame);
    const duration = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--duration')) * 1000;
    if (!duration) return;

    event.preventDefault();
    const target = document.querySelector(link.hash);
    const start = window.scrollY;
    const distance = target.getBoundingClientRect().top;
    const startTime = performance.now();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.focus({ preventScroll: true });

    function scrollStep(now) {
      const progress = Math.min(1, Math.max(0, (now - startTime) / duration));
      const eased = progress * progress * (3 - 2 * progress);
      window.scrollTo(0, start + distance * eased);
      if (progress < 1) scrollFrame = requestAnimationFrame(scrollStep);
    }

    scrollFrame = requestAnimationFrame(scrollStep);
  });
});

document.querySelectorAll('.catalog a').forEach(card => {
  card.addEventListener('click', () => {
    solution = card.textContent.trim();
    statusMessage.textContent = 'Тема заявки — ' + solution;
  });
});

const { name: fullName, phone, email, consent } = form.elements;
const submit = form.querySelector('[type="submit"]');
const error = form.querySelector('.form-error');
const confirmation = document.querySelector('.confirmation');
const fields = [fullName, phone, email, consent];
const checkMessage = 'Пожалуйста, проверьте правильность заполненных полей. Обязательные поля отмечены *';
const phoneTemplate = '+7 (999) 999 99 99';

function showMask(input, remaining) {
  const mask = input.parentElement.querySelector('.mask');
  mask.firstElementChild.textContent = input.value;
  mask.lastChild.textContent = remaining;
}

function formatPhone() {
  const raw = phone.value;
  let digits = raw.replace(/\D/g, '');
  const hasPrefix = raw.startsWith('+7') || (/^[78]/.test(digits) && digits.length !== 10);
  if (hasPrefix) digits = digits.slice(1);
  digits = digits.slice(0, 10);

  let value = hasPrefix || digits ? '+7 (' : '';
  for (let i = 0; i < digits.length; i++) {
    if (i === 3) value += ') ';
    if (i === 6 || i === 8) value += ' ';
    value += digits[i];
  }

  if (value !== raw) {
    const right = raw.slice(phone.selectionStart).replace(/\D/g, '').length;
    phone.value = value;
    let caret = value.length;
    for (let left = right; left && caret > 4; caret--) {
      if (/\d/.test(value[caret - 1])) left--;
    }
    phone.setSelectionRange(caret, caret);
  }
  showMask(phone, phoneTemplate.slice(value.length));
}

// Delete a digit together with the adjacent formatting characters.
phone.addEventListener('beforeinput', event => {
  if (phone.selectionStart !== phone.selectionEnd || !phone.value) return;
  let start = phone.selectionStart;
  let end = start;
  if (event.inputType === 'deleteContentBackward') {
    while (start > 4 && /\D/.test(phone.value[start - 1])) start--;
    start = start <= 5 ? 0 : start - 1;
  } else if (event.inputType === 'deleteContentForward') {
    while (end < phone.value.length && /\D/.test(phone.value[end])) end++;
    end++;
  } else return;
  phone.setSelectionRange(start, end);
});

function updateEmailMask() {
  const suffix = '@mail.ru';
  const at = email.value.indexOf('@');
  let hint = '';
  if (!email.value) hint = 'example@mail.ru';
  else if (at === -1) hint = suffix;
  else if (suffix.startsWith(email.value.slice(at))) hint = suffix.slice(email.value.length - at);
  showMask(email, hint);
}

phone.addEventListener('focus', formatPhone);
phone.addEventListener('input', formatPhone);
email.addEventListener('focus', updateEmailMask);
email.addEventListener('input', updateEmailMask);

function validate(field) {
  let message = '';
  if (field === fullName && !field.validity.valid) {
    message = 'Укажите имя буквами, без цифр и специальных символов.';
  } else if (field === phone && !field.validity.valid) {
    message = 'Введите номер полностью в формате +7 (999) 999 99 99.';
  } else if (field === email && !field.validity.valid) {
    message = 'Укажите электронную почту в формате example@mail.ru.';
  } else if (field === consent && !consent.checked) {
    message = 'Подтвердите согласие на обработку данных.';
  }
  field.setAttribute('aria-invalid', String(Boolean(message)));
  field.title = message;
  return !message;
}

for (const field of fields) {
  field.addEventListener('blur', () => {
    if (field !== consent && field.value) validate(field);
  });
  field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true' || field === fullName || field === consent) validate(field);
    if (!form.querySelector('[aria-invalid="true"]')) error.textContent = '';
  });
}

function openDraft(data) {
  const body = [
    'Прошу связаться со мной по вопросу «' + data.subject + '».',
    'Имя: ' + data.name,
    'Телефон: ' + data.phone,
    'Почта: ' + data.email,
    data.company && 'Компания: ' + data.company
  ].filter(Boolean).join('\r\n');
  statusMessage.textContent = 'Завершите отправку в почтовом приложении. Если оно не открылось, напишите на info@gkiskra.ru.';
  location.href = 'mailto:info@gkiskra.ru?subject=' + encodeURIComponent(data.subject) + '&body=' + encodeURIComponent(body);
}

confirmation.addEventListener('close', () => {
  form.reset();
  submit.disabled = false;
  submit.focus({ preventScroll: true });
  fields.forEach(field => field.removeAttribute('aria-invalid'));
  solution = '';
  statusMessage.textContent = '';
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  formatPhone();
  const invalid = fields.filter(field => !validate(field));
  if (invalid.length) {
    error.textContent = checkMessage;
    invalid[0].focus();
    return;
  }

  error.textContent = '';
  const data = Object.fromEntries(new FormData(form));
  data.name = data.name.trim();
  data.company = data.company.trim();
  data.subject = solution || 'Системы кондиционирования воздуха';
  if (location.protocol === 'file:') return openDraft(data);

  const inputs = form.querySelectorAll('input, button');
  inputs.forEach(input => input.disabled = true);
  form.setAttribute('aria-busy', 'true');
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(15000)
    });
    if (response.status === 404 || response.status === 405) return openDraft(data);
    if (!response.ok || !(await response.json()).accepted) throw new Error('Request not accepted');
    confirmation.showModal();
  } catch {
    error.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз или напишите на info@gkiskra.ru.';
  } finally {
    form.removeAttribute('aria-busy');
    inputs.forEach(input => input.disabled = input === submit && confirmation.open);
  }
});
