/**
 * Shared helpers for event banners, local date boundaries, and student pass stats.
 */

export const FALLBACK_EVENT_IMAGES = {
  Technical:
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
  Cultural:
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
  Sports:
    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
  Workshops:
    'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=1200&q=80',
  Clubs:
    'https://images.unsplash.com/photo-1452587925148-ce544e77e70d?auto=format&fit=crop&w=1200&q=80',
};

export function getEventFallbackImage(category) {
  return FALLBACK_EVENT_IMAGES[category] || FALLBACK_EVENT_IMAGES.Technical;
}

/**
 * Returns YYYY-MM-DD in the user's LOCAL timezone (avoids UTC drift around midnight).
 */
export function getLocalDateString(offsetDays = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (offsetDays !== 0) {
    d.setDate(d.getDate() + offsetDays);
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Computes consistent pass stats shared across Student Dashboard and My Passes.
 */
export function computeStudentPassStats(registrations, openEventsCount = 0) {
  const today = getLocalDateString(0);
  const in30Days = getLocalDateString(30);
  const validRegs = (registrations || []).filter((r) => r?.status === 'confirmed' && r?.events);

  const upcoming30 = validRegs.filter((r) => {
    const eventDate = r.events?.event_date;
    return eventDate && eventDate >= today && eventDate <= in30Days;
  }).length;

  return {
    confirmed: validRegs.length,
    upcoming30,
    openEvents: openEventsCount,
  };
}
