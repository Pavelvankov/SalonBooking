import { state } from '../state.js';
import { fetchQuizOptions, submitQuizRecommend } from '../api.js';
import { updateSummary } from '../components/summary.js';
import { escapeHtml, formatRub } from '../lib/format.js';
import { refreshIcons } from '../lib/icons.js';

const quizTemplate = `
<div class="divide-y divide-line-subtle">
  <div class="pb-6">
    <h2 id="quiz-q1-title" class="mb-3 text-[15px] font-semibold text-ink-strong">
      1. Длина волос
    </h2>
    <div id="quiz-length-group" class="grid grid-cols-3 gap-2.5"></div>
  </div>

  <div class="py-6">
    <h2 id="quiz-q2-title" class="mb-3 text-[15px] font-semibold text-ink-strong">
      2. Планируемая процедура
    </h2>
    <div id="quiz-proc-group" class="grid grid-cols-2 gap-2.5"></div>
  </div>

  <div class="pt-6">
    <div class="mb-5 flex items-baseline justify-between">
      <h2 id="quiz-q3-title" class="text-[15px] font-semibold text-ink-strong">3. Бюджет до</h2>
      <span id="quiz-budget-display" class="text-[20px] font-bold tracking-tight tabular-nums text-ink-strong">
        4 500 ₽
      </span>
    </div>

    <input id="quiz-budget-range" type="range" min="1500" max="9000" step="500" value="4500" aria-label="Бюджет до" class="brand-range" />

    <div class="mt-2 flex justify-between text-[12px] tabular-nums text-ink-muted">
      <span>1 500 ₽</span>
      <span>4 000 ₽</span>
      <span>6 500 ₽</span>
      <span>9 000 ₽</span>
    </div>
  </div>
</div>
`;

const answerSubtitles = {
  'Короткие': 'Выше подбородка',
  'Средние': 'До плеч и лопаток',
  'Длинные': 'Ниже лопаток',
  'Стрижка и укладка': 'Форма и обновление длины',
  'Окрашивание': 'Тонирование или один тон',
  'Уход и восстановление': 'Увлажнение и питание',
  'Мужская стрижка': 'Классика и оформление',
};

export const quizStep = {
  async render(root, { showAlert }) {
    root.innerHTML = quizTemplate;

    if (state.quizQuestions.length === 0) {
      const response = await fetchQuizOptions();
      if (!response.ok) {
        showAlert(response.message);
      } else if (Array.isArray(response.data)) {
        state.quizQuestions = response.data;
      }
    }

    const q1 = state.quizQuestions.find((q) => q.stepOrder === 1);
    const q2 = state.quizQuestions.find((q) => q.stepOrder === 2);
    const q3 = state.quizQuestions.find((q) => q.stepOrder === 3);

    if (q1) root.querySelector('#quiz-q1-title').textContent = q1.textQuestion;
    if (q2) root.querySelector('#quiz-q2-title').textContent = q2.textQuestion;
    if (q3) root.querySelector('#quiz-q3-title').textContent = q3.textQuestion;

    const lengthAnswers = q1?.answers ?? [];
    const procAnswers = q2?.answers ?? [];

    if (!state.quizLengthId && lengthAnswers.length > 0) {
      const defaultLen = lengthAnswers.find((a) => a.textAnswer === 'Средние') || lengthAnswers[0];
      state.quizLengthId = defaultLen.idAnswer;
      state.quizLengthText = defaultLen.textAnswer;
    }

    if (state.quizProcedureIds.length === 0 && procAnswers.length > 0) {
      const defaultProc = procAnswers[0];
      state.quizProcedureIds = [defaultProc.idAnswer];
      state.quizProcedureTexts = [defaultProc.textAnswer];
    }

    const lengthGroup = root.querySelector('#quiz-length-group');
    lengthGroup.innerHTML = lengthAnswers
      .map((ans) => {
        const selectedAttr = state.quizLengthId === ans.idAnswer ? 'data-selected="true"' : '';
        const subtitle = answerSubtitles[ans.textAnswer] || '';
        return `
          <button type="button" data-length-id="${ans.idAnswer}" data-length-text="${escapeHtml(ans.textAnswer)}" ${selectedAttr} class="group rounded-lg border border-line-subtle bg-white px-4 py-4 text-left hover:border-line-strong data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft">
            <div class="text-[15px] font-medium text-ink-primary group-data-[selected=true]:text-ink-strong">
              ${escapeHtml(ans.textAnswer)}
            </div>
            <div class="mt-1 text-[13px] text-ink-muted">
              ${escapeHtml(subtitle)}
            </div>
          </button>
        `;
      })
      .join('');

    const procGroup = root.querySelector('#quiz-proc-group');
    procGroup.innerHTML = procAnswers
      .map((ans) => {
        const isSelected = state.quizProcedureIds.includes(ans.idAnswer);
        const selectedAttr = isSelected ? 'data-selected="true"' : '';
        const subtitle = answerSubtitles[ans.textAnswer] || '';
        return `
          <button type="button" data-proc-id="${ans.idAnswer}" data-proc-text="${escapeHtml(ans.textAnswer)}" ${selectedAttr} class="group flex items-center justify-between gap-2.5 rounded-lg border border-line-subtle bg-white px-4 py-3.5 text-left hover:border-line-strong data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft">
            <div>
              <div class="text-[15px] font-medium text-ink-primary group-data-[selected=true]:text-ink-strong">
                ${escapeHtml(ans.textAnswer)}
              </div>
              <div class="mt-0.5 text-[13px] text-ink-muted">
                ${escapeHtml(subtitle)}
              </div>
            </div>
            <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line-strong text-transparent group-data-[selected=true]:border-accent group-data-[selected=true]:bg-accent group-data-[selected=true]:text-ink-strong">
              <i data-lucide="check" class="h-3.5 w-3.5"></i>
            </span>
          </button>
        `;
      })
      .join('');

    refreshIcons(procGroup);

    const budgetRange = root.querySelector('#quiz-budget-range');
    const budgetDisplay = root.querySelector('#quiz-budget-display');
    budgetRange.value = String(state.quizBudget);
    budgetDisplay.textContent = formatRub(state.quizBudget);

    lengthGroup.querySelectorAll('[data-length-id]').forEach((card) => {
      card.addEventListener('click', () => {
        lengthGroup.querySelectorAll('[data-length-id]').forEach((item) => delete item.dataset.selected);
        card.dataset.selected = 'true';
        state.quizLengthId = Number(card.dataset.lengthId);
        state.quizLengthText = card.dataset.lengthText;
        updateSummary();
      });
    });

    procGroup.querySelectorAll('[data-proc-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = Number(card.dataset.procId);
        const text = card.dataset.procText;
        if (card.dataset.selected) {
          delete card.dataset.selected;
          state.quizProcedureIds = state.quizProcedureIds.filter((item) => item !== id);
          state.quizProcedureTexts = state.quizProcedureTexts.filter((item) => item !== text);
        } else {
          card.dataset.selected = 'true';
          state.quizProcedureIds = [...state.quizProcedureIds, id];
          state.quizProcedureTexts = [...state.quizProcedureTexts, text];
        }
        updateSummary();
      });
    });

    budgetRange.addEventListener('input', () => {
      state.quizBudget = Number(budgetRange.value);
      budgetDisplay.textContent = formatRub(state.quizBudget);
      updateSummary();
    });

    updateSummary();
  },

  async onContinue({ navigate, showAlert }) {
    const schedulerKey = state.salonInfo?.schedulerKey ?? 1;

    const response = await submitQuizRecommend({
      schedulerKey,
      lengthAnswerId: state.quizLengthId,
      procedureAnswerIds: state.quizProcedureIds,
      maxBudget: state.quizBudget,
    });

    if (!response.ok) {
      showAlert(response.message);
      return;
    }

    if (response.warning) {
      showAlert(response.warning);
      return;
    }

    const result = response.data;
    state.quizFilterText = result.filterText || '';
    state.quizMatchedServiceKeys = result.matchedServiceKeys || [];
    state.quizRecommendedServiceKey = result.recommendedServiceKey ?? null;
    state.quizSpecialists = result.specialists || [];
    state.quizAnyEmployee = Boolean(result.anyEmployee);
    state.selectedProfessionKey = null;

    state.selectedServiceIds = [];
    state.selectedResourceKey = null;
    state.selectedEmployeeKey = null;
    state.selectedMasterType = 'any';
    state.selectedMasterName = 'Любой специалист';
    state.selectedMasterInitials = 'ЛС';
    state.selectedMasterServices = [];

    if (result.message) {
      showAlert(result.message);
    }

    navigate('specialist');
  },
};
