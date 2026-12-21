/**
 * Compact Chinese Lunar Calendar converter (1900 - 2100)
 * Offline, zero dependencies.
 */
(function (global) {
  // Each hex encodes leap month (bits 0..3), 12 regular months length (bits 4..15, 1=30, 0=29),
  // and leap month length (bit 16, 1=30, 0=29).
  const LUNAR_INFO = [
    0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
    0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
    0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
    0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
    0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
    0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
    0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
    0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
    0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
    0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0,
    0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
    0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
    0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
    0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
    0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
    0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
    0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
    0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
    0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
    0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
    0x0d520
  ];

  const MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  const DAY_PREFIX = ['初', '十', '廿', '三'];
  const DAY_DIGITS = ['十', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

  function leapMonth(year) {
    return LUNAR_INFO[year - 1900] & 0xf;
  }

  function leapDays(year) {
    if (leapMonth(year)) {
      return (LUNAR_INFO[year - 1900] & 0x10000) ? 30 : 29;
    }
    return 0;
  }

  function monthDays(year, month) {
    return (LUNAR_INFO[year - 1900] & (0x10000 >> month)) ? 30 : 29;
  }

  function lunarYearDays(year) {
    let sum = 348;
    for (let i = 0x8000; i > 0x8; i >>= 1) {
      sum += (LUNAR_INFO[year - 1900] & i) ? 1 : 0;
    }
    return sum + leapDays(year);
  }

  function formatLunarDay(day) {
    if (day === 10) return '初十';
    if (day === 20) return '二十';
    if (day === 30) return '三十';
    return DAY_PREFIX[Math.floor(day / 10)] + DAY_DIGITS[day % 10];
  }

  function formatLunarMonth(month, isLeap) {
    return (isLeap ? '闰' : '') + MONTH_NAMES[month - 1] + '月';
  }

  function solarToLunar(y, m, d) {
    const baseDate = Date.UTC(1900, 0, 31);
    const targetDate = Date.UTC(y, m - 1, d);
    let offset = Math.round((targetDate - baseDate) / 86400000);
    if (offset < 0 || y > 2100) return null;

    let year = 1900;
    let temp = 0;
    for (; year < 2101 && offset > 0; year++) {
      temp = lunarYearDays(year);
      offset -= temp;
    }
    if (offset < 0) {
      offset += temp;
      year--;
    }

    const leap = leapMonth(year);
    let isLeap = false;
    let month = 1;
    for (; month < 13 && offset > 0; month++) {
      if (leap > 0 && month === leap + 1 && !isLeap) {
        month--;
        isLeap = true;
        temp = leapDays(year);
      } else {
        temp = monthDays(year, month);
      }
      if (isLeap && month === leap + 1) isLeap = false;
      offset -= temp;
    }
    if (offset === 0 && leap > 0 && month === leap + 1) {
      if (isLeap) {
        isLeap = false;
      } else {
        isLeap = true;
        month--;
      }
    }
    if (offset < 0) {
      offset += temp;
      month--;
    }
    const day = offset + 1;
    const monthName = formatLunarMonth(month, isLeap);
    const dayName = formatLunarDay(day);
    return {
      year,
      month,
      day,
      isLeap,
      monthName,
      dayName,
      label: monthName + dayName
    };
  }

  function lunarToSolar(year, month, day, isLeap) {
    if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 30) {
      return null;
    }
    const leap = leapMonth(year);
    const useLeap = Boolean(isLeap && leap === month);
    const maxDay = useLeap ? leapDays(year) : monthDays(year, month);
    const clampedDay = Math.min(day, maxDay);

    let offset = 0;
    for (let y = 1900; y < year; y++) {
      offset += lunarYearDays(y);
    }
    for (let m = 1; m < month; m++) {
      offset += monthDays(year, m);
      if (leap > 0 && m === leap) {
        offset += leapDays(year);
      }
    }
    if (useLeap) {
      offset += monthDays(year, month);
    }
    offset += clampedDay - 1;

    const ms = Date.UTC(1900, 0, 31) + offset * 86400000;
    const dt = new Date(ms);
    return {
      year: dt.getUTCFullYear(),
      month: dt.getUTCMonth() + 1,
      day: dt.getUTCDate()
    };
  }

  function getNextLunarOccurrence(month, day, isLeap, fromDate) {
    const startYear = fromDate.getFullYear();
    const todayMs = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    for (let y = startYear - 1; y <= startYear + 2; y++) {
      const s = lunarToSolar(y, month, day, isLeap);
      if (!s) continue;
      const ms = Date.UTC(s.year, s.month - 1, s.day);
      if (ms >= todayMs) {
        return new Date(s.year, s.month - 1, s.day);
      }
    }
    return null;
  }

  global.LunarCalendar = {
    MONTH_NAMES,
    DAY_PREFIX,
    formatLunarDay,
    formatLunarMonth,
    solarToLunar,
    lunarToSolar,
    getNextLunarOccurrence,
    leapMonth
  };
})(window);
