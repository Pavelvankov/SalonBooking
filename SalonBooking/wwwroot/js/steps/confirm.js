import { resetBookingState, state } from '../state.js';
import { createBooking } from '../api.js';
import { updateSummary } from '../components/summary.js';
import { escapeHtml } from '../lib/format.js';

const confirmTemplate = `
<div class="space-y-5">
  <div id="confirm-form-fields" class="space-y-5">
    <div class="grid grid-cols-2 gap-4">
      <label class="block">
        <span class="mb-1.5 block text-[13px] font-medium text-ink-muted">Ваше имя</span>
        <input id="client-name" type="text" placeholder="Введите имя" class="input h-auto w-full rounded-lg border border-line-strong bg-white px-4 py-2.5 text-[15px] text-ink-strong outline-none focus:border-ink-strong focus:outline-none" />
      </label>

      <label class="block">
        <span class="mb-1.5 block text-[13px] font-medium text-ink-muted">Номер телефона</span>
        <input id="client-phone" type="tel" placeholder="+7 (___) ___-__-__" class="input h-auto w-full rounded-lg border border-line-strong bg-white px-4 py-2.5 text-[15px] tabular-nums text-ink-strong outline-none focus:border-ink-strong focus:outline-none" />
      </label>
    </div>

    <label class="block">
      <span class="mb-1.5 block text-[13px] font-medium text-ink-muted">Напомнить о визите</span>
      <select id="client-notify" class="select h-auto w-full rounded-lg border border-line-strong bg-white px-4 py-2.5 text-[15px] text-ink-strong outline-none focus:border-ink-strong focus:outline-none">
        <option value="">За 2 часа до визита</option>
        <option value="">За 1 час до визита</option>
        <option value="">За 1 день</option>
        <option value="">Не напоминать</option>
      </select>
    </label>

    <label class="block">
      <span class="mb-1.5 block text-[13px] font-medium text-ink-muted">Комментарий мастеру</span>
      <textarea id="client-comment" rows="3" placeholder="Пожелания к стрижке или окрашиванию" class="textarea h-auto w-full resize-none rounded-lg border border-line-strong bg-white px-4 py-2.5 text-[15px] text-ink-strong outline-none focus:border-ink-strong focus:outline-none"></textarea>
    </label>

    <div id="temp-password-box" class="hidden space-y-3 rounded-xl border border-line-subtle bg-surface-subtle p-5">
      <div class="text-[15px] font-semibold text-ink-strong">
        Подтверждение по временному паролю
      </div>
      <p id="temp-password-hint" class="text-[13px] text-ink-muted">
        На указанный номер телефона отправлен разовый код подтверждения.
      </p>
      <div class="flex items-center gap-3">
        <input id="temp-password-input" type="text" maxlength="10" placeholder="Введите код из СМС" class="input h-auto w-full rounded-lg border border-line-strong bg-white px-4 py-2.5 text-[15px] tabular-nums text-ink-strong outline-none focus:border-ink-strong focus:outline-none" />
        <button id="temp-password-resend" type="button" disabled class="btn h-10 min-h-0 shrink-0 rounded-lg border border-line-strong bg-white px-4 text-[13px] font-medium text-ink-strong shadow-none disabled:opacity-35">
          Отправить ещё раз (<span id="temp-password-timer">0</span> с)
        </button>
      </div>
    </div>
  </div>

  <div id="booking-success-box" class="hidden space-y-3 rounded-xl border border-line-subtle bg-surface-subtle p-5">
    <div class="text-[18px] font-bold text-ink-strong">Вы записаны!</div>
    <p id="booking-success-text" class="text-[14px] text-ink-primary"></p>
    <button id="booking-new-btn" type="button" class="btn btn-primary h-auto min-h-0 rounded-lg px-5 py-2.5 text-[14px] font-semibold shadow-none">
      Записаться ещё
    </button>
  </div>
</div>
`;

let timerInterval = null;

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

export const confirmStep = {
  render(root, { navigate, showAlert }) {
    stopTimer();
    root.innerHTML = confirmTemplate;

    const formFields = root.querySelector('#confirm-form-fields');
    const successBox = root.querySelector('#booking-success-box');
    const notifySelect = root.querySelector('#client-notify');
    const phoneInput = root.querySelector('#client-phone');
    const tempBox = root.querySelector('#temp-password-box');
    const resendBtn = root.querySelector('#temp-password-resend');

    const countryCode = state.salonInfo?.defaultCountryCode || '+7';
    phoneInput.placeholder = `${countryCode} (___) ___-__-__`;

    const notificationList = state.salonInfo?.notificationTimeList;
    if (Array.isArray(notificationList) && notificationList.length > 0) {
      notifySelect.innerHTML = [
        ...notificationList.map(
          (item) => `<option value="${escapeHtml(item.notificationTime)}">${escapeHtml(item.caption)}</option>`,
        ),
        '<option value="">Не напоминать</option>',
      ].join('');
    }

    if (state.bookingCreated) {
      formFields.classList.add('hidden');
      successBox.classList.remove('hidden');
      root.querySelector('#booking-success-text').textContent =
        state.createdMessage || 'Запись успешно создана в CRM «Малахит».';
    }

    if (state.tempPasswordRequired) {
      tempBox.classList.remove('hidden');
    }

    root.querySelector('#booking-new-btn').addEventListener('click', () => {
      resetBookingState();
      navigate('mode');
    });

    resendBtn.addEventListener('click', async () => {
      root.querySelector('#temp-password-input').value = '';
      state.tempPasswordExpired = false;
      await confirmStep.submitBooking(root, { navigate, showAlert, skipTempPassword: true });
    });
  },

  async submitBooking(root, { showAlert, setCtaLoading, skipTempPassword = false }) {
    const clientName = root.querySelector('#client-name').value.trim();
    const phoneRaw = root.querySelector('#client-phone').value.trim();
    const notificationTime = root.querySelector('#client-notify').value || null;
    const comments = root.querySelector('#client-comment').value.trim();
    const tempInput = root.querySelector('#temp-password-input');
    const tempPassword = skipTempPassword ? '' : tempInput.value.trim();

    if (!clientName) {
      showAlert('Пожалуйста, введите ваше имя', 'warning');
      return;
    }

    if (!phoneRaw) {
      showAlert('Пожалуйста, введите номер телефона', 'warning');
      return;
    }

    if (state.tempPasswordRequired && !skipTempPassword && !tempPassword) {
      showAlert('Введите временный пароль из сообщения', 'warning');
      tempInput.focus();
      return;
    }

    const schedulerKey = state.salonInfo?.schedulerKey ?? 1;
    const resourceKey = state.selectedMasterType === 'master' ? state.selectedResourceKey : null;
    const professionKey = state.selectedMasterType === 'any' ? state.selectedProfessionKey : null;
    const startIso = `${state.selectedDateId}T${state.selectedTime}:00`;

    setCtaLoading?.(true, 'Отправляем запись…');
    const response = await createBooking({
      schedulerKey,
      professionKey,
      resourceKey,
      start: startIso,
      serviceKeys: state.selectedServiceIds,
      comments,
      notificationTime,
      clientName,
      phoneRaw,
      defaultCountryCode: state.salonInfo?.defaultCountryCode || '+7',
      temporaryPassword: tempPassword || null,
    });
    setCtaLoading?.(false);

    if (!response.ok) {
      showAlert(response.message, 'error');
      return;
    }

    const result = response.data;
    if (!result) {
      showAlert('Не удалось получить ответ от сервера', 'error');
      return;
    }

    if (result.warning) {
      if (result.warningCode === 1) {
        stopTimer();
        state.tempPasswordExpired = true;
        const resendBtn = root.querySelector('#temp-password-resend');
        resendBtn.disabled = false;
        resendBtn.textContent = 'Отправить ещё раз';
      } else if (result.warningCode === 2) {
        tempInput.focus();
      }
      showAlert(result.warning, 'warning');
      return;
    }

    if (result.requiresTemporaryPassword && result.temporaryPassword) {
      state.tempPasswordRequired = true;
      state.tempPasswordLifetime = result.temporaryPassword.lifetime || 180;
      const tempBox = root.querySelector('#temp-password-box');
      const resendBtn = root.querySelector('#temp-password-resend');
      const timerSpan = root.querySelector('#temp-password-timer');

      tempBox.classList.remove('hidden');
      tempInput.focus();

      let seconds = state.tempPasswordLifetime;
      resendBtn.disabled = true;
      resendBtn.innerHTML = `Отправить ещё раз (<span id="temp-password-timer">${seconds}</span> с)`;

      stopTimer();
      timerInterval = setInterval(() => {
        seconds -= 1;
        const currentTimer = root.querySelector('#temp-password-timer');
        if (seconds <= 0) {
          stopTimer();
          resendBtn.disabled = false;
          resendBtn.textContent = 'Отправить ещё раз';
        } else if (currentTimer) {
          currentTimer.textContent = String(seconds);
        }
      }, 1000);

      showAlert(result.message || 'Введите временный пароль из сообщения', 'warning');
      return;
    }

    if (result.created) {
      stopTimer();
      state.bookingCreated = true;
      state.createdMessage = result.message || 'Запись успешно создана в расписании CRM «Малахит»';
      root.querySelector('#confirm-form-fields').classList.add('hidden');
      root.querySelector('#booking-success-box').classList.remove('hidden');
      root.querySelector('#booking-success-text').textContent = state.createdMessage;
      updateSummary();
      showAlert(state.createdMessage, 'success');
    }
  },

  async onContinue(context) {
    const root = document.getElementById('step-content');
    await confirmStep.submitBooking(root, context);
  },
};
