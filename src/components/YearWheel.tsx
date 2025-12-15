import React, { useState, useMemo } from 'react';
import type { Tracker, YearWheelProps, DayData } from '../types';

/**
 * YearWheel Component
 *
 * A circular calendar visualization showing a full year of data for a single tracker.
 * Each day is represented as an arc segment, colored by the tracker value intensity.
 *
 * Features:
 * - 365 days displayed in a circular format
 * - Month labels around the perimeter
 * - Hover tooltips showing date and value
 * - Color intensity based on value magnitude
 * - Central statistics display
 */

interface WheelDayData extends DayData {
  dayIndex: number;
  color: string;
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Calculate color based on tracker value
 */
const getColorForValue = (
  value: unknown,
  tracker: Tracker
): string => {
  if (value === undefined || value === null) return '#f3f4f6';

  const config = tracker.config;

  if (tracker.type === 'boolean') {
    return value ? tracker.color : '#e5e7eb';
  }

  let normalizedValue: number;

  if (tracker.type === 'emoji') {
    if (config.type !== 'emoji') return '#f3f4f6';
    const minVal = Math.min(...config.options.map((o) => o.value));
    const maxVal = Math.max(...config.options.map((o) => o.value));
    normalizedValue = ((value as number) - minVal) / (maxVal - minVal);
  } else if (tracker.type === 'scale' || tracker.type === 'duration') {
    if (config.type !== 'scale' && config.type !== 'duration') return '#f3f4f6';
    normalizedValue = ((value as number) - config.min) / (config.max - config.min);
  } else if (tracker.type === 'number') {
    if (config.type !== 'number') return '#f3f4f6';
    normalizedValue = Math.min((value as number) / config.max, 1);
  } else {
    return '#f3f4f6';
  }

  // Clamp normalized value between 0 and 1
  normalizedValue = Math.max(0, Math.min(1, normalizedValue));
  const opacity = 0.2 + normalizedValue * 0.8;
  const opacityHex = Math.round(opacity * 255)
    .toString(16)
    .padStart(2, '0');

  return `${tracker.color}${opacityHex}`;
};

/**
 * Convert polar coordinates to cartesian
 */
const polarToCartesian = (
  centerX: number,
  centerY: number,
  angle: number,
  radius: number
): { x: number; y: number } => {
  const rad = ((angle - 90) * Math.PI) / 180;
  return {
    x: centerX + radius * Math.cos(rad),
    y: centerY + radius * Math.sin(rad),
  };
};

/**
 * Create SVG arc path
 */
const createArcPath = (
  centerX: number,
  centerY: number,
  startAngle: number,
  endAngle: number,
  innerR: number,
  outerR: number
): string => {
  const start1 = polarToCartesian(centerX, centerY, startAngle, outerR);
  const end1 = polarToCartesian(centerX, centerY, endAngle, outerR);
  const start2 = polarToCartesian(centerX, centerY, endAngle, innerR);
  const end2 = polarToCartesian(centerX, centerY, startAngle, innerR);

  const largeArc = endAngle - startAngle > 180 ? 1 : 0;

  return `M ${start1.x} ${start1.y}
          A ${outerR} ${outerR} 0 ${largeArc} 1 ${end1.x} ${end1.y}
          L ${start2.x} ${start2.y}
          A ${innerR} ${innerR} 0 ${largeArc} 0 ${end2.x} ${end2.y} Z`;
};

/**
 * Format value for display
 */
const formatValue = (value: unknown, tracker: Tracker): string => {
  if (value === undefined) return 'No data';

  const config = tracker.config;

  if (tracker.type === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  if (tracker.type === 'emoji' && config.type === 'emoji') {
    const option = config.options.find((o) => o.value === value);
    return option ? `${option.emoji} ${option.label}` : String(value);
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

export const YearWheel: React.FC<YearWheelProps> = ({
  data,
  tracker,
  year = new Date().getFullYear(),
}) => {
  const [hoveredDay, setHoveredDay] = useState<WheelDayData | null>(null);

  // Generate wheel data for the entire year
  const wheelData = useMemo((): WheelDayData[] => {
    const result: WheelDayData[] = [];
    let dayIndex = 0;

    for (let month = 0; month < 12; month++) {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(
          day
        ).padStart(2, '0')}`;
        const dayData = data[date];
        const value = dayData?.[tracker.id];

        result.push({
          date,
          day,
          month,
          value,
          dayIndex,
          color: getColorForValue(value, tracker),
        });
        dayIndex++;
      }
    }
    return result;
  }, [data, tracker, year]);

  // Calculate statistics
  const trackedDays = wheelData.filter((d) => d.value !== undefined).length;

  // SVG dimensions
  const svgSize = 320;
  const centerX = svgSize / 2;
  const centerY = svgSize / 2;
  const innerRadius = 80;
  const outerRadius = 140;
  const totalDays = wheelData.length;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
            style={{ backgroundColor: `${tracker.color}20` }}
          >
            {tracker.icon}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{tracker.name}</h3>
            <p className="text-sm text-gray-500">{year} Overview</p>
          </div>
        </div>
      </div>

      {/* Wheel */}
      <div className="flex justify-center">
        <svg
          width={svgSize}
          height={svgSize}
          className="overflow-visible"
          role="img"
          aria-label={`Year wheel visualization for ${tracker.name}`}
        >
          {/* Background circle */}
          <circle cx={centerX} cy={centerY} r={outerRadius + 5} fill="#fafafa" />

          {/* Day segments */}
          {wheelData.map((item, i) => {
            const anglePerDay = 360 / totalDays;
            const startAngle = i * anglePerDay;
            const endAngle = (i + 1) * anglePerDay - 0.5; // Small gap between days

            return (
              <path
                key={item.date}
                d={createArcPath(
                  centerX,
                  centerY,
                  startAngle,
                  endAngle,
                  innerRadius,
                  outerRadius
                )}
                fill={item.color}
                stroke="white"
                strokeWidth="0.5"
                className="transition-all duration-200 cursor-pointer hover:opacity-80"
                onMouseEnter={() => setHoveredDay(item)}
                onMouseLeave={() => setHoveredDay(null)}
              />
            );
          })}

          {/* Month labels */}
          {MONTHS.map((month, i) => {
            const daysBeforeMonth = wheelData.filter((d) => d.month < i).length;
            const daysInMonth = wheelData.filter((d) => d.month === i).length;
            const midAngle =
              ((daysBeforeMonth + daysInMonth / 2) / totalDays) * 360;
            const pos = polarToCartesian(
              centerX,
              centerY,
              midAngle,
              outerRadius + 20
            );

            return (
              <text
                key={month}
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="text-xs font-medium fill-gray-400"
              >
                {month}
              </text>
            );
          })}

          {/* Center content */}
          <circle cx={centerX} cy={centerY} r={innerRadius - 5} fill="white" />
          <text
            x={centerX}
            y={centerY - 10}
            textAnchor="middle"
            className="text-3xl font-bold fill-gray-900"
          >
            {trackedDays}
          </text>
          <text
            x={centerX}
            y={centerY + 15}
            textAnchor="middle"
            className="text-sm fill-gray-500"
          >
            days tracked
          </text>
        </svg>
      </div>

      {/* Tooltip */}
      <div
        className={`mt-4 p-4 bg-gray-50 rounded-xl text-center transition-all duration-200 ${
          hoveredDay ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ minHeight: '72px' }}
      >
        {hoveredDay && (
          <>
            <p className="text-sm text-gray-500">
              {new Date(hoveredDay.date).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </p>
            <p className="text-lg font-semibold mt-1">
              {formatValue(hoveredDay.value, tracker)}
            </p>
          </>
        )}
      </div>

      {/* Legend */}
      <div className="mt-6 flex justify-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-gray-200" />
          <span className="text-xs text-gray-500">No data</span>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: `${tracker.color}40` }}
          />
          <span className="text-xs text-gray-500">Low</span>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: tracker.color }}
          />
          <span className="text-xs text-gray-500">High</span>
        </div>
      </div>
    </div>
  );
};

export default YearWheel;
