import React from 'react';
import type { CorrelationInsight, CorrelationInsightsProps } from '../types';

/**
 * CorrelationInsights Component
 *
 * Displays AI-discovered correlations between tracked metrics.
 * Shows statistical relationships with human-readable insights.
 *
 * Features:
 * - Visual representation of correlation strength and direction
 * - Human-readable insight text
 * - Statistical details (sample size, p-value)
 * - Color-coded positive/negative correlations
 */

interface CorrelationCardProps {
  correlation: CorrelationInsight;
}

/**
 * Individual correlation card component
 */
const CorrelationCard: React.FC<CorrelationCardProps> = ({ correlation }) => {
  const isPositive = correlation.strength > 0;
  const strengthPercent = Math.abs(Math.round(correlation.strength * 100));

  // Determine strength label
  const getStrengthLabel = (strength: number): string => {
    const abs = Math.abs(strength);
    if (abs < 0.2) return 'Weak';
    if (abs < 0.5) return 'Moderate';
    if (abs < 0.7) return 'Strong';
    return 'Very Strong';
  };

  return (
    <div className="p-4 rounded-2xl border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all duration-200">
      {/* Header with icons and strength badge */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-2xl">{correlation.iconA}</span>
        <svg
          className={`w-4 h-4 ${isPositive ? 'text-green-500' : 'text-red-500'}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d={
              isPositive
                ? 'M7 17L17 7M17 7H7M17 7V17' // Arrow up-right
                : 'M17 17L7 7M7 7H17M7 7V17' // Arrow down-left
            }
          />
        </svg>
        <span className="text-2xl">{correlation.iconB}</span>

        <span
          className={`ml-auto text-sm font-semibold px-3 py-1 rounded-full ${
            isPositive
              ? 'bg-green-100 text-green-700'
              : 'bg-red-100 text-red-700'
          }`}
        >
          {isPositive ? '+' : ''}
          {strengthPercent}%
        </span>
      </div>

      {/* Tracker names */}
      <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
        <span>{correlation.nameA}</span>
        <span>→</span>
        <span>{correlation.nameB}</span>
        <span className="ml-auto">{getStrengthLabel(correlation.strength)}</span>
      </div>

      {/* Insight text */}
      <p className="text-sm text-gray-700 leading-relaxed">
        {correlation.insight}
      </p>

      {/* Statistical details */}
      <div className="mt-3 pt-3 border-t border-gray-50 flex gap-4 text-xs text-gray-400">
        <span>Based on {correlation.sampleSize} days</span>
        <span>p-value: {correlation.pValue.toFixed(3)}</span>
      </div>
    </div>
  );
};

/**
 * Correlation strength visualization bar
 */
const CorrelationBar: React.FC<{ strength: number; color: string }> = ({
  strength,
  color,
}) => {
  const width = Math.abs(strength) * 100;
  const isNegative = strength < 0;

  return (
    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden flex">
      {isNegative ? (
        <>
          <div className="w-1/2 flex justify-end">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${width}%`, backgroundColor: color }}
            />
          </div>
          <div className="w-1/2" />
        </>
      ) : (
        <>
          <div className="w-1/2" />
          <div className="w-1/2">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${width}%`, backgroundColor: color }}
            />
          </div>
        </>
      )}
    </div>
  );
};

/**
 * Main CorrelationInsights component
 */
export const CorrelationInsights: React.FC<CorrelationInsightsProps> = ({
  correlations,
}) => {
  // Sort by absolute strength
  const sortedCorrelations = [...correlations].sort(
    (a, b) => Math.abs(b.strength) - Math.abs(a.strength)
  );

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-xl shadow-lg shadow-violet-200">
          <svg
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
            />
          </svg>
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">AI Insights</h3>
          <p className="text-sm text-gray-500">
            {correlations.length} correlation{correlations.length !== 1 ? 's' : ''}{' '}
            discovered
          </p>
        </div>
      </div>

      {/* Correlation scale legend */}
      <div className="mb-6 p-4 bg-gray-50 rounded-xl">
        <div className="flex justify-between text-xs text-gray-500 mb-2">
          <span>Negative</span>
          <span>No correlation</span>
          <span>Positive</span>
        </div>
        <div className="h-2 bg-gradient-to-r from-red-400 via-gray-200 to-green-400 rounded-full" />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>-100%</span>
          <span>0%</span>
          <span>+100%</span>
        </div>
      </div>

      {/* Empty state */}
      {correlations.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <h4 className="font-medium text-gray-900 mb-1">
            Not enough data yet
          </h4>
          <p className="text-sm text-gray-500 max-w-xs mx-auto">
            Keep tracking for a few more weeks and we'll find patterns in your
            data.
          </p>
        </div>
      ) : (
        /* Correlation cards */
        <div className="space-y-4">
          {sortedCorrelations.map((corr, i) => (
            <div key={i}>
              <CorrelationCard correlation={corr} />
              {/* Visualization bar */}
              <div className="mt-2 px-4">
                <CorrelationBar
                  strength={corr.strength}
                  color={corr.strength > 0 ? '#22c55e' : '#ef4444'}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Info footer */}
      {correlations.length > 0 && (
        <div className="mt-6 p-4 bg-violet-50 rounded-xl">
          <p className="text-xs text-violet-700">
            <strong>Note:</strong> Correlations show relationships between
            trackers, not necessarily cause and effect. A p-value below 0.05
            indicates statistical significance.
          </p>
        </div>
      )}
    </div>
  );
};

export default CorrelationInsights;
