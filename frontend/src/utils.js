// کمک‌تک‌های عمومی: مبالغ، تاریخ جلالی، اعلان‌ها
import jalaali from 'jalaali-js'

export function fmtMoney (value) {
  const n = Number(value || 0)
  return n.toLocaleString('en-US', { maximumFractionDigits: 0 })
}

export function balanceText (value) {
  const v = Number(value || 0)
  if (v < 0) return 'بدهکار'
  if (v > 0) return 'بستانکار'
  return ''
}

const pad = (n) => String(n).padStart(2, '0')

// "YYYY-MM-DD[ HH:mm[:ss]]" (میلادی) → "jYYYY/jMM/jDD" یا "HH:mm jYYYY/jMM/jDD"
export function fmtJalali (dateLike, withTime = true) {
  if (!dateLike) return ''
  const d = new Date(String(dateLike).replace(' ', 'T'))
  if (isNaN(d.getTime())) return String(dateLike)
  const j = jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate())
  const date = `${j.jy}/${pad(j.jm)}/${pad(j.jd)}`
  return withTime ? `${pad(d.getHours())}:${pad(d.getMinutes())} ${date}` : date
}

const WEEKDAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه', 'شنبه']
export function weekdayFa (dateLike) {
  const d = new Date(String(dateLike).replace(' ', 'T'))
  if (isNaN(d.getTime())) return ''
  return WEEKDAYS[d.getDay()]
}

// "YYYY-MM-DD[ HH:mm]" ← تاریخ جلالی + ساعت
export function toGregorian (jy, jm, jd, h = 0, mi = 0) {
  const g = jalaali.toGregorian(jy, jm, jd)
  return `${g.gy}-${pad(g.gm)}-${pad(g.gd)} ${pad(h)}:${pad(mi)}`
}

export function parseAny (dateLike) {
  if (!dateLike) return null
  const d = new Date(String(dateLike).replace(' ', 'T'))
  return isNaN(d.getTime()) ? null : d
}

export function todayJalali () {
  const d = new Date()
  return jalaali.toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate())
}

// ---------------- اعلان‌ها (toast) ----------------
import { reactive } from 'vue'
export const toasts = reactive({ list: [] })
let toastId = 0
export function notify (title, message, type = 'success') {
  const id = ++toastId
  toasts.list.push({ id, title, message, type })
  setTimeout(() => {
    const i = toasts.list.findIndex(t => t.id === id)
    if (i >= 0) toasts.list.splice(i, 1)
  }, 4500)
}
