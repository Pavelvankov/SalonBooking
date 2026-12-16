export const stepConfig = {
  mode: {},
  quiz: {
    label: 'Подбор',
    heading: 'Подбор специалиста',
    cta: 'Показать специалистов',
  },
  specialist: {
    label: 'Специалист',
    heading: 'Выберите специалиста',
    cta: 'Продолжить',
  },
  services: {
    label: 'Услуги',
    heading: 'Выберите услуги',
    cta: 'Продолжить',
  },
  datetime: {
    label: 'Время',
    heading: 'Выберите дату и время',
    cta: 'Продолжить',
  },
  confirm: {
    label: 'Подтвердить',
    heading: 'Подтвердите запись',
    cta: 'Подтвердить запись',
  },
};

export function getStepSequence(usedQuiz) {
  return usedQuiz
    ? ['mode', 'quiz', 'specialist', 'services', 'datetime', 'confirm']
    : ['mode', 'specialist', 'services', 'datetime', 'confirm'];
}
