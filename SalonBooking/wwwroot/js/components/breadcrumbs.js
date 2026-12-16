import { state } from '../state.js';
import { getStepSequence, stepConfig } from '../steps-config.js';

export function bindBreadcrumbs(navigate) {
  const root = document.getElementById('breadcrumbs');

  root.addEventListener('click', (event) => {
    const item = event.target.closest('[data-breadcrumb-step]');
    if (item) {
      navigate(item.dataset.breadcrumbStep);
    }
  });
}

export function renderBreadcrumbs(step) {
  const root = document.getElementById('breadcrumbs');
  const items = getStepSequence(state.usedQuiz).filter((id) => id !== 'mode');

  root.innerHTML = items
    .map((id, index) => {
      const isActive = id === step;
      const className = isActive
        ? 'cursor-pointer font-semibold text-ink-strong'
        : 'cursor-pointer hover:text-ink-strong';
      const separator =
        index < items.length - 1 ? '<span class="text-line-strong">/</span>' : '';

      return `<button type="button" data-breadcrumb-step="${id}" class="${className}">${stepConfig[id].label}</button>${separator}`;
    })
    .join('');
}
