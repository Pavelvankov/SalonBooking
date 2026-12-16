import { state } from '../state.js';
import { fetchSchedule } from '../api.js';
import { updateSummary } from '../components/summary.js';
import { escapeHtml } from '../lib/format.js';

const datetimeTemplate = `
<div class="space-y-6">
  <div class="flex items-center justify-between">
    <button id="switch-master-btn" type="button" class="btn h-auto min-h-0 gap-2.5 rounded-lg border border-line-subtle bg-white py-1.5 pl-1.5 pr-4 text-[14px] font-medium text-ink-strong shadow-none hover:border-line-strong hover:bg-surface-subtle">
      <span id="datetime-master-avatar" class="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-strong text-[11px] font-semibold text-accent">
        ЛС
      </span>
      <span id="datetime-master-name">Специалист</span>
    </button>

    <span id="calendar-month" class="text-[13px] font-medium text-ink-muted"></span>
  </div>

  <div>
    <div class="mb-3 flex items-center justify-between">
      <h2 class="text-[15px] font-semibold text-ink-strong">Выберите дату</h2>
      <div class="flex items-center gap-1.5">
        <button id="dates-prev" type="button" aria-label="Предыдущие даты" class="btn h-7 min-h-0 rounded-lg border border-line-subtle bg-white px-3 text-[12px] font-medium text-ink-primary shadow-none hover:border-ink-strong hover:text-ink-strong disabled:pointer-events-none disabled:opacity-35">
          Пред.
        </button>
        <button id="dates-next" type="button" aria-label="Следующие даты" class="btn h-7 min-h-0 rounded-lg border border-line-subtle bg-white px-3 text-[12px] font-medium text-ink-primary shadow-none hover:border-ink-strong hover:text-ink-strong disabled:pointer-events-none disabled:opacity-35">
          След.
        </button>
      </div>
    </div>

    <div id="dates-strip" class="grid grid-cols-7 gap-2"></div>
  </div>

  <div>
    <div class="mb-3 flex items-center justify-between gap-4">
      <h2 class="text-[15px] font-semibold text-ink-strong">Выберите время</h2>
      <div id="period-filters" class="flex gap-1.5 text-[13px]">
        <button type="button" data-period="all" class="btn h-7 min-h-0 rounded-lg border border-line-subtle bg-white px-3 text-[13px] font-medium text-ink-muted shadow-none hover:border-line-strong data-[selected=true]:border-ink-strong data-[selected=true]:bg-ink-strong data-[selected=true]:text-white">
          Все
        </button>
        <button type="button" data-period="morning" class="btn h-7 min-h-0 rounded-lg border border-line-subtle bg-white px-3 text-[13px] font-medium text-ink-muted shadow-none hover:border-line-strong data-[selected=true]:border-ink-strong data-[selected=true]:bg-ink-strong data-[selected=true]:text-white">
          Утро
        </button>
        <button type="button" data-period="day" class="btn h-7 min-h-0 rounded-lg border border-line-subtle bg-white px-3 text-[13px] font-medium text-ink-muted shadow-none hover:border-line-strong data-[selected=true]:border-ink-strong data-[selected=true]:bg-ink-strong data-[selected=true]:text-white">
          День
        </button>
        <button type="button" data-period="evening" class="btn h-7 min-h-0 rounded-lg border border-line-subtle bg-white px-3 text-[13px] font-medium text-ink-muted shadow-none hover:border-line-strong data-[selected=true]:border-ink-strong data-[selected=true]:bg-ink-strong data-[selected=true]:text-white">
          Вечер
        </button>
      </div>
    </div>

    <div id="time-slots" class="space-y-2"></div>
  </div>
</div>
`;

const weekdayShort = new Intl.DateTimeFormat('ru-RU', { weekday: 'short' });
const monthShort = new Intl.DateTimeFormat('ru-RU', { month: 'short' });
const monthLong = new Intl.DateTimeFormat('ru-RU', { month: 'long' });
const dayFull = new Intl.DateTimeFormat('ru-RU', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

function toIsoDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

// Интервалы времени суток по документации Малахита: 06:00-12:00 утро, 12:00-18:00 день, 18:00-23:59:59 вечер
function getSlotPeriod(timeString) {
  if (timeString >= '06:00:00' && timeString < '12:00:00') return 'morning';
  if (timeString >= '12:00:00' && timeString < '18:00:00') return 'day';
  if (timeString >= '18:00:00' && timeString <= '23:59:59') return 'evening';
  return 'night';
}

function buildCalendarDays(scheduleDays) {
  const map = new Map();
  for (const day of scheduleDays) {
    if (day.timeSlots && day.timeSlots.length > 0) {
      map.set(day.date, day.timeSlots);
    }
  }

  let startDate = new Date();
  startDate.setHours(0, 0, 0, 0);

  if (scheduleDays.length > 0) {
    const [y, m, d] = scheduleDays[0].date.split('-').map(Number);
    startDate = new Date(y, m - 1, d);
  }

  let totalDays = 14;
  if (scheduleDays.length > 0) {
    const lastIso = scheduleDays[scheduleDays.length - 1].date;
    const [ly, lm, ld] = lastIso.split('-').map(Number);
    const lastDate = new Date(ly, lm - 1, ld);
    const diff = Math.round((lastDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
    if (diff > totalDays) {
      totalDays = Math.min(diff, 28);
    }
  }

  const days = [];
  for (let i = 0; i < totalDays; i++) {
    const current = new Date(startDate);
    current.setDate(startDate.getDate() + i);
    const id = toIsoDate(current);
    const slots = map.get(id) || [];

    days.push({
      id,
      dow: weekdayShort.format(current),
      day: String(current.getDate()),
      month: monthShort.format(current),
      monthFull: `${capitalize(monthLong.format(current))} ${current.getFullYear()}`,
      full: dayFull.format(current),
      available: slots.length > 0,
      slots,
    });
  }

  return days;
}

export const datetimeStep = {
  async render(root, { navigate, showAlert }) {
    root.innerHTML = datetimeTemplate;

    const schedulerKey = state.salonInfo?.schedulerKey ?? 1;
    const resourceKey = state.selectedMasterType === 'master' ? state.selectedResourceKey : null;
    const professionKey = state.selectedMasterType === 'any' ? state.selectedProfessionKey : null;

    const masterAvatar = root.querySelector('#datetime-master-avatar');
    const masterName = root.querySelector('#datetime-master-name');
    const calendarMonth = root.querySelector('#calendar-month');
    const datesStrip = root.querySelector('#dates-strip');
    const prevButton = root.querySelector('#dates-prev');
    const nextButton = root.querySelector('#dates-next');
    const periodFilters = root.querySelector('#period-filters');
    const timeSlotsRoot = root.querySelector('#time-slots');

    masterName.textContent = state.selectedMasterName || 'Специалист';
    masterAvatar.textContent = state.selectedMasterInitials || 'ЛС';
    timeSlotsRoot.innerHTML =
      '<div class="rounded-lg border border-line-subtle bg-white px-4 py-3 text-[14px] text-ink-muted">Загрузка свободных окон…</div>';

    root.querySelector('#switch-master-btn').addEventListener('click', () => {
      navigate('specialist');
    });

    const response = await fetchSchedule(
      schedulerKey,
      resourceKey,
      professionKey,
      state.selectedServiceIds,
    );

    if (!response.ok) {
      timeSlotsRoot.innerHTML =
        '<div class="rounded-lg border border-line-subtle bg-white px-4 py-3 text-[14px] text-ink-muted">Не удалось загрузить расписание</div>';
      showAlert(response.message, 'error');
      return;
    }

    if (response.warning) {
      showAlert(response.warning, 'warning');
      return;
    }

    state.scheduleDays = response.data?.schedule || [];
    state.calendarDays = buildCalendarDays(state.scheduleDays);

    const firstAvailable = state.calendarDays.find((d) => d.available);
    const currentDayValid = state.calendarDays.some(
      (d) => d.id === state.selectedDateId && d.available,
    );

    if (!currentDayValid) {
      state.selectedDateId = firstAvailable ? firstAvailable.id : '';
      state.dateOffset = 0;
    }

    function renderDate(date) {
      if (!date.available) {
        return `
          <div class="flex select-none flex-col items-center justify-center rounded-lg border border-line-subtle bg-surface-subtle px-2 py-3 text-ink-muted/45">
            <span class="text-[12px]">${escapeHtml(date.dow)}</span>
            <span class="my-0.5 text-[18px] font-semibold tabular-nums">${escapeHtml(date.day)}</span>
            <span class="text-[11px]">${escapeHtml(date.month)}</span>
          </div>
        `;
      }

      const selectedAttribute = date.id === state.selectedDateId ? 'data-selected="true"' : '';
      return `
        <button type="button" data-date-id="${date.id}" ${selectedAttribute} aria-label="${escapeHtml(date.full)}" class="flex flex-col items-center justify-center rounded-lg border border-line-subtle bg-white px-2 py-3 text-ink-strong hover:border-ink-strong hover:bg-surface-subtle data-[selected=true]:border-ink-strong data-[selected=true]:bg-ink-strong data-[selected=true]:text-white">
          <span class="text-[12px] text-ink-muted data-[selected=true]:text-white/70">${escapeHtml(date.dow)}</span>
          <span class="my-0.5 text-[18px] font-semibold tabular-nums data-[selected=true]:text-white">${escapeHtml(date.day)}</span>
          <span class="text-[11px] text-ink-muted data-[selected=true]:text-white/75">${escapeHtml(date.month)}</span>
        </button>
      `;
    }

    function syncDates() {
      const visibleDates = state.calendarDays.slice(state.dateOffset, state.dateOffset + 7);
      calendarMonth.textContent = visibleDates[0]?.monthFull ?? '';
      prevButton.disabled = state.dateOffset === 0;
      nextButton.disabled = state.dateOffset + 7 >= state.calendarDays.length;
      datesStrip.innerHTML = visibleDates.map(renderDate).join('');
    }

    function syncPeriods() {
      periodFilters.querySelectorAll('[data-period]').forEach((button) => {
        if (button.dataset.period === state.periodFilter) {
          button.dataset.selected = 'true';
        } else {
          delete button.dataset.selected;
        }
      });
    }

    function syncSlots() {
      const day = state.calendarDays.find((d) => d.id === state.selectedDateId);
      const allSlots = day?.slots ?? [];

      const visibleSlots =
        state.periodFilter === 'all'
          ? allSlots
          : allSlots.filter((slot) => getSlotPeriod(slot.start) === state.periodFilter);

      if (visibleSlots.length === 0) {
        state.selectedTime = '';
        timeSlotsRoot.innerHTML =
          '<div class="rounded-lg border border-line-subtle bg-white px-4 py-3 text-[14px] text-ink-muted">Свободных окон нет</div>';
        updateSummary();
        return;
      }

      const shortTimes = visibleSlots.map((slot) => slot.start.slice(0, 5));
      if (!shortTimes.includes(state.selectedTime)) {
        state.selectedTime = shortTimes[0];
      }

      timeSlotsRoot.innerHTML = shortTimes
        .map((timeText) => {
          const selectedAttribute = timeText === state.selectedTime ? 'data-selected="true"' : '';
          return `
            <button type="button" data-slot="${timeText}" ${selectedAttribute} class="flex w-full items-center justify-between rounded-lg border border-line-subtle bg-white px-4 py-3 text-left text-[15px] font-medium tabular-nums text-ink-primary hover:border-line-strong hover:bg-surface-subtle data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft data-[selected=true]:text-ink-strong">
              <span>${timeText}</span>
            </button>
          `;
        })
        .join('');

      updateSummary();
    }

    prevButton.addEventListener('click', () => {
      state.dateOffset = Math.max(0, state.dateOffset - 7);
      syncDates();
    });

    nextButton.addEventListener('click', () => {
      state.dateOffset = Math.max(0, Math.min(state.calendarDays.length - 7, state.dateOffset + 7));
      syncDates();
    });

    datesStrip.addEventListener('click', (event) => {
      const button = event.target.closest('[data-date-id]');
      if (!button) return;

      state.selectedDateId = button.dataset.dateId;
      syncDates();
      syncSlots();
    });

    periodFilters.addEventListener('click', (event) => {
      const button = event.target.closest('[data-period]');
      if (!button) return;

      state.periodFilter = button.dataset.period;
      syncPeriods();
      syncSlots();
    });

    timeSlotsRoot.addEventListener('click', (event) => {
      const button = event.target.closest('[data-slot]');
      if (!button) return;

      state.selectedTime = button.dataset.slot;
      syncSlots();
    });

    syncDates();
    syncPeriods();
    syncSlots();
  },

  onContinue({ navigate, showAlert }) {
    if (!state.selectedDateId || !state.selectedTime) {
      showAlert('Выберите дату и свободное время визита', 'warning');
      return;
    }
    navigate('confirm');
  },
};
