import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { calculateRentalDays } from '@/lib/pricing';

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function rangeHasBlockedDate(
  start: string,
  end: string,
  blockedSet: Set<string>,
): boolean {
  const [sy, sm, sd] = start.split('-').map(Number);
  const [ey, em, ed] = end.split('-').map(Number);
  const cur = new Date(Date.UTC(sy, sm - 1, sd));
  const last = new Date(Date.UTC(ey, em - 1, ed));
  while (cur.getTime() <= last.getTime()) {
    const iso = toIsoDate(
      cur.getUTCFullYear(),
      cur.getUTCMonth(),
      cur.getUTCDate(),
    );
    if (blockedSet.has(iso)) return true;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return false;
}

interface AvailabilityCalendarProps {
  unavailableDates: string[];
  startDate: string | null;
  endDate: string | null;
  onSelectRange: (start: string | null, end: string | null) => void;
  onRangeBlocked?: () => void;
  minDays?: number;
  onBelowMinDays?: (minDays: number) => void;
}

export function AvailabilityCalendar({
  unavailableDates,
  startDate,
  endDate,
  onSelectRange,
  onRangeBlocked,
  minDays = 1,
  onBelowMinDays,
}: AvailabilityCalendarProps) {
  const colors = useColors();
  const todayIso = useMemo(() => getTodayIso(), []);
  const now = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState<number>(now.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(now.getMonth());

  const blockedSet = useMemo(
    () => new Set(unavailableDates),
    [unavailableDates],
  );

  const cells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const items: Array<{ key: string; day: number | null; iso: string | null }> =
      [];

    for (let i = 0; i < firstWeekday; i += 1) {
      items.push({ key: `pad-${i}`, day: null, iso: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const iso = toIsoDate(viewYear, viewMonth, day);
      items.push({ key: iso, day, iso });
    }
    return items;
  }, [viewYear, viewMonth]);

  const canGoPrev =
    viewYear > now.getFullYear() ||
    (viewYear === now.getFullYear() && viewMonth > now.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayPress = (iso: string) => {
    Haptics.selectionAsync().catch(() => {});

    if (!startDate || (startDate && endDate)) {
      onSelectRange(iso, null);
      return;
    }

    if (iso < startDate) {
      onSelectRange(iso, null);
      return;
    }

    if (rangeHasBlockedDate(startDate, iso, blockedSet)) {
      onRangeBlocked?.();
      onSelectRange(iso, null);
      return;
    }

    const days = calculateRentalDays(startDate, iso);
    if (minDays > 1 && days < minDays) {
      onBelowMinDays?.(minDays);
      return;
    }

    onSelectRange(startDate, iso);
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          onPress={handlePrevMonth}
          disabled={!canGoPrev}
          style={[
            styles.navBtn,
            {
              backgroundColor: colors.secondary,
              opacity: canGoPrev ? 1 : 0.35,
            },
          ]}
          testID="calendar-prev-month"
        >
          <Feather name="chevron-left" size={18} color={colors.foreground} />
        </Pressable>

        <Text style={[styles.monthLabel, { color: colors.foreground }]}>
          {MONTH_NAMES[viewMonth]} {viewYear}
        </Text>

        <Pressable
          onPress={handleNextMonth}
          style={[styles.navBtn, { backgroundColor: colors.secondary }]}
          testID="calendar-next-month"
        >
          <Feather name="chevron-right" size={18} color={colors.foreground} />
        </Pressable>
      </View>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((wd) => (
          <Text
            key={wd}
            style={[styles.weekdayText, { color: colors.mutedForeground }]}
          >
            {wd}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((cell) => {
          if (!cell.day || !cell.iso) {
            return <View key={cell.key} style={styles.dayCell} />;
          }

          const iso = cell.iso;
          const isPast = iso < todayIso;
          const isBlocked = blockedSet.has(iso);
          const disabled = isPast || isBlocked;

          const isStart = startDate === iso;
          const isEnd = endDate === iso;
          const isInRange =
            Boolean(startDate && endDate) &&
            iso > (startDate ?? '') &&
            iso < (endDate ?? '');

          let bgColor = 'transparent';
          let textColor = colors.foreground;

          if (isStart || isEnd) {
            bgColor = colors.primary;
            textColor = colors.primaryForeground;
          } else if (isInRange) {
            bgColor = colors.accent;
            textColor = colors.accentForeground;
          } else if (isBlocked) {
            bgColor = 'rgba(239, 68, 68, 0.16)';
            textColor = colors.destructive;
          } else if (isPast) {
            textColor = colors.mutedForeground;
          }

          return (
            <View key={cell.key} style={styles.dayCell}>
              <Pressable
                disabled={disabled}
                onPress={() => handleDayPress(iso)}
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: bgColor,
                    opacity: isPast ? 0.32 : 1,
                  },
                ]}
                testID={`calendar-day-${iso}`}
              >
                <Text
                  style={[
                    styles.dayText,
                    {
                      color: textColor,
                      fontFamily:
                        isStart || isEnd ? 'Inter_700Bold' : 'Inter_500Medium',
                      textDecorationLine: isBlocked ? 'line-through' : 'none',
                    },
                  ]}
                >
                  {cell.day}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      <View style={[styles.legend, { borderTopColor: colors.border }]}>
        <View style={styles.legendItem}>
          <View
            style={[styles.legendDot, { backgroundColor: colors.primary }]}
          />
          <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
            Seleccionado
          </Text>
        </View>
        {unavailableDates.length > 0 && (
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendDot,
                { backgroundColor: 'rgba(239, 68, 68, 0.5)' },
              ]}
            />
            <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
              Ocupado
            </Text>
          </View>
        )}
        {minDays > 1 && (
          <View style={[styles.legendItem, { marginLeft: 'auto' }]}>
            <Text
              style={[
                styles.legendText,
                { color: colors.primary, fontFamily: 'Inter_600SemiBold' },
              ]}
            >
              Mín. {minDays} días
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPill: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: {
    fontSize: 13,
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
});
