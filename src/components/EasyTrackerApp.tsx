import React, { useState } from 'react';
import { DailyLogger } from './DailyLogger';
import { YearWheel } from './YearWheel';
import { YearInPixels } from './YearInPixels';
import { CorrelationInsights } from './CorrelationInsights';
import {
  mockTrackers,
  mockYearData,
  mockCorrelations,
} from '../data/mockData';
import type { Tracker, TabConfig } from '../types';

/**
 * EasyTrackerApp - Main Application Component
 *
 * The root component that orchestrates the entire EasyTracker application.
 * Features a clean, minimalist design with tabbed navigation between:
 * - Daily Logger: Input interface for daily tracking
 * - Year Wheel: Circular calendar visualization
 * - Year in Pixels: Grid-based year overview
 * - Insights: AI-discovered correlations
 */

const TABS: TabConfig[] = [
  { id: 'log', label: 'Log', icon: '✏️' },
  { id: 'wheel', label: 'Year Wheel', icon: '🎡' },
  { id: 'pixels', label: 'Year in Pixels', icon: '📊' },
  { id: 'insights', label: 'Insights', icon: '🔮' },
];

/**
 * Tracker selector component for visualization views
 */
const TrackerSelector: React.FC<{
  trackers: Tracker[];
  selectedTracker: Tracker;
  onSelect: (tracker: Tracker) => void;
}> = ({ trackers, selectedTracker, onSelect }) => (
  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
    {trackers.map((tracker) => (
      <button
        key={tracker.id}
        onClick={() => onSelect(tracker)}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl whitespace-nowrap transition-all duration-200 ${
          selectedTracker.id === tracker.id
            ? 'bg-gray-900 text-white shadow-lg'
            : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-100'
        }`}
      >
        <span>{tracker.icon}</span>
        <span className="font-medium">{tracker.name}</span>
      </button>
    ))}
  </div>
);

/**
 * Main EasyTrackerApp component
 */
export const EasyTrackerApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState('log');
  const [selectedTracker, setSelectedTracker] = useState<Tracker>(mockTrackers[0]);
  const [showSaveToast, setShowSaveToast] = useState(false);

  const handleSave = (data: { values: Record<string, unknown>; notes: string }) => {
    // In a real app, this would save to the backend
    console.log('Saving entry:', data);
    setShowSaveToast(true);
    setTimeout(() => setShowSaveToast(false), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 px-4 sm:px-6 py-4 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">
            Easy<span className="text-gray-400">Tracker</span>
          </h1>
          <div className="flex items-center gap-2">
            <button
              className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors"
              aria-label="Settings"
            >
              ⚙️
            </button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-gray-100 px-4 sm:px-6 sticky top-[65px] z-40 overflow-x-auto">
        <div className="max-w-6xl mx-auto flex gap-1 min-w-max">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-3 text-sm font-medium transition-all duration-200 border-b-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-200'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto p-4 sm:p-6">
        {/* Daily Logger Tab */}
        {activeTab === 'log' && (
          <div className="max-w-md mx-auto animate-fadeIn">
            <DailyLogger trackers={mockTrackers} onSave={handleSave} />
          </div>
        )}

        {/* Year Wheel Tab */}
        {activeTab === 'wheel' && (
          <div className="space-y-6 animate-fadeIn">
            <TrackerSelector
              trackers={mockTrackers}
              selectedTracker={selectedTracker}
              onSelect={setSelectedTracker}
            />
            <div className="max-w-md mx-auto">
              <YearWheel data={mockYearData} tracker={selectedTracker} year={2024} />
            </div>
          </div>
        )}

        {/* Year in Pixels Tab */}
        {activeTab === 'pixels' && (
          <div className="space-y-6 animate-fadeIn">
            <TrackerSelector
              trackers={mockTrackers}
              selectedTracker={selectedTracker}
              onSelect={setSelectedTracker}
            />
            <YearInPixels data={mockYearData} tracker={selectedTracker} year={2024} />
          </div>
        )}

        {/* Insights Tab */}
        {activeTab === 'insights' && (
          <div className="max-w-md mx-auto animate-fadeIn">
            <CorrelationInsights correlations={mockCorrelations} />
          </div>
        )}
      </main>

      {/* Save Toast */}
      <div
        className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-6 py-3 rounded-2xl shadow-lg transition-all duration-300 ${
          showSaveToast
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="text-green-400">✓</span>
          <span>Entry saved successfully</span>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 pb-8 text-center text-sm text-gray-400">
        <p>EasyTracker • All-in-one life tracking</p>
      </footer>
    </div>
  );
};

export default EasyTrackerApp;
