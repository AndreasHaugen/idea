import React, { useState, useMemo } from 'react';
import type { Tracker, YearInPixelsProps, DayData } from '../types';

/**
 * YearInPixels Component
 *
 * A grid-based visualization showing a full year of data in a "bullet journal" style.
 * Each day is a small colored square, arranged in a 31x12 grid (days x months).
 *
 * Features:
 * - Compact grid layout for quick pattern recognition
 * - Hover tooltips with date and value details
 * - Color intensity based on value magnitude
 * - Month and day labels
 */

const MONTHS = [
  'J', 'F', 'M', 'A', 'M', 'J',
  'J', 'A', 'S', 'O', 'N', 'D',
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/**
 * Calculate color based on tracker value
 */
const getColorForValue = (
  value: unknown,
  tracker: Tracker
): string => {
  if (value === undefined || value === null) return '#f9fafb';

  const config = tracker.config;

  if (tracker.type === 'boolean') {
    return value ? tracker.color : '#e5e7eb';
  }

  let normalizedValue: number;

  if (tracker.type === 'emoji') {
    if (config.type !== 'emoji') return '#f9fafb';
    const minVal = Math.min(...config.options.map((o) => o.value));
    const maxVal = Math.max(...config.options.map((o) => o.value));
    normalizedValue = ((value as number) - minVal) / (maxVal - minVal);
  } else if (tracker.type === 'scale' || tracker.type === 'duration') {
    if (config.type !== 'scale' && config.type !== 'duration') return '#f9fafb';
    normalizedValue = ((value as number) - config.min) / (config.max - config.min);
  } else if (tracker.type === 'number') {
    if (config.type !== 'number') return '#f9fafb';
    normalizedValue = Math.min((value as number) / config.max, 1);
  } else {
    return '#f9fafb';
  }

  // Clamp normalized value between 0 and 1
  normalizedValue = Math.max(0, Math.min(1, normalizedValue));
  const opacity = 0.15 + normalizedValue * 0.85;
  const opacityHex = Math.round(opacity * 255)
    .toString(16)
    .padStart(2, '0');

  return `${tracker.color}${opacityHex}`;
};

/**
 * Format value for display
 */
const formatValue = (value: unknown, tracker: Tracker): string => {
  if (value === undefined) return '—';

  const config = tracker.config;

  if (tracker.type === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (tracker.type === 'emoji' && config.type === 'emoji') {
    const option = config.options.find((o) => o.value === value);
    return option ? option.emoji : String(value);
  }

  if (
    (tracker.type === 'scale' || tracker.type === 'number') &&
    (config.type === 'scale' || config.type === 'number')
  ) {
    return `${value}${config.unit || ''}`;
  }

  if (tracker.type === 'duration' && config.type === 'duration') {
    return `${value} ${config.format}`;
  }

  return String(value);
};

export const YearInPixels: React.FC<YearInPixelsProps> = ({
  data,
  tracker,
  year = new Date().getFullYear(),
}) => {
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null);

  // Generate grid data for the entire year
  const gridData = useMemo((): (DayData | null)[][] => {
    const grid: (DayData | null)[][] = [];

    for (let month = 0; month < 12; month++) {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const monthData: (DayData | null)[] = [];

      for (let day = 1; day <= 31; day++) {
        if (day <= daysInMonth) {
          const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(
            day
          ).padStart(2, '0')}`;
          const dayEntry = data[date];
          const value = dayEntry?.[tracker.id];

          monthData.push({
            date,
            day,
            month,
            value,
          });
        } else {
          monthData.push(null);
        }
      }
      grid.push(monthData);
    }
    return grid;
  }, [data, tracker.id, year]);

  // Calculate statistics
  const totalTracked = gridData
    .flat()
    .filter((d) => d !== null && d.value !== undefined).length;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
          style={{ backgroundColor: `${tracker.color}20` }}
        >
          {tracker.icon}
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">{tracker.name}</h3>
          <p className="text-sm text-gray-500">
            {year} Year in Pixels • {totalTracked} days tracked
          </p>
        </div>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-fit">
          {/* Month headers */}
          <div className="flex gap-1 mb-2 pl-8">
            {MONTHS.map((month, idx) => (
              <div
                key={month + idx}
                className="w-6 text-center text-xs text-gray-400 font-medium"
                title={MONTH_NAMES[idx]}
              >
                {month}
              </div>
            ))}
          </div>

          {/* Day rows */}
          {Array.from({ length: 31 }, (_, dayIndex) => (
            <div key={dayIndex} className="flex gap-1 items-center">
              {/* Day number label */}
              <div className="w-6 text-right text-xs text-gray-400 pr-2">
                {dayIndex + 1}
              </div>

              {/* Month cells */}
              {gridData.map((monthData, monthIndex) => {
                const dayData = monthData[dayIndex];

                if (!dayData) {
                  // Empty cell for days that don't exist in this month
                  return (
                    <div
                      key={`empty-${monthIndex}-${dayIndex}`}
                      className="w-6 h-6"
                    />
                  );
                }

                return (
                  <div
                    key={dayData.date}
                    className="w-6 h-6 rounded-md cursor-pointer transition-transform hover:scale-125 hover:z-10 relative"
                    style={{
                      backgroundColor: getColorForValue(dayData.value, tracker),
                    }}
                    onMouseEnter={() => setHoveredDay(dayData)}
                    onMouseLeave={() => setHoveredDay(null)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip */}
      <div
        className={`mt-4 p-3 bg-gray-50 rounded-xl text-center transition-all duration-200 ${
          hoveredDay ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ minHeight: '60px' }}
      >
        {hoveredDay && (
          <>
            <p className="text-sm text-gray-500">
              {new Date(hoveredDay.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                weekday: 'short',
              })}
            </p>
            <p className="font-semibold text-lg mt-1">
              {formatValue(hoveredDay.value, tracker)}
            </p>
          </>
        )}
      </div>

      {/* Legend */}
      <div className="mt-6 flex flex-wrap justify-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gray-100 border border-gray-200" />
          <span className="text-xs text-gray-500">No data</span>
        </div>
        <div className="flex items-center gap-1">
          {[0.2, 0.4, 0.6, 0.8, 1.0].map((opacity) => (
            <div
              key={opacity}
              className="w-4 h-4 rounded"
              style={{
                backgroundColor: `${tracker.color}${Math.round(opacity * 255)
                  .toString(16)
                  .padStart(2, '0')}`,
              }}
            />
          ))}
          <span className="text-xs text-gray-500 ml-1">Low → High</span>
        </div>
      </div>
    </div>
  );
};

export default YearInPixels;
