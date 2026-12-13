/* All Clear landing page interactions.
 * Set FORM_ENDPOINT below only after a real receiving endpoint is configured.
 */
const FORM_ENDPOINT = '';

const currentYear = document.getElementById('currentYear');
if (currentYear) {
  currentYear.textContent = String(new Date().getFullYear());
}

const hamburger = document.getElementById('hamburger');
const menuModal = document.getElementById('menuModal');
const menuClose = document.getElementById('menuClose');
const contactForm = document.getElementById('contactForm');

let previouslyFocusedElement = null;

function openMenu() {
  if (!menuModal || !hamburger) return;

  previouslyFocusedElement = document.activeElement;
  menuModal.classList.add('active');
  menuModal.setAttribute('aria-hidden', 'false');
  hamburger.setAttribute('aria-expanded', 'true');
  document.body.classList.add('menu-open');

  if (menuClose) menuClose.focus();
}

function closeMenu(restoreFocus = true) {
  if (!menuModal || !hamburger) return;

  const wasOpen = menuModal.classList.contains('active');
  menuModal.classList.remove('active');
  menuModal.setAttribute('aria-hidden', 'true');
  hamburger.setAttribute('aria-expanded', 'false');
  document.body.classList.remove('menu-open');

  if (wasOpen && restoreFocus) {
    const focusTarget = previouslyFocusedElement || hamburger;
    if (typeof focusTarget.focus === 'function') focusTarget.focus();
  }
}

if (hamburger) hamburger.addEventListener('click', openMenu);
if (menuClose) menuClose.addEventListener('click', () => closeMenu());

if (menuModal) {
  menuModal.addEventListener('click', (event) => {
    if (event.target === menuModal) closeMenu();
  });

  menuModal.querySelectorAll('[data-close-menu]').forEach((link) => {
    link.addEventListener('click', () => closeMenu());
  });
}

document.addEventListener('keydown', (event) => {
  if (!menuModal || !menuModal.classList.contains('active')) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    closeMenu();
    return;
  }

  if (event.key === 'Tab') {
    const focusableElements = Array.from(
      menuModal.querySelectorAll('a[href], button:not([disabled])')
    );
    if (focusableElements.length === 0) return;

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];

    if (!focusableElements.includes(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
      return;
    }

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

function openChat(event) {
  event.preventDefault();
  window.alert('Здесь будет открываться чат (Telegram / WhatsApp / JivoSite)');
}

document.querySelectorAll('[data-action="chat"]').forEach((link) => {
  link.addEventListener('click', openChat);
});

const nameInput = document.getElementById('nameInput');
const phoneInput = document.getElementById('phoneInput');
const emailInput = document.getElementById('emailInput');
const submitButton = document.getElementById('submitBtn');
const honeypot = document.getElementById('website');

function updateContactFieldValidity() {
  if (nameInput) {
    const nameIsLongEnough = nameInput.value.trim().length >= 2;
    nameInput.setCustomValidity(
      nameInput.value && !nameIsLongEnough
        ? 'Введите имя (не менее двух символов).'
        : ''
    );
  }

  if (phoneInput) {
    const phoneDigits = phoneInput.value.replace(/\D/g, '');
    const phoneIsValid = phoneDigits.length >= 10 && phoneDigits.length <= 15;
    phoneInput.setCustomValidity(
      phoneInput.value && !phoneIsValid
        ? 'Введите корректный номер телефона.'
        : ''
    );
  }

  if (emailInput) {
    emailInput.setCustomValidity(
      emailInput.value.trim() && emailInput.validity.typeMismatch
        ? 'Введите корректный email.'
        : ''
    );
  }
}

function checkForm() {
  if (!contactForm || !submitButton || !nameInput || !phoneInput || !emailInput) return false;

  updateContactFieldValidity();
  const nameIsValid = nameInput.value.trim().length >= 2;
  const phoneDigits = phoneInput.value.replace(/\D/g, '');
  const phoneIsValid = phoneDigits.length >= 10 && phoneDigits.length <= 15;
  const emailIsValid = emailInput.value.trim() === '' || !emailInput.validity.typeMismatch;
  const isSpam = Boolean(honeypot && honeypot.value.trim() !== '');

  submitButton.disabled = !(nameIsValid && phoneIsValid && emailIsValid) || isSpam;
  return nameIsValid && phoneIsValid && emailIsValid && !isSpam;
}

if (phoneInput) {
  phoneInput.addEventListener('input', () => {
    phoneInput.value = phoneInput.value.replace(/[^\d+\-()\s]/g, '').replace(/\s{2,}/g, ' ');
    checkForm();
  });
}

[nameInput, emailInput, honeypot].forEach((field) => {
  if (field) field.addEventListener('input', checkForm);
});

if (contactForm) {
  contactForm.querySelectorAll('input').forEach((input) => {
    input.addEventListener('invalid', () => {
      updateContactFieldValidity();
      if (input.validity.valueMissing) {
        input.setCustomValidity('Пожалуйста, заполните это поле.');
      } else if (input === phoneInput && input.validationMessage === '') {
        input.setCustomValidity('Введите корректный номер телефона.');
      }
    });
  });

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    if (honeypot && honeypot.value.trim() !== '') return;

    if (!checkForm()) {
      contactForm.reportValidity();
      return;
    }

    if (!FORM_ENDPOINT.trim()) {
      window.alert('Форма пока не подключена к обработчику. Данные не отправлены.');
      return;
    }

    let endpoint;
    try {
      endpoint = new URL(FORM_ENDPOINT, window.location.href);
    } catch (error) {
      window.alert('Адрес обработчика формы указан некорректно.');
      return;
    }

    const isSameOrigin = endpoint.origin === window.location.origin;
    if (endpoint.protocol !== 'https:' && !isSameOrigin) {
      window.alert('Для отправки данных используйте HTTPS-адрес обработчика.');
      return;
    }

    const originalButtonText = submitButton.textContent;
    submitButton.disabled = true;
    submitButton.textContent = 'Отправка...';

    try {
      const response = await fetch(endpoint.href, {
        method: 'POST',
        body: new FormData(contactForm),
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer'
      });

      if (!response.ok) {
        throw new Error(`Form handler returned HTTP ${response.status}`);
      }

      contactForm.reset();
      submitButton.textContent = 'Отправлено';
      checkForm();
      window.setTimeout(() => {
        submitButton.textContent = originalButtonText;
        checkForm();
      }, 3000);
    } catch (error) {
      submitButton.textContent = originalButtonText;
      checkForm();
      window.alert('Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.');
    }
  });
}

checkForm();

/* Highlight cards while scrolling on browsers that support IntersectionObserver. */
if (typeof window.IntersectionObserver === 'function') {
  const cards = document.querySelectorAll('.card');
  const observer = new window.IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle('in-view', entry.isIntersecting);
    });
  }, {
    root: null,
    rootMargin: '-10% 0px -10% 0px',
    threshold: 0.1
  });

  cards.forEach((card) => observer.observe(card));
}
