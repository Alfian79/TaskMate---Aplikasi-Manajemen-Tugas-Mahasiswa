// CUSTOM FUNCTIONS tanggal & waktu (Modul 1): dipakai form tugas, kartu tugas, dan pengingat.
// Ditulis manual (tanpa library) supaya tampil sama di semua perangkat.

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAY_NAMES_LONG = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTH_NAMES_LONG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function pad(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// Menggabungkan tanggal (hari) dengan jam & menit menjadi satu objek Date
export function combineDateAndTime(day: Date, hour: number, minute: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute, 0, 0);
}

export function formatTime(date: Date): string {
  return `${pad(date.getHours())}.${pad(date.getMinutes())}`;
}

// "Hari ini" / "Besok" / "Rab, 18 Des"
export function formatDayLabel(date: Date, now: Date = new Date()): string {
  const today = startOfDay(now);
  if (isSameDay(date, today)) return "Hari ini";
  if (isSameDay(date, addDays(today, 1))) return "Besok";
  return `${DAY_NAMES[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`;
}

// "Besok, 13.00"
export function formatDue(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  return `${formatDayLabel(date, now)}, ${formatTime(date)}`;
}

// "Rabu, 16 Desember" untuk sapaan di Home
export function formatFullDate(date: Date): string {
  return `${DAY_NAMES_LONG[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES_LONG[date.getMonth()]}`;
}

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

export type CountdownTone = "overdue" | "soon" | "later";

// Hitung mundur menuju deadline: "3 jam lagi", "2 hari lagi", "Terlewat"
export function getCountdown(
  iso: string,
  now: Date = new Date(),
): { label: string; tone: CountdownTone } {
  const diffMs = new Date(iso).getTime() - now.getTime();
  if (diffMs < 0) return { label: "Terlewat", tone: "overdue" };

  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return { label: `${Math.max(minutes, 1)} menit lagi`, tone: "soon" };

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { label: `${hours} jam lagi`, tone: "soon" };

  const days = Math.floor(hours / 24);
  if (days < 7) return { label: `${days} hari lagi`, tone: "later" };

  return { label: `${Math.floor(days / 7)} minggu lagi`, tone: "later" };
}

export type DayOption = { date: Date; top: string; bottom: string };

// 7 hari ke depan untuk chip pilihan tanggal di form tugas
export function buildDayOptions(count: number = 7, now: Date = new Date()): DayOption[] {
  const today = startOfDay(now);
  const options: DayOption[] = [];
  for (let i = 0; i < count; i++) {
    const date = addDays(today, i);
    options.push({
      date,
      top: i === 0 ? "Hari ini" : i === 1 ? "Besok" : DAY_NAMES[date.getDay()],
      bottom: `${date.getDate()} ${MONTH_NAMES[date.getMonth()]}`,
    });
  }
  return options;
}
