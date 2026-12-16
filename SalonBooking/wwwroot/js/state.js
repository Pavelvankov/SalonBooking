export const state = {
  step: 'mode',
  salonInfo: null,
  usedQuiz: false,

  // Данные опросника (шаг quiz)
  quizQuestions: [],
  quizLengthId: null,
  quizLengthText: '',
  quizProcedureIds: [],
  quizProcedureTexts: [],
  quizBudget: 4500,
  quizFilterText: '',
  quizMatchedServiceKeys: [],
  quizRecommendedServiceKey: null,
  quizSpecialists: null,
  quizAnyEmployee: false,

  // Профессии и специалисты (шаг specialist)
  professions: [],
  selectedProfessionKey: null,
  specialists: [],
  anyEmployee: true,
  anyEmployeeServices: [],
  selectedMasterType: 'any', // 'any' | 'master'
  selectedResourceKey: null,
  selectedEmployeeKey: null,
  selectedMasterName: 'Любой специалист',
  selectedMasterInitials: 'ЛС',
  selectedMasterServices: [],

  // Услуги (шаг services)
  serviceCategories: [],
  activeCategory: 'Все',
  selectedServiceIds: [],
  blockedServices: {},

  // Дата и время (шаг datetime)
  scheduleDays: [],
  calendarDays: [],
  selectedDateId: '',
  dateOffset: 0,
  selectedTime: '',
  periodFilter: 'all',

  // Подтверждение и временный пароль (шаг confirm)
  bookingCreated: false,
  createdMessage: '',
  tempPasswordRequired: false,
  tempPasswordLifetime: 0,
  tempPasswordExpired: false,
};

export function resetBookingState() {
  state.usedQuiz = false;
  state.quizFilterText = '';
  state.quizMatchedServiceKeys = [];
  state.quizRecommendedServiceKey = null;
  state.quizSpecialists = null;
  state.quizAnyEmployee = false;

  state.selectedProfessionKey = null;
  state.selectedMasterType = 'any';
  state.selectedResourceKey = null;
  state.selectedEmployeeKey = null;
  state.selectedMasterName = 'Любой специалист';
  state.selectedMasterInitials = 'ЛС';
  state.selectedMasterServices = [];

  state.activeCategory = 'Все';
  state.selectedServiceIds = [];
  state.blockedServices = {};

  state.scheduleDays = [];
  state.calendarDays = [];
  state.selectedDateId = '';
  state.dateOffset = 0;
  state.selectedTime = '';
  state.periodFilter = 'all';

  state.bookingCreated = false;
  state.createdMessage = '';
  state.tempPasswordRequired = false;
  state.tempPasswordLifetime = 0;
  state.tempPasswordExpired = false;
}
