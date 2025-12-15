import React, { useState } from 'react';
import type { Tracker, DailyLoggerProps } from '../types';

/**
 * DailyLogger Component
 *
 * A clean, minimalist input interface for daily tracking.
 * Supports multiple input types: emoji, scale, number, boolean, and multiSelect.
 *
 * Features:
 * - Progress tracking with visual indicator
 * - Type-specific input controls
 * - Optional notes field
 * - Completion checkmarks
 */

interface TrackerInputProps {
  tracker: Tracker;
  value: unknown;
  onChange: (value: unknown) => void;
}

/**
 * Renders the appropriate input control based on tracker type
 */
const TrackerInput: React.FC<TrackerInputProps> = ({ tracker, value, onChange }) => {
  const config = tracker.config;

  switch (tracker.type) {
    case 'emoji':
      if (config.type !== 'emoji') return null;
      return (
        <div className="flex gap-2 mt-2">
          {config.options.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onChange(opt.value)}
              className={`w-12 h-12 rounded-2xl text-2xl transition-all duration-200 ${
                value === opt.value
                  ? 'bg-gray-900 scale-110 shadow-lg'
                  : 'bg-gray-100 hover:bg-gray-200'
              }`}
              title={opt.label}
              aria-label={opt.label}
            >
              {opt.emoji}
            </button>
          ))}
        </div>
      );

    case 'scale':
      if (config.type !== 'scale') return null;
      return (
        <div className="mt-3 space-y-2">
          <input
            type="range"
            min={config.min}
            max={config.max}
            step={config.step}
            value={(value as number) ?? config.min}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer accent-gray-900"
            aria-label={`${tracker.name} slider`}
          />
          <div className="flex justify-between text-sm text-gray-500">
            <span>
              {config.min}
              {config.unit || ''}
            </span>
            <span className="font-semibold text-gray-900 text-lg">
              {value !== undefined ? `${value}${config.unit || ''}` : '—'}
            </span>
            <span>
              {config.max}
              {config.unit || ''}
            </span>
          </div>
        </div>
      );

    case 'number':
      if (config.type !== 'number') return null;
      return (
        <div className="mt-3 flex items-center gap-3">
          <button
            onClick={() =>
              onChange(Math.max(config.min, ((value as number) || 0) - config.step))
            }
            className="w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 text-xl font-medium transition-colors"
            aria-label="Decrease"
          >
            −
          </button>
          <div className="flex-1 text-center">
            <span className="text-2xl font-semibold">{(value as number) || 0}</span>
            <span className="text-gray-500 ml-1">{config.unit}</span>
          </div>
          <button
            onClick={() =>
              onChange(Math.min(config.max, ((value as number) || 0) + config.step))
            }
            className="w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 text-xl font-medium transition-colors"
            aria-label="Increase"
          >
            +
          </button>
        </div>
      );

    case 'boolean':
      return (
        <div className="flex gap-3 mt-3">
          <button
            onClick={() => onChange(false)}
            className={`flex-1 py-3 rounded-xl font-medium transition-all ${
              value === false
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            No
          </button>
          <button
            onClick={() => onChange(true)}
            className={`flex-1 py-3 rounded-xl font-medium transition-all ${
              value === true
                ? 'bg-gray-900 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Yes
          </button>
        </div>
      );

    case 'multiSelect':
      if (config.type !== 'multiSelect') return null;
      const selectedValues = (value as string[]) || [];
      return (
        <div className="mt-3 flex flex-wrap gap-2">
          {config.options.map((option) => (
            <button
              key={option}
              onClick={() => {
                const newValues = selectedValues.includes(option)
                  ? selectedValues.filter((v) => v !== option)
                  : [...selectedValues, option];
                onChange(newValues);
              }}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                selectedValues.includes(option)
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      );

    case 'duration':
      if (config.type !== 'duration') return null;
      return (
        <div className="mt-3 space-y-2">
          <input
            type="range"
            min={config.min}
            max={config.max}
            step={0.5}
            value={(value as number) ?? config.min}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-full appearance-none cursor-pointer accent-gray-900"
            aria-label={`${tracker.name} duration slider`}
          />
          <div className="flex justify-between text-sm text-gray-500">
            <span>
              {config.min} {config.format}
            </span>
            <span className="font-semibold text-gray-900 text-lg">
              {value !== undefined ? `${value} ${config.format}` : '—'}
            </span>
            <span>
              {config.max} {config.format}
            </span>
          </div>
        </div>
      );

    default:
      return null;
  }
};

/**
 * Main DailyLogger component
 */
export const DailyLogger: React.FC<DailyLoggerProps> = ({
  trackers,
  existingEntry,
  onSave,
}) => {
  // Initialize values from existing entry if available
  const initialValues: Record<string, unknown> = {};
  if (existingEntry) {
    Object.entries(existingEntry.data).forEach(([trackerId, data]) => {
      initialValues[trackerId] = data.value;
    });
  }

  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [notes, setNotes] = useState(existingEntry?.notes || '');

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const updateValue = (trackerId: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [trackerId]: value }));
  };

  const handleSave = () => {
    onSave({ values, notes });
  };

  const completedCount = Object.keys(values).filter(
    (key) => values[key] !== undefined
  ).length;
  const progress = (completedCount / trackers.length) * 100;

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <p className="text-sm text-gray-500 font-medium uppercase tracking-wide">
          Today
        </p>
        <h2 className="text-2xl font-semibold text-gray-900 mt-1">{today}</h2>

        {/* Progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-500">Progress</span>
            <span className="font-medium">
              {completedCount}/{trackers.length}
            </span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-gray-800 to-gray-600 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Trackers */}
      <div className="divide-y divide-gray-50">
        {trackers.map((tracker) => (
          <div
            key={tracker.id}
            className={`p-6 transition-all duration-300 ${
              values[tracker.id] !== undefined ? 'bg-gray-50/50' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                style={{ backgroundColor: `${tracker.color}20` }}
              >
                {tracker.icon}
              </div>
              <span className="font-medium text-gray-900">{tracker.name}</span>
              {values[tracker.id] !== undefined && (
                <span className="ml-auto text-green-500 text-lg">✓</span>
              )}
            </div>
            <TrackerInput
              tracker={tracker}
              value={values[tracker.id]}
              onChange={(value) => updateValue(tracker.id, value)}
            />
          </div>
        ))}
      </div>

      {/* Notes */}
      <div className="p-6 border-t border-gray-100">
        <label className="text-sm font-medium text-gray-700">
          Notes (optional)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How was your day?"
          className="w-full mt-2 p-4 bg-gray-50 rounded-xl border-0 resize-none focus:ring-2 focus:ring-gray-200 focus:outline-none transition-all"
          rows={3}
        />
      </div>

      {/* Save Button */}
      <div className="p-6 pt-0">
        <button
          onClick={handleSave}
          disabled={completedCount === 0}
          className={`w-full py-4 rounded-2xl font-semibold transition-all active:scale-[0.98] ${
            completedCount > 0
              ? 'bg-gray-900 text-white hover:bg-gray-800'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          {existingEntry ? 'Update Entry' : 'Save Entry'}
        </button>
      </div>
    </div>
  );
};

export default DailyLogger;
