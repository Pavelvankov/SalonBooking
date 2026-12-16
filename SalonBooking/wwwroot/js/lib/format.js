const rubles = new Intl.NumberFormat('ru-RU');

export function formatRub(value) {
  return `${rubles.format(Math.round(value))} ₽`;
}

export function formatPriceRange(price, priceMax) {
  if (price === null || price === undefined) {
    return 'Цена не указана';
  }

  if (priceMax !== null && priceMax !== undefined && priceMax > price) {
    return `${rubles.format(Math.round(price))} – ${rubles.format(Math.round(priceMax))} ₽`;
  }

  return formatRub(price);
}

export function formatDuration(serviceTime) {
  if (!serviceTime || serviceTime === '00:00:00') {
    return '';
  }

  const parts = serviceTime.split(':');
  const hours = Number(parts[0] || 0);
  const minutes = Number(parts[1] || 0);

  if (hours > 0 && minutes > 0) {
    return `${hours} ч ${minutes} мин`;
  }
  if (hours > 0) {
    return `${hours} ч`;
  }
  if (minutes > 0) {
    return `${minutes} мин`;
  }
  return '';
}

export function getInitials(name) {
  if (!name) return 'ЛС';

  const clean = name.replace(/^\d+\.\s*/, '').split('/')[0].trim();
  const words = clean.split(/\s+/).filter((word) => /[а-яёa-z]/i.test(word));

  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return 'ЛС';
}

export function getMasterPhotoUrl(essence) {
  if (!essence) return null;

  if (essence.resource && essence.resource.photoExists) {
    return `/api/v1/salon/resource-photo/${essence.resource.key}`;
  }
  if (essence.employee && essence.employee.photoExists) {
    return `/api/v1/salon/employee-photo/${essence.employee.key}`;
  }
  return null;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
