import { state } from '../state.js';

const modeTemplate = `
<section class="mx-auto max-w-[600px] pt-8">
  <h1 class="text-[36px] font-bold leading-tight text-ink-strong">
    Выберите вариант
  </h1>
  <p class="mt-2 text-[15px] text-ink-muted">
    Пройдите короткий подбор по волосам и бюджету или сразу перейдите к списку мастеров.
  </p>

  <div class="mt-6 space-y-3">
    <button id="mode-quiz-btn" type="button" class="flex w-full items-center justify-between gap-4 rounded-xl border border-line-subtle bg-white px-5 py-4 text-left hover:border-line-strong">
      <div class="space-y-1">
        <div class="flex items-center gap-2.5">
          <span class="text-[16px] font-semibold text-ink-strong">
            Подобрать специалиста
          </span>
          <span class="text-[12px] font-medium text-ink-muted">
            3 вопроса
          </span>
        </div>
        <p class="text-[14px] text-ink-muted">
          Фильтр по длине волос, типу процедуры и бюджету
        </p>
      </div>

      <i data-lucide="sliders-horizontal" class="h-5 w-5 shrink-0 text-ink-muted"></i>
    </button>

    <button id="mode-direct-btn" type="button" class="flex w-full items-center justify-between gap-4 rounded-xl border border-line-subtle bg-white px-5 py-4 text-left hover:border-line-strong">
      <div class="space-y-1">
        <div class="text-[16px] font-semibold text-ink-strong">
          Записаться напрямую
        </div>
        <p class="text-[14px] text-ink-muted">
          Выбрать знакомого мастера, услуги и свободное окно
        </p>
      </div>

      <i data-lucide="user-round" class="h-5 w-5 shrink-0 text-ink-muted"></i>
    </button>
  </div>
</section>
`;

export const modeStep = {
  render(root, { navigate }) {
    root.innerHTML = modeTemplate;

    root.querySelector('#mode-quiz-btn').addEventListener('click', () => {
      state.usedQuiz = true;
      state.quizSpecialists = null;
      navigate('quiz');
    });

    root.querySelector('#mode-direct-btn').addEventListener('click', () => {
      state.usedQuiz = false;
      state.quizSpecialists = null;
      state.quizFilterText = '';
      navigate('specialist');
    });
  },
};
