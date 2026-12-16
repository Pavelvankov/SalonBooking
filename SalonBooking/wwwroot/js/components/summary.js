import { state } from '../state.js';
import { stepConfig } from '../steps-config.js';
import { refreshIcons } from '../lib/icons.js';
import { escapeHtml, formatDuration, formatPriceRange, formatRub } from '../lib/format.js';

const summaryTemplate = `
<div class="rounded-xl border border-line-subtle bg-surface-subtle p-5">
  <div>
    <div class="flex items-start gap-3 border-b border-line-subtle pb-4">
      <img id="summary-branch-photo" src="/salon.jpg" alt="Салон «Малахит»" class="h-12 w-12 shrink-0 rounded-lg object-cover" />
      <div class="min-w-0">
        <div id="summary-branch-name" class="text-[15px] font-semibold leading-snug text-ink-strong">
          Малахит Студия
        </div>
        <div id="summary-branch-address" class="mt-0.5 truncate text-[13px] text-ink-muted">
          Загрузка адреса…
        </div>
        <div id="summary-branch-fame" class="mt-1 hidden items-center gap-1.5 text-[12px] tabular-nums">
          <span class="inline-flex items-center gap-1 font-semibold text-ink-strong">
            <i data-lucide="star" class="h-3.5 w-3.5 fill-accent text-accent"></i>
            <span id="summary-branch-rating"></span>
          </span>
          <span id="summary-branch-reviews" class="text-ink-muted"></span>
        </div>
      </div>
    </div>

    <div id="summary-datetime" class="hidden space-y-2 border-b border-line-subtle py-4 text-[14px]">
      <div class="flex items-center gap-2.5 text-ink-strong">
        <i data-lucide="calendar" class="h-4 w-4 shrink-0 text-ink-muted"></i>
        <span id="summary-date" class="font-medium"></span>
      </div>
      <div class="flex items-center gap-2.5 tabular-nums text-ink-primary">
        <i data-lucide="clock" class="h-4 w-4 shrink-0 text-ink-muted"></i>
        <span id="summary-time"></span>
      </div>
    </div>

    <div id="summary-items" class="space-y-3 border-b border-line-subtle py-4"></div>

    <div class="flex items-baseline justify-between pt-4">
      <span class="text-[14px] font-medium text-ink-muted">Всего к оплате</span>
      <span id="summary-total" class="text-[20px] font-bold tracking-tight tabular-nums text-ink-strong">0 ₽</span>
    </div>
  </div>

  <div class="mt-5">
    <button id="summary-cta" type="button" class="btn btn-primary h-auto min-h-0 w-full rounded-lg px-5 py-3 text-[15px] font-semibold shadow-none">
      <span id="summary-cta-label">Продолжить</span>
    </button>
  </div>
</div>
`;

let summaryRoot = null;

export function initSummary(root) {
  summaryRoot = root;
  summaryRoot.innerHTML = summaryTemplate;
  refreshIcons(summaryRoot);
}

function getAllLoadedServices() {
  const map = new Map();
  for (const category of state.serviceCategories) {
    for (const service of category.services || []) {
      map.set(service.key, service);
    }
  }
  return map;
}

function getAdjustedService(service) {
  const adjustments =
    state.selectedMasterType === 'any'
      ? state.anyEmployeeServices
      : state.selectedMasterServices;

  if (adjustments && adjustments.length > 0) {
    const match = adjustments.find((item) => item.key === service.key);
    if (match) {
      return {
        ...service,
        price: match.price ?? service.price,
        priceMax: match.priceMax ?? service.priceMax,
        serviceTime: match.serviceTime ?? service.serviceTime,
      };
    }
  }
  return service;
}

function formatSelectedDateFull(isoDate) {
  if (!isoDate) return 'Дата не выбрана';

  const dayInfo = state.calendarDays.find((d) => d.id === isoDate);
  if (dayInfo) return dayInfo.full;

  const [year, month, day] = isoDate.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(dateObj);
}

export function updateSummary() {
  if (!summaryRoot) return;

  if (state.salonInfo) {
    summaryRoot.querySelector('#summary-branch-name').textContent = state.salonInfo.branchName;
    summaryRoot.querySelector('#summary-branch-address').textContent =
      state.salonInfo.addressInfo || 'Адрес не указан';

    const photo = summaryRoot.querySelector('#summary-branch-photo');
    if (state.salonInfo.hasBranchPhoto) {
      photo.src = `/api/v1/salon/branch-photo/${state.salonInfo.branchKey}`;
      photo.onerror = () => {
        photo.onerror = null;
        photo.src = '/salon.jpg';
      };
    } else {
      photo.src = '/salon.jpg';
    }

    const fameBlock = summaryRoot.querySelector('#summary-branch-fame');
    if (state.salonInfo.rating !== null && state.salonInfo.rating !== undefined) {
      fameBlock.classList.remove('hidden');
      fameBlock.classList.add('flex');
      summaryRoot.querySelector('#summary-branch-rating').textContent =
        Number(state.salonInfo.rating).toFixed(1).replace('.', ',');
      summaryRoot.querySelector('#summary-branch-reviews').textContent =
        `(${state.salonInfo.reviewCount ?? 0} отз.)`;
    } else {
      fameBlock.classList.add('hidden');
      fameBlock.classList.remove('flex');
    }
  }

  const dateTimeBlock = summaryRoot.querySelector('#summary-datetime');
  const showDateTime = state.step === 'datetime' || state.step === 'confirm';
  dateTimeBlock.classList.toggle('hidden', !showDateTime);

  if (showDateTime) {
    summaryRoot.querySelector('#summary-date').textContent =
      formatSelectedDateFull(state.selectedDateId);
    summaryRoot.querySelector('#summary-time').textContent =
      state.selectedTime || 'Время не выбрано';
  }

  const itemsRoot = summaryRoot.querySelector('#summary-items');
  const totalRoot = summaryRoot.querySelector('#summary-total');
  const totalLabel = totalRoot.previousElementSibling;

  if (state.step === 'quiz') {
    const procText =
      state.quizProcedureTexts.length > 0 ? state.quizProcedureTexts.join(', ') : 'Любая';
    const lengthText = state.quizLengthText || 'Любая';
    const budgetText = `до ${formatRub(state.quizBudget)}`;

    itemsRoot.innerHTML = `
      <div class="flex items-start justify-between gap-4 text-[14px]">
        <span class="text-ink-muted">Длина волос</span>
        <span class="font-medium text-ink-strong">${escapeHtml(lengthText)}</span>
      </div>
      <div class="flex items-start justify-between gap-4 text-[14px]">
        <span class="text-ink-muted">Процедуры</span>
        <span class="font-medium text-ink-strong text-right">${escapeHtml(procText)}</span>
      </div>
      <div class="flex items-start justify-between gap-4 text-[14px]">
        <span class="text-ink-muted">Бюджет</span>
        <span class="font-medium text-ink-strong">${escapeHtml(budgetText)}</span>
      </div>
    `;
    if (totalLabel) totalLabel.textContent = 'Бюджет';
    totalRoot.textContent = budgetText;
  } else {
    if (totalLabel) totalLabel.textContent = 'Всего к оплате';
    const serviceMap = getAllLoadedServices();
    const chosenServices = [];

    for (const id of state.selectedServiceIds) {
      const found = serviceMap.get(id);
      if (found) {
        chosenServices.push(getAdjustedService(found));
      }
    }

    let total = 0;
    const rowsHtml = [];

    if (state.selectedMasterName) {
      rowsHtml.push(`
        <div class="flex items-start justify-between gap-4 text-[13px] text-ink-muted">
          <span>Специалист</span>
          <span class="font-medium text-ink-strong">${escapeHtml(state.selectedMasterName)}</span>
        </div>
      `);
    }

    if (chosenServices.length === 0) {
      rowsHtml.push(`
        <div class="text-[13px] text-ink-muted">
          Услуги ещё не выбраны
        </div>
      `);
    } else {
      for (const service of chosenServices) {
        total += Number(service.price ?? 0);
        const duration = formatDuration(service.serviceTime);
        rowsHtml.push(`
          <div class="flex items-start justify-between gap-4 text-[14px]">
            <div>
              <div class="font-medium text-ink-strong">${escapeHtml(service.name)}</div>
              ${duration ? `<div class="mt-0.5 text-[12px] text-ink-muted">${escapeHtml(duration)}</div>` : ''}
            </div>
            <div class="shrink-0 font-semibold tabular-nums text-ink-strong">${escapeHtml(formatPriceRange(service.price, service.priceMax))}</div>
          </div>
        `);
      }
    }

    itemsRoot.innerHTML = rowsHtml.join('');
    totalRoot.textContent = formatRub(total);
  }

  const ctaButton = summaryRoot.querySelector('#summary-cta');
  const ctaLabel = summaryRoot.querySelector('#summary-cta-label');

  ctaButton.classList.toggle('hidden', state.bookingCreated);
  ctaLabel.textContent = stepConfig[state.step]?.cta ?? 'Продолжить';
}
