import { state } from './state.js';
import { stepConfig } from './steps-config.js';
import { renderBreadcrumbs } from './components/breadcrumbs.js';
import { updateSummary } from './components/summary.js';
import { refreshIcons } from './lib/icons.js';
import { modeStep } from './steps/mode.js';
import { quizStep } from './steps/quiz.js';
import { specialistStep } from './steps/specialist.js';
import { servicesStep } from './steps/services.js';
import { datetimeStep } from './steps/datetime.js';
import { confirmStep } from './steps/confirm.js';

export const steps = {
  mode: modeStep,
  quiz: quizStep,
  specialist: specialistStep,
  services: servicesStep,
  datetime: datetimeStep,
  confirm: confirmStep,
};

const modeRoot = document.getElementById('mode-root');
const workspaceRoot = document.getElementById('workspace-root');
const stepHeading = document.getElementById('step-heading');
const stepContent = document.getElementById('step-content');

export function showAlert(message) {
  if (message) {
    window.alert(message);
  }
}

export function setCtaLoading() {
  // Кнопка не меняет текст и цвет во время запроса
}

export async function navigate(step) {
  if (!steps[step]) return;

  state.step = step;
  const config = stepConfig[step];

  if (step === 'mode') {
    workspaceRoot.classList.add('hidden');
    modeRoot.classList.remove('hidden');
    steps.mode.render(modeRoot, { navigate, showAlert });
    refreshIcons(modeRoot);
    return;
  }

  modeRoot.classList.add('hidden');
  workspaceRoot.classList.remove('hidden');
  stepHeading.textContent = config.heading;
  renderBreadcrumbs(step);
  updateSummary();

  await steps[step].render(stepContent, { navigate, showAlert, setCtaLoading });
  refreshIcons(stepContent);
  updateSummary();
}
