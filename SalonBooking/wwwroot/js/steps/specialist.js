import { state } from '../state.js';
import { fetchEmployeeDetails, fetchSpecialists } from '../api.js';
import { updateSummary } from '../components/summary.js';
import { escapeHtml, getInitials, getMasterPhotoUrl } from '../lib/format.js';
import { refreshIcons } from '../lib/icons.js';

const specialistTemplate = `
<div class="space-y-3">
  <div id="quiz-filter-banner" class="mb-5 hidden items-center justify-between gap-4 rounded-lg bg-surface-subtle px-3 py-2.5 text-[13px]">
    <div class="text-ink-primary">
      <span class="font-semibold text-ink-strong">Фильтр:</span>
      <span id="quiz-filter-text" class="ml-1.5"></span>
    </div>
    <button id="edit-quiz-btn" type="button" class="shrink-0 text-[13px] font-medium text-ink-strong underline hover:text-ink-primary">
      Изменить
    </button>
  </div>

  <div id="any-master-card" class="hidden group cursor-pointer items-center justify-between gap-5 rounded-xl border border-line-subtle bg-white px-5 py-4 data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft">
    <div class="flex items-center gap-4">
      <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-strong">
        <i data-lucide="users-round" class="h-6 w-6"></i>
      </div>
      <div>
        <div class="text-[16px] font-semibold text-ink-strong">
          Любой свободный специалист
        </div>
        <div class="mt-0.5 text-[14px] text-ink-muted">
          Подходящие мастера с ближайшими окнами
        </div>
      </div>
    </div>

    <button type="button" data-select-btn class="btn h-8 min-h-0 shrink-0 rounded-lg border border-line-strong bg-white px-4 text-[14px] font-medium leading-none text-ink-strong shadow-none hover:border-ink-strong group-data-[selected=true]:border-accent group-data-[selected=true]:bg-accent group-data-[selected=true]:font-semibold">
      Выбрать
    </button>
  </div>

  <div id="masters-list" class="space-y-3">
    <div class="rounded-xl border border-line-subtle bg-white px-5 py-4 text-[14px] text-ink-muted">
      Загрузка специалистов…
    </div>
  </div>
</div>
`;

async function openEmployeeProfile(employeeKey, fallbackMaster, showAlert) {
  const modal = document.getElementById('profile-modal');
  const titleEl = document.getElementById('profile-modal-title');
  const profEl = document.getElementById('profile-modal-prof');
  const avatarEl = document.getElementById('profile-modal-avatar');
  const fameEl = document.getElementById('profile-modal-fame');
  const bodyEl = document.getElementById('profile-modal-body');

  titleEl.textContent = fallbackMaster.name;
  profEl.textContent = fallbackMaster.professionName || '';
  avatarEl.innerHTML = `<span class="text-[15px] font-semibold">${escapeHtml(getInitials(fallbackMaster.name))}</span>`;
  fameEl.classList.add('hidden');
  fameEl.classList.remove('flex');
  bodyEl.innerHTML = '<div class="text-ink-muted">Загрузка профиля…</div>';
  modal.classList.remove('hidden');

  const response = await fetchEmployeeDetails(employeeKey);
  if (!response.ok) {
    bodyEl.innerHTML = `<div class="text-ink-muted">${escapeHtml(response.message)}</div>`;
    return;
  }

  if (response.warning) {
    modal.classList.add('hidden');
    showAlert(response.warning);
    return;
  }

  const profile = response.data;
  if (!profile) {
    bodyEl.innerHTML = '<div class="text-ink-muted">Информация о специалисте отсутствует</div>';
    return;
  }

  titleEl.textContent = profile.fullName || fallbackMaster.name;
  profEl.textContent = profile.professionName || fallbackMaster.professionName || '';

  if (profile.photoExists) {
    avatarEl.innerHTML = `<img src="/api/v1/salon/employee-photo/${profile.key}" alt="${escapeHtml(titleEl.textContent)}" class="avatar-img" />`;
    const img = avatarEl.querySelector('img');
    img.onerror = () => {
      avatarEl.innerHTML = `<span class="text-[15px] font-semibold">${escapeHtml(getInitials(titleEl.textContent))}</span>`;
    };
  }

  if (profile.fame && profile.fame.reviewCount > 0) {
    fameEl.classList.remove('hidden');
    fameEl.classList.add('flex');
    fameEl.innerHTML = `
      <span class="inline-flex items-center gap-1 font-semibold text-ink-strong">
        <i data-lucide="star" class="h-3.5 w-3.5 fill-accent text-accent"></i>
        ${Number(profile.fame.rating).toFixed(1).replace('.', ',')}
      </span>
      <span class="text-ink-muted">(${profile.fame.reviewCount} отз.)</span>
    `;
    refreshIcons(fameEl);
  }

  const blocks = [];
  if (profile.shortDescription) {
    blocks.push(`<div><div class="font-semibold text-ink-strong">О специалисте</div><p class="mt-1">${escapeHtml(profile.shortDescription)}</p></div>`);
  }
  if (profile.description) {
    blocks.push(`<div><div class="font-semibold text-ink-strong">Подробно</div><p class="mt-1">${escapeHtml(profile.description)}</p></div>`);
  }
  if (profile.education) {
    blocks.push(`<div><div class="font-semibold text-ink-strong">Образование</div><p class="mt-1">${escapeHtml(profile.education)}</p></div>`);
  }
  if (blocks.length === 0) {
    blocks.push('<div class="text-ink-muted">Подробное описание пока не заполнено.</div>');
  }

  bodyEl.innerHTML = blocks.join('');
}

export const specialistStep = {
  async render(root, { navigate, showAlert }) {
    root.innerHTML = specialistTemplate;

    const schedulerKey = state.salonInfo?.schedulerKey ?? 1;
    const banner = root.querySelector('#quiz-filter-banner');
    const anyCard = root.querySelector('#any-master-card');
    const mastersList = root.querySelector('#masters-list');

    if (state.usedQuiz) {
      banner.classList.remove('hidden');
      banner.classList.add('flex');
      root.querySelector('#quiz-filter-text').textContent = state.quizFilterText;
    }

    root.querySelector('#edit-quiz-btn').addEventListener('click', () => navigate('quiz'));

    function applySelection() {
      const isAnySelected = state.selectedMasterType === 'any' && state.anyEmployee;
      if (isAnySelected) {
        anyCard.dataset.selected = 'true';
      } else {
        delete anyCard.dataset.selected;
      }
      anyCard.querySelector('[data-select-btn]').textContent = isAnySelected ? 'Выбрано' : 'Выбрать';

      mastersList.querySelectorAll('[data-resource-key]').forEach((card) => {
        const resKey = Number(card.dataset.resourceKey);
        const isSelected = state.selectedMasterType === 'master' && state.selectedResourceKey === resKey;
        if (isSelected) {
          card.dataset.selected = 'true';
        } else {
          delete card.dataset.selected;
        }
        card.querySelector('[data-select-btn]').textContent = isSelected ? 'Выбрано' : 'Выбрать';
      });

      updateSummary();
    }

    function renderMasters() {
      anyCard.classList.toggle('hidden', !state.anyEmployee);
      anyCard.classList.toggle('flex', state.anyEmployee);

      if (state.specialists.length === 0) {
        mastersList.innerHTML = `
          <div class="rounded-xl border border-line-subtle bg-white px-5 py-4 text-[14px] text-ink-muted">
            Ничего не найдено
          </div>
        `;
        return;
      }

      mastersList.innerHTML = state.specialists
        .map((essence) => {
          const resourceKey = essence.resource?.key;
          const employeeKey = essence.employee?.key;
          const initials = getInitials(essence.name);
          const photoUrl = getMasterPhotoUrl(essence);
          const profText = (essence.professionName || '').trim();
          const rating = essence.employee?.fame?.rating;
          const reviewCount = essence.employee?.fame?.reviewCount ?? 0;

          let subLine = profText;
          if (rating !== null && rating !== undefined && reviewCount > 0) {
            const formattedRating = Number(rating).toFixed(1).replace('.', ',');
            subLine = profText
              ? `${profText} · ★ ${formattedRating} (${reviewCount})`
              : `★ ${formattedRating} (${reviewCount})`;
          }

          const avatarHtml = photoUrl
            ? `<img src="${photoUrl}" alt="${escapeHtml(essence.name)}" class="avatar-img" data-fallback-initials="${escapeHtml(initials)}" />`
            : `<span class="text-[15px] font-semibold">${escapeHtml(initials)}</span>`;

          const profileBtn = employeeKey
            ? `<button type="button" data-profile-id="${employeeKey}" class="mt-1.5 text-[13px] font-medium text-ink-primary underline hover:text-ink-strong">Посмотреть профиль</button>`
            : '';

          return `
            <div data-resource-key="${resourceKey}" class="group flex cursor-pointer items-center justify-between gap-5 rounded-xl border border-line-subtle bg-white px-5 py-4 data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft">
              <div class="flex items-center gap-4">
                <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ink-strong text-accent">
                  ${avatarHtml}
                </div>

                <div>
                  <div class="text-[16px] font-semibold text-ink-strong">${escapeHtml(essence.name)}</div>
                  ${subLine ? `<div class="mt-0.5 text-[13px] text-ink-muted">${escapeHtml(subLine)}</div>` : ''}
                  ${profileBtn}
                </div>
              </div>

              <button type="button" data-select-btn class="btn h-8 min-h-0 shrink-0 rounded-lg border border-line-strong bg-white px-4 text-[14px] font-medium leading-none text-ink-strong shadow-none hover:border-ink-strong group-data-[selected=true]:border-accent group-data-[selected=true]:bg-accent group-data-[selected=true]:font-semibold">
                Выбрать
              </button>
            </div>
          `;
        })
        .join('');

      mastersList.querySelectorAll('img[data-fallback-initials]').forEach((img) => {
        img.onerror = () => {
          const parent = img.parentElement;
          if (parent) {
            parent.innerHTML = `<span class="text-[15px] font-semibold">${escapeHtml(img.dataset.fallbackInitials)}</span>`;
          }
        };
      });

      mastersList.querySelectorAll('[data-profile-id]').forEach((btn) => {
        btn.addEventListener('click', (event) => {
          event.stopPropagation();
          const empKey = Number(btn.dataset.profileId);
          const essence = state.specialists.find((s) => s.employee?.key === empKey);
          openEmployeeProfile(empKey, essence || { name: 'Специалист' }, showAlert);
        });
      });

      mastersList.querySelectorAll('[data-resource-key]').forEach((card) => {
        card.addEventListener('click', () => {
          const resKey = Number(card.dataset.resourceKey);
          const essence = state.specialists.find((s) => s.resource?.key === resKey);
          if (!essence) return;

          state.selectedMasterType = 'master';
          state.selectedResourceKey = resKey;
          state.selectedEmployeeKey = essence.employee?.key ?? null;
          state.selectedMasterName = essence.name;
          state.selectedMasterInitials = getInitials(essence.name);
          state.selectedMasterServices = essence.services || [];
          applySelection();
        });
      });

      const selectedStillExists =
        (state.selectedMasterType === 'any' && state.anyEmployee) ||
        (state.selectedMasterType === 'master' &&
          state.specialists.some((s) => s.resource?.key === state.selectedResourceKey));

      if (!selectedStillExists) {
        if (state.specialists.length > 0) {
          const first = state.specialists[0];
          state.selectedMasterType = 'master';
          state.selectedResourceKey = first.resource?.key ?? null;
          state.selectedEmployeeKey = first.employee?.key ?? null;
          state.selectedMasterName = first.name;
          state.selectedMasterInitials = getInitials(first.name);
          state.selectedMasterServices = first.services || [];
        } else if (state.anyEmployee) {
          state.selectedMasterType = 'any';
          state.selectedResourceKey = null;
          state.selectedEmployeeKey = null;
          state.selectedMasterName = 'Любой специалист';
          state.selectedMasterInitials = 'ЛС';
          state.selectedMasterServices = [];
        } else {
          state.selectedMasterName = '';
        }
      }

      applySelection();
    }

    anyCard.addEventListener('click', () => {
      state.selectedMasterType = 'any';
      state.selectedResourceKey = null;
      state.selectedEmployeeKey = null;
      state.selectedMasterName = 'Любой специалист';
      state.selectedMasterInitials = 'ЛС';
      state.selectedMasterServices = [];
      applySelection();
    });

    if (state.usedQuiz && state.quizSpecialists !== null) {
      state.specialists = state.quizSpecialists;
      state.anyEmployee = state.quizAnyEmployee;
      state.anyEmployeeServices = [];
      renderMasters();
      return;
    }

    const response = await fetchSpecialists(schedulerKey, state.selectedProfessionKey, null);
    if (!response.ok) {
      mastersList.innerHTML =
        '<div class="rounded-xl border border-line-subtle bg-white px-5 py-4 text-[14px] text-ink-muted">Не удалось загрузить специалистов</div>';
      showAlert(response.message);
      return;
    }

    if (response.warning) {
      showAlert(response.warning);
      return;
    }

    state.anyEmployee = Boolean(response.data?.anyEmployee);
    state.anyEmployeeServices = response.data?.anyEmployeeServices || [];
    state.specialists = response.data?.essences || [];
    renderMasters();
  },

  onContinue({ navigate, showAlert }) {
    if (state.selectedMasterType === 'master' && !state.selectedResourceKey) {
      showAlert('Выберите специалиста для продолжения');
      return;
    }
    if (state.selectedMasterType === 'any' && !state.anyEmployee && state.specialists.length === 0) {
      showAlert('Нет доступных специалистов для записи');
      return;
    }
    navigate('services');
  },
};
