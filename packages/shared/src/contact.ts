export const PHONE_PATTERN = /^\+998\d{9}$/;

/** Accepts "+998 90 123 45 67", "998901234567" or "901234567"; returns null when it is not an Uzbek number. */
export function normalizePhone(input: string): string | null {
  if (/[^\d\s()+-]/.test(input)) return null;
  const digits = input.replace(/\D/g, '');
  const full = digits.length === 9 ? `+998${digits}` : `+${digits}`;
  return PHONE_PATTERN.test(full) ? full : null;
}

export const DISTRICTS = [
  { id: 'bektemir', uz: 'Bektemir tumani', ru: 'Бектемирский район' },
  { id: 'chilonzor', uz: 'Chilonzor tumani', ru: 'Чиланзарский район' },
  { id: 'mirobod', uz: 'Mirobod tumani', ru: 'Мирабадский район' },
  { id: 'mirzo-ulugbek', uz: 'Mirzo Ulug‘bek tumani', ru: 'Мирзо-Улугбекский район' },
  { id: 'olmazor', uz: 'Olmazor tumani', ru: 'Алмазарский район' },
  { id: 'sergeli', uz: 'Sergeli tumani', ru: 'Сергелийский район' },
  { id: 'shayxontohur', uz: 'Shayxontohur tumani', ru: 'Шайхантахурский район' },
  { id: 'uchtepa', uz: 'Uchtepa tumani', ru: 'Учтепинский район' },
  { id: 'yakkasaroy', uz: 'Yakkasaroy tumani', ru: 'Яккасарайский район' },
  { id: 'yangihayot', uz: 'Yangihayot tumani', ru: 'Янгихаётский район' },
  { id: 'yashnobod', uz: 'Yashnobod tumani', ru: 'Яшнабадский район' },
  { id: 'yunusobod', uz: 'Yunusobod tumani', ru: 'Юнусабадский район' },
] as const;

/** A box around Tashkent city, used to reject pins that are clearly elsewhere. */
export const TASHKENT_BOUNDS = { south: 41.16, west: 69.11, north: 41.42, east: 69.45 } as const;

export function inTashkent(lat: number, lng: number): boolean {
  const b = TASHKENT_BOUNDS;
  return lat >= b.south && lat <= b.north && lng >= b.west && lng <= b.east;
}
