// Theme Engine - Handles festival themes, weekly color rotation, and holiday detection

export interface ThemeOverride {
  name: string;
  emoji: string;
  primary: string;
  accent: string;
  ring: string;
  gradientPrimary: string;
  shadowGlow: string;
  // dark mode overrides
  darkPrimary?: string;
  darkAccent?: string;
}

// Festival/Holiday definitions (date format: MM-DD or dynamic)
interface Holiday {
  name: string;
  emoji: string;
  region: 'india' | 'global' | 'usa' | 'uk';
  // Fixed date holidays: month-day
  date?: string;
  // Dynamic holidays need a function
  getDates?: (year: number) => { start: Date; end: Date };
  // Duration in days (for fixed-date, centered on the date)
  duration: number;
  theme: ThemeOverride;
}

const holidays: Holiday[] = [
  // ===== INDIA =====
  {
    name: 'Republic Day', emoji: '🇮🇳', region: 'india', date: '01-26', duration: 3,
    theme: {
      name: 'Republic Day', emoji: '🇮🇳',
      primary: '24 70% 45%', accent: '120 60% 35%', ring: '24 70% 45%',
      gradientPrimary: 'linear-gradient(135deg, hsl(24 70% 45%), hsl(0 0% 100%), hsl(120 60% 35%))',
      shadowGlow: '0 0 24px hsl(24 70% 45% / 0.2)',
    }
  },
  {
    name: 'Holi', emoji: '🎨', region: 'india', date: '03-14', duration: 3,
    theme: {
      name: 'Holi', emoji: '🎨',
      primary: '280 80% 55%', accent: '50 90% 55%', ring: '280 80% 55%',
      gradientPrimary: 'linear-gradient(135deg, hsl(340 80% 55%), hsl(280 80% 55%), hsl(50 90% 55%), hsl(120 70% 50%))',
      shadowGlow: '0 0 24px hsl(280 80% 55% / 0.25)',
    }
  },
  {
    name: 'Independence Day', emoji: '🇮🇳', region: 'india', date: '08-15', duration: 3,
    theme: {
      name: 'Independence Day', emoji: '🇮🇳',
      primary: '24 80% 50%', accent: '120 60% 40%', ring: '24 80% 50%',
      gradientPrimary: 'linear-gradient(135deg, hsl(24 80% 50%), hsl(0 0% 95%), hsl(120 60% 40%))',
      shadowGlow: '0 0 24px hsl(24 80% 50% / 0.2)',
    }
  },
  {
    name: 'Gandhi Jayanti', emoji: '🕊️', region: 'india', date: '10-02', duration: 1,
    theme: {
      name: 'Gandhi Jayanti', emoji: '🕊️',
      primary: '45 30% 50%', accent: '30 40% 45%', ring: '45 30% 50%',
      gradientPrimary: 'linear-gradient(135deg, hsl(45 30% 50%), hsl(30 40% 45%))',
      shadowGlow: '0 0 24px hsl(45 30% 50% / 0.15)',
    }
  },
  {
    name: 'Dussehra', emoji: '🏹', region: 'india', date: '10-12', duration: 3,
    theme: {
      name: 'Dussehra', emoji: '🏹',
      primary: '15 85% 50%', accent: '45 90% 55%', ring: '15 85% 50%',
      gradientPrimary: 'linear-gradient(135deg, hsl(15 85% 50%), hsl(45 90% 55%), hsl(30 80% 45%))',
      shadowGlow: '0 0 24px hsl(15 85% 50% / 0.2)',
    }
  },
  {
    name: 'Diwali', emoji: '🪔', region: 'india', date: '10-20', duration: 5,
    theme: {
      name: 'Diwali', emoji: '🪔',
      primary: '45 95% 50%', accent: '15 90% 55%', ring: '45 95% 50%',
      gradientPrimary: 'linear-gradient(135deg, hsl(45 95% 50%), hsl(30 90% 50%), hsl(15 85% 55%))',
      shadowGlow: '0 0 30px hsl(45 95% 50% / 0.3)',
      darkPrimary: '45 90% 55%', darkAccent: '15 85% 60%',
    }
  },
  {
    name: 'Navratri', emoji: '🔱', region: 'india', date: '10-03', duration: 9,
    theme: {
      name: 'Navratri', emoji: '🔱',
      primary: '340 75% 50%', accent: '280 65% 55%', ring: '340 75% 50%',
      gradientPrimary: 'linear-gradient(135deg, hsl(340 75% 50%), hsl(280 65% 55%), hsl(45 80% 55%))',
      shadowGlow: '0 0 24px hsl(340 75% 50% / 0.2)',
    }
  },
  {
    name: 'Makar Sankranti', emoji: '🪁', region: 'india', date: '01-14', duration: 2,
    theme: {
      name: 'Makar Sankranti', emoji: '🪁',
      primary: '200 80% 50%', accent: '45 85% 55%', ring: '200 80% 50%',
      gradientPrimary: 'linear-gradient(135deg, hsl(200 80% 50%), hsl(45 85% 55%))',
      shadowGlow: '0 0 24px hsl(200 80% 50% / 0.2)',
    }
  },
  {
    name: 'Raksha Bandhan', emoji: '🧵', region: 'india', date: '08-09', duration: 1,
    theme: {
      name: 'Raksha Bandhan', emoji: '🧵',
      primary: '300 70% 55%', accent: '340 75% 50%', ring: '300 70% 55%',
      gradientPrimary: 'linear-gradient(135deg, hsl(300 70% 55%), hsl(340 75% 50%))',
      shadowGlow: '0 0 24px hsl(300 70% 55% / 0.2)',
    }
  },
  {
    name: 'Ganesh Chaturthi', emoji: '🐘', region: 'india', date: '08-27', duration: 10,
    theme: {
      name: 'Ganesh Chaturthi', emoji: '🐘',
      primary: '15 80% 55%', accent: '45 85% 50%', ring: '15 80% 55%',
      gradientPrimary: 'linear-gradient(135deg, hsl(15 80% 55%), hsl(45 85% 50%), hsl(30 80% 48%))',
      shadowGlow: '0 0 24px hsl(15 80% 55% / 0.2)',
    }
  },
  // ===== GLOBAL =====
  {
    name: 'New Year', emoji: '🎆', region: 'global', date: '01-01', duration: 3,
    theme: {
      name: 'New Year', emoji: '🎆',
      primary: '45 90% 50%', accent: '280 70% 55%', ring: '45 90% 50%',
      gradientPrimary: 'linear-gradient(135deg, hsl(45 90% 50%), hsl(280 70% 55%), hsl(200 80% 50%))',
      shadowGlow: '0 0 30px hsl(45 90% 50% / 0.25)',
    }
  },
  {
    name: 'Valentine\'s Day', emoji: '❤️', region: 'global', date: '02-14', duration: 2,
    theme: {
      name: 'Valentine\'s Day', emoji: '❤️',
      primary: '340 85% 55%', accent: '350 80% 65%', ring: '340 85% 55%',
      gradientPrimary: 'linear-gradient(135deg, hsl(340 85% 55%), hsl(350 80% 65%), hsl(330 75% 50%))',
      shadowGlow: '0 0 24px hsl(340 85% 55% / 0.25)',
    }
  },
  {
    name: 'Earth Day', emoji: '🌍', region: 'global', date: '04-22', duration: 1,
    theme: {
      name: 'Earth Day', emoji: '🌍',
      primary: '140 65% 40%', accent: '180 60% 45%', ring: '140 65% 40%',
      gradientPrimary: 'linear-gradient(135deg, hsl(140 65% 40%), hsl(180 60% 45%))',
      shadowGlow: '0 0 24px hsl(140 65% 40% / 0.2)',
    }
  },
  {
    name: 'Halloween', emoji: '🎃', region: 'global', date: '10-31', duration: 3,
    theme: {
      name: 'Halloween', emoji: '🎃',
      primary: '25 95% 50%', accent: '280 60% 40%', ring: '25 95% 50%',
      gradientPrimary: 'linear-gradient(135deg, hsl(25 95% 50%), hsl(280 60% 40%), hsl(0 0% 10%))',
      shadowGlow: '0 0 30px hsl(25 95% 50% / 0.3)',
    }
  },
  {
    name: 'Christmas', emoji: '🎄', region: 'global', date: '12-25', duration: 5,
    theme: {
      name: 'Christmas', emoji: '🎄',
      primary: '0 75% 45%', accent: '140 70% 35%', ring: '0 75% 45%',
      gradientPrimary: 'linear-gradient(135deg, hsl(0 75% 45%), hsl(140 70% 35%), hsl(45 90% 50%))',
      shadowGlow: '0 0 24px hsl(0 75% 45% / 0.2)',
    }
  },
  // ===== USA =====
  {
    name: 'Thanksgiving', emoji: '🦃', region: 'usa', date: '11-28', duration: 2,
    theme: {
      name: 'Thanksgiving', emoji: '🦃',
      primary: '30 70% 45%', accent: '15 65% 40%', ring: '30 70% 45%',
      gradientPrimary: 'linear-gradient(135deg, hsl(30 70% 45%), hsl(15 65% 40%), hsl(45 75% 50%))',
      shadowGlow: '0 0 24px hsl(30 70% 45% / 0.2)',
    }
  },
  {
    name: 'July 4th', emoji: '🇺🇸', region: 'usa', date: '07-04', duration: 2,
    theme: {
      name: 'July 4th', emoji: '🇺🇸',
      primary: '220 80% 45%', accent: '0 80% 50%', ring: '220 80% 45%',
      gradientPrimary: 'linear-gradient(135deg, hsl(0 80% 50%), hsl(0 0% 95%), hsl(220 80% 45%))',
      shadowGlow: '0 0 24px hsl(220 80% 45% / 0.2)',
    }
  },
];

// Weekly color palettes that rotate automatically
const weeklyPalettes: { primary: string; accent: string; ring: string; name: string }[] = [
  { name: 'Ocean', primary: '187 100% 42%', accent: '4 80% 62%', ring: '187 100% 42%' },         // Default
  { name: 'Sunset', primary: '15 85% 55%', accent: '340 75% 55%', ring: '15 85% 55%' },
  { name: 'Forest', primary: '155 65% 40%', accent: '45 80% 55%', ring: '155 65% 40%' },
  { name: 'Royal', primary: '260 70% 55%', accent: '45 90% 55%', ring: '260 70% 55%' },
  { name: 'Cherry', primary: '345 80% 50%', accent: '200 75% 50%', ring: '345 80% 50%' },
  { name: 'Midnight', primary: '220 75% 50%', accent: '280 65% 55%', ring: '220 75% 50%' },
  { name: 'Amber', primary: '38 90% 50%', accent: '15 80% 55%', ring: '38 90% 50%' },
  { name: 'Teal', primary: '175 70% 40%', accent: '330 70% 55%', ring: '175 70% 40%' },
];

function isDateInRange(now: Date, targetMonth: number, targetDay: number, durationDays: number): boolean {
  const year = now.getFullYear();
  const start = new Date(year, targetMonth - 1, targetDay);
  start.setDate(start.getDate() - Math.floor(durationDays / 2));
  const end = new Date(year, targetMonth - 1, targetDay);
  end.setDate(end.getDate() + Math.ceil(durationDays / 2));
  return now >= start && now <= end;
}

export function getActiveTheme(): { theme: ThemeOverride | null; weeklyPalette: typeof weeklyPalettes[0]; festivalBanner: string | null } {
  const now = new Date();

  // Check for active festival/holiday (priority over weekly)
  for (const holiday of holidays) {
    if (holiday.date) {
      const [month, day] = holiday.date.split('-').map(Number);
      if (isDateInRange(now, month, day, holiday.duration)) {
        const weekNum = getWeekNumber(now);
        return {
          theme: holiday.theme,
          weeklyPalette: weeklyPalettes[weekNum % weeklyPalettes.length],
          festivalBanner: `${holiday.theme.emoji} ${holiday.name} Special! ${holiday.theme.emoji}`,
        };
      }
    }
  }

  // No festival active — use weekly rotation
  const weekNum = getWeekNumber(now);
  const palette = weeklyPalettes[weekNum % weeklyPalettes.length];

  return { theme: null, weeklyPalette: palette, festivalBanner: null };
}

function getWeekNumber(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / (7 * 24 * 60 * 60 * 1000));
}

export function applyTheme(root: HTMLElement) {
  const { theme, weeklyPalette } = getActiveTheme();

  if (theme) {
    // Festival theme overrides
    root.style.setProperty('--primary', theme.primary);
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--ring', theme.ring);
    root.style.setProperty('--gradient-primary', theme.gradientPrimary);
    root.style.setProperty('--shadow-glow', theme.shadowGlow);
    root.style.setProperty('--sidebar-primary', theme.primary);
    root.style.setProperty('--sidebar-ring', theme.ring);
  } else {
    // Weekly palette
    root.style.setProperty('--primary', weeklyPalette.primary);
    root.style.setProperty('--accent', weeklyPalette.accent);
    root.style.setProperty('--ring', weeklyPalette.ring);
    root.style.setProperty('--sidebar-primary', weeklyPalette.primary);
    root.style.setProperty('--sidebar-ring', weeklyPalette.ring);
    // Generate gradient from weekly primary
    const hue = parseInt(weeklyPalette.primary.split(' ')[0]);
    root.style.setProperty('--gradient-primary', `linear-gradient(135deg, hsl(${weeklyPalette.primary}), hsl(${(hue + 25) % 360} 80% 52%), hsl(${(hue + 55) % 360} 65% 55%))`);
    root.style.setProperty('--shadow-glow', `0 0 24px hsl(${weeklyPalette.primary} / 0.15)`);
  }
}

export function getCurrentWeekPaletteName(): string {
  const { theme, weeklyPalette } = getActiveTheme();
  return theme ? theme.name : `Weekly: ${weeklyPalette.name}`;
}
