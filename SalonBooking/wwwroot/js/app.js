import { resetBookingState, state } from './state.js';
import { getStepSequence } from './steps-config.js';
import { navigate, setCtaLoading, showAlert, steps } from './router.js';
import { fetchSalonInit } from './api.js';
import { initSummary, updateSummary } from './components/summary.js';
import { bindBreadcrumbs } from './components/breadcrumbs.js';
import { refreshIcons } from './lib/icons.js';

async function initApp() {
  const summaryRoot = document.getElementById('summary-root');

  initSummary(summaryRoot);
  bindBreadcrumbs(navigate);

  const profileModal = document.getElementById('profile-modal');
  document.getElementById('profile-modal-close').addEventListener('click', () => {
    profileModal.classList.add('hidden');
  });
  profileModal.addEventListener('click', (event) => {
    if (event.target === profileModal) {
      profileModal.classList.add('hidden');
    }
  });

  summaryRoot.querySelector('#summary-cta').addEventListener('click', handleContinue);
  document.getElementById('nav-back-btn').addEventListener('click', handleBack);
  document.getElementById('nav-reset-btn').addEventListener('click', () => {
    resetBookingState();
    navigate('mode');
  });

  refreshIcons(document.body);
  navigate('mode');

  const initResp = await fetchSalonInit();
  if (!initResp.ok) {
    showAlert(initResp.message, 'error');
    return;
  }

  if (initResp.warning) {
    showAlert(initResp.warning, 'warning');
    return;
  }

  state.salonInfo = initResp.data;
  updateSummary();
}

async function handleContinue() {
  const currentStep = steps[state.step];
  if (currentStep && typeof currentStep.onContinue === 'function') {
    await currentStep.onContinue({ navigate, showAlert, setCtaLoading });
    return;
  }

  const order = getStepSequence(state.usedQuiz);
  const index = order.indexOf(state.step);
  if (index >= 0 && index < order.length - 1) {
    navigate(order[index + 1]);
  }
}

function handleBack() {
  const order = getStepSequence(state.usedQuiz);
  const index = order.indexOf(state.step);

  if (index > 0) {
    navigate(order[index - 1]);
  }
}

initApp();
