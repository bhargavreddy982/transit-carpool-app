// Generates time-of-day options in 5-minute increments, e.g. for a <select>.
// value is 24-hour "HH:MM" (matches how times are stored/sorted elsewhere in the app),
// label is a friendlier 12-hour display string.
export function generateTimeOptions({ startHour = 5, endHour = 23, stepMinutes = 5 } = {}) {
  const options = [];
  for (let h = startHour; h <= endHour; h++) {
    for (let m = 0; m < 60; m += stepMinutes) {
      const value = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      const period = h < 12 ? "AM" : "PM";
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      const label = `${hour12}:${String(m).padStart(2, "0")} ${period}`;
      options.push({ value, label });
    }
  }
  return options;
}
