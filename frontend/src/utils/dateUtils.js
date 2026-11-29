/**
 * Date utility functions for TaskFlow and the Calendar page.
 * Demonstrates standard JavaScript Date manipulation without external heavy libraries.
 */

export function formatDate(dateString) {
  if (!dateString) return "No date";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "Invalid date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

export function formatDateTime(isoString) {
  if (!isoString) return "N/A";
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return "Invalid date";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

export function toInputDateFormat(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isOverdue(dueDate, status) {
  if (!dueDate || status === "completed") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

export function isDueSoon(dueDate, status, days = 3) {
  if (!dueDate || status === "completed") return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  
  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= days;
}

/**
 * Builds a 35 or 42 calendar grid matrix for a given year & month (0-indexed).
 * Returns array of objects { date, dayOfMonth, isCurrentMonth, isToday, dateString }
 */
export function getCalendarGrid(year, month) {
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  
  const startDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sunday
  const totalDaysInMonth = lastDayOfMonth.getDate();
  
  const prevMonthLastDay = new Date(year, month, 0).getDate();
  
  const days = [];
  
  // Previous month trailing days
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const day = prevMonthLastDay - i;
    const d = new Date(year, month - 1, day);
    days.push({
      date: d,
      dayOfMonth: day,
      isCurrentMonth: false,
      isToday: isSameDay(d, new Date()),
      dateString: toInputDateFormat(d)
    });
  }
  
  // Current month days
  for (let i = 1; i <= totalDaysInMonth; i++) {
    const d = new Date(year, month, i);
    days.push({
      date: d,
      dayOfMonth: i,
      isCurrentMonth: true,
      isToday: isSameDay(d, new Date()),
      dateString: toInputDateFormat(d)
    });
  }
  
  // Next month leading days to complete full weeks (up to 35 or 42)
  const remainingSlots = (days.length <= 35 ? 35 : 42) - days.length;
  for (let i = 1; i <= remainingSlots; i++) {
    const d = new Date(year, month + 1, i);
    days.push({
      date: d,
      dayOfMonth: i,
      isCurrentMonth: false,
      isToday: isSameDay(d, new Date()),
      dateString: toInputDateFormat(d)
    });
  }
  
  return days;
}

export function isSameDay(d1, d2) {
  if (!d1 || !d2) return false;
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

export function formatMonthYear(year, month) {
  const date = new Date(year, month, 1);
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date);
}
