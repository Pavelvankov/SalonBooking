import { state } from '../state.js';
import { fetchBlockedServices, fetchServices } from '../api.js';
import { updateSummary } from '../components/summary.js';
import { escapeHtml, formatDuration, formatPriceRange } from '../lib/format.js';

const servicesTemplate = `
<div class="space-y-5">
  <div id="service-categories" class="flex flex-wrap gap-2"></div>
  <div id="services-list" class="space-y-3">
    <div class="rounded-xl border border-line-subtle bg-white px-5 py-4 text-[14px] text-ink-muted">
      Загрузка услуг…
    </div>
  </div>
</div>
`;

export const servicesStep = {
  async render(root, { showAlert }) {
    root.innerHTML = servicesTemplate;

    const schedulerKey = state.salonInfo?.schedulerKey ?? 1;
    const resourceKey = state.selectedMasterType === 'master' ? state.selectedResourceKey : null;
    const professionKey = state.selectedMasterType === 'any' ? state.selectedProfessionKey : null;

    const categoriesRoot = root.querySelector('#service-categories');
    const listRoot = root.querySelector('#services-list');

    const response = await fetchServices(schedulerKey, resourceKey, professionKey);
    if (!response.ok) {
      listRoot.innerHTML =
        '<div class="rounded-xl border border-line-subtle bg-white px-5 py-4 text-[14px] text-ink-muted">Не удалось загрузить услуги</div>';
      showAlert(response.message, 'error');
      return;
    }

    if (response.warning) {
      showAlert(response.warning, 'warning');
      return;
    }

    state.serviceCategories = response.data?.categories || [];
    state.blockedServices = {};

    const allServices = [];
    for (const cat of state.serviceCategories) {
      for (const srv of cat.services || []) {
        allServices.push(srv);
      }
    }

    // Оставляем только услуги, доступные у выбранного мастера
    state.selectedServiceIds = state.selectedServiceIds.filter((id) =>
      allServices.some((srv) => srv.key === id),
    );

    if (state.selectedServiceIds.length === 0 && allServices.length > 0) {
      if (
        state.usedQuiz &&
        state.quizRecommendedServiceKey &&
        allServices.some((srv) => srv.key === state.quizRecommendedServiceKey)
      ) {
        state.selectedServiceIds = [state.quizRecommendedServiceKey];
      } else {
        state.selectedServiceIds = [allServices[0].key];
      }
    }

    const categoryNames = ['Все', ...state.serviceCategories.map((cat) => cat.name)];
    if (!categoryNames.includes(state.activeCategory)) {
      state.activeCategory = 'Все';
    }

    categoriesRoot.innerHTML = categoryNames
      .map(
        (category) => `
          <button type="button" data-category="${escapeHtml(category)}" class="btn h-8 min-h-0 rounded-lg border border-line-subtle bg-white px-3.5 text-[13px] font-medium text-ink-muted shadow-none hover:border-line-strong hover:text-ink-strong data-[selected=true]:border-ink-strong data-[selected=true]:bg-ink-strong data-[selected=true]:text-white">
            ${escapeHtml(category)}
          </button>
        `,
      )
      .join('');

    function syncCategories() {
      categoriesRoot.querySelectorAll('[data-category]').forEach((button) => {
        if (button.dataset.category === state.activeCategory) {
          button.dataset.selected = 'true';
        } else {
          delete button.dataset.selected;
        }
      });
    }

    async function refreshBlockedServices() {
      if (state.selectedServiceIds.length === 0) {
        state.blockedServices = {};
        return;
      }

      const blockedResp = await fetchBlockedServices({
        schedulerKey,
        professionKey,
        resourceKey,
        start: null,
        serviceKeys: state.selectedServiceIds,
      });

      if (blockedResp.ok && !blockedResp.warning && blockedResp.data?.blockedServices) {
        const nextMap = {};
        for (const item of blockedResp.data.blockedServices) {
          nextMap[item.key] = item.description;
        }
        state.blockedServices = nextMap;
      }
    }

    function renderList() {
      let visibleServices = [];
      for (const cat of state.serviceCategories) {
        if (state.activeCategory === 'Все' || cat.name === state.activeCategory) {
          for (const srv of cat.services || []) {
            const isSelected = state.selectedServiceIds.includes(srv.key);
            if (!state.blockedServices[srv.key] || isSelected) {
              visibleServices.push(srv);
            }
          }
        }
      }

      if (visibleServices.length === 0) {
        listRoot.innerHTML =
          '<div class="rounded-xl border border-line-subtle bg-white px-5 py-4 text-[14px] text-ink-muted">Доступных услуг в этой категории нет</div>';
        return;
      }

      listRoot.innerHTML = visibleServices
        .map((service) => {
          const isSelected = state.selectedServiceIds.includes(service.key);
          const selectedAttribute = isSelected ? 'data-selected="true"' : '';
          const duration = formatDuration(service.serviceTime);
          const desc = (service.description || '').trim();
          const metaParts = [duration, desc].filter(Boolean);

          return `
            <div data-service-id="${service.key}" ${selectedAttribute} class="group flex cursor-pointer items-center justify-between gap-5 rounded-xl border border-line-subtle bg-white px-5 py-4 data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft">
              <div class="space-y-1">
                <div class="text-[16px] font-semibold text-ink-strong">${escapeHtml(service.name)}</div>
                ${metaParts.length > 0 ? `<div class="text-[13px] tabular-nums text-ink-muted">${escapeHtml(metaParts.join(' · '))}</div>` : ''}
                <div class="pt-1 text-[15px] font-semibold tabular-nums text-ink-strong">${escapeHtml(formatPriceRange(service.price, service.priceMax))}</div>
              </div>

              <button type="button" class="btn h-8 min-h-0 shrink-0 rounded-lg border border-line-strong bg-white px-4 text-[14px] font-medium leading-none text-ink-strong shadow-none hover:border-ink-strong group-data-[selected=true]:border-accent group-data-[selected=true]:bg-accent group-data-[selected=true]:font-semibold">
                ${isSelected ? 'Выбрано' : 'Выбрать'}
              </button>
            </div>
          `;
        })
        .join('');
    }

    categoriesRoot.addEventListener('click', (event) => {
      const button = event.target.closest('[data-category]');
      if (!button) return;

      state.activeCategory = button.dataset.category;
      syncCategories();
      renderList();
    });

    listRoot.addEventListener('click', async (event) => {
      const row = event.target.closest('[data-service-id]');
      if (!row) return;

      const serviceId = Number(row.dataset.serviceId);
      if (state.selectedServiceIds.includes(serviceId)) {
        state.selectedServiceIds = state.selectedServiceIds.filter((id) => id !== serviceId);
      } else {
        state.selectedServiceIds = [...state.selectedServiceIds, serviceId];
      }

      await refreshBlockedServices();
      renderList();
      updateSummary();
    });

    syncCategories();
    await refreshBlockedServices();
    renderList();
    updateSummary();
  },

  onContinue({ navigate, showAlert }) {
    if (state.selectedServiceIds.length === 0) {
      showAlert('Выберите хотя бы одну услугу', 'warning');
      return;
    }
    navigate('datetime');
  },
};
