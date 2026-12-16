async function requestJson(url, options = {}) {
  try {
    const response = await fetch(url, options);
    const text = await response.text();
    let data = null;

    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: data?.message || 'Ошибка при обращении к серверу',
      };
    }

    if (data && data.warning) {
      return {
        ok: true,
        warning: data.warning,
        warningCode: data.warningCode ?? null,
        data,
      };
    }

    return { ok: true, data };
  } catch {
    return {
      ok: false,
      status: 0,
      message: 'Сервер недоступен. Проверьте, запущено ли приложение.',
    };
  }
}

export function fetchSalonInit() {
  return requestJson('/api/v1/salon/init');
}

export function fetchQuizOptions() {
  return requestJson('/api/v1/quiz/options');
}

export function submitQuizRecommend(payload) {
  return requestJson('/api/v1/quiz/recommend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchProfessions(schedulerKey) {
  return requestJson(`/api/v1/booking/professions?schedulerKey=${schedulerKey}`);
}

export function fetchSpecialists(schedulerKey, professionKey, serviceKeys) {
  const params = new URLSearchParams({ schedulerKey: String(schedulerKey) });
  if (professionKey) {
    params.set('professionKey', String(professionKey));
  }
  if (serviceKeys && serviceKeys.length > 0) {
    params.set('serviceKeys', serviceKeys.join(','));
  }
  return requestJson(`/api/v1/booking/specialists?${params.toString()}`);
}

export function fetchEmployeeDetails(employeeKey) {
  return requestJson(`/api/v1/booking/employees/${employeeKey}`);
}

export function fetchServices(schedulerKey, resourceKey, professionKey) {
  const params = new URLSearchParams({ schedulerKey: String(schedulerKey) });
  if (resourceKey) {
    params.set('resourceKey', String(resourceKey));
  }
  if (professionKey) {
    params.set('professionKey', String(professionKey));
  }
  return requestJson(`/api/v1/booking/services?${params.toString()}`);
}

export function fetchBlockedServices(payload) {
  return requestJson('/api/v1/booking/services/blocked', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchSchedule(schedulerKey, resourceKey, professionKey, serviceKeys) {
  const params = new URLSearchParams({ schedulerKey: String(schedulerKey) });
  if (resourceKey) {
    params.set('resourceKey', String(resourceKey));
  }
  if (professionKey) {
    params.set('professionKey', String(professionKey));
  }
  if (serviceKeys && serviceKeys.length > 0) {
    params.set('serviceKeys', serviceKeys.join(','));
  }
  return requestJson(`/api/v1/booking/schedule?${params.toString()}`);
}

export function createBooking(payload) {
  return requestJson('/api/v1/booking/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
