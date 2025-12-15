/**
 * EasyTracker Type Definitions
 *
 * This file contains all TypeScript interfaces and types for the EasyTracker application.
 * The schema is designed to be flexible enough to support custom trackers while maintaining
 * type safety throughout the application.
 */

// ═══════════════════════════════════════════════════════════════
// TRACKER TYPES
// ═══════════════════════════════════════════════════════════════

/**
 * Supported tracker input types
 */
export type TrackerType =
  | 'boolean'    // Yes/No toggle
  | 'scale'      // Numeric slider with min/max
  | 'number'     // Counter with increment/decrement
  | 'emoji'      // Emoji-based selection (e.g., mood)
  | 'duration'   // Time duration in hours
  | 'multiSelect'; // Multiple choice selection

/**
 * Configuration for emoji-type trackers
 */
export interface EmojiOption {
  value: number;
  emoji: string;
  label: string;
}

/**
 * Configuration for multi-select trackers
 */
export interface MultiSelectConfig {
  options: string[];
  allowCustom: boolean;
}

/**
 * Configuration for scale-type trackers
 */
export interface ScaleConfig {
  min: number;
  max: number;
  step: number;
  unit?: string;
  labels?: Record<string, string>;
}

/**
 * Configuration for number-type trackers
 */
export interface NumberConfig {
  min: number;
  max: number;
  step: number;
  unit?: string;
  suggestedValues?: number[];
}

/**
 * Configuration for boolean-type trackers
 */
export interface BooleanConfig {
  trueLabel?: string;
  falseLabel?: string;
}

/**
 * Configuration for duration-type trackers
 */
export interface DurationConfig {
  format: 'hours' | 'minutes';
  min: number;
  max: number;
}

/**
 * Union type for all tracker configurations
 */
export type TrackerConfig =
  | { type: 'emoji'; options: EmojiOption[] }
  | { type: 'scale'; min: number; max: number; step: number; unit?: string; labels?: Record<string, string> }
  | { type: 'number'; min: number; max: number; step: number; unit?: string; suggestedValues?: number[] }
  | { type: 'boolean'; trueLabel?: string; falseLabel?: string }
  | { type: 'duration'; format: 'hours' | 'minutes'; min: number; max: number }
  | { type: 'multiSelect'; options: string[]; allowCustom: boolean };

/**
 * Visualization preferences for a tracker
 */
export interface VisualizationConfig {
  preferredChart: 'yearWheel' | 'yearInPixels' | 'heatmap' | 'lineChart';
  colorScale: string[];
}

/**
 * Main Tracker interface
 */
export interface Tracker {
  id: string;
  userId: string;
  name: string;
  icon: string;
  color: string;
  type: TrackerType;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  config: TrackerConfig;
  visualization?: VisualizationConfig;
}

// ═══════════════════════════════════════════════════════════════
// ENTRY TYPES
// ═══════════════════════════════════════════════════════════════

/**
 * Single tracker value entry
 */
export interface TrackerValue {
  value: boolean | number | string | string[];
  timestamp: string;
}

/**
 * Data map for a daily entry
 */
export type EntryData = Record<string, TrackerValue>;

/**
 * Daily entry containing all tracker values for a specific date
 */
export interface DailyEntry {
  id: string;
  userId: string;
  date: string; // ISO date string (YYYY-MM-DD)
  createdAt: string;
  updatedAt: string;
  data: EntryData;
  notes?: string;
}

// ═══════════════════════════════════════════════════════════════
// USER TYPES
// ═══════════════════════════════════════════════════════════════

/**
 * User settings
 */
export interface UserSettings {
  timezone: string;
  weekStartsOn: 'sunday' | 'monday';
  theme: 'light' | 'dark' | 'system';
  reminderTime?: string; // HH:MM format
}

/**
 * Subscription information
 */
export interface Subscription {
  plan: 'free' | 'premium';
  expiresAt?: string;
}

/**
 * User profile
 */
export interface User {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
  settings: UserSettings;
  subscription: Subscription;
}

// ═══════════════════════════════════════════════════════════════
// CORRELATION & ANALYSIS TYPES
// ═══════════════════════════════════════════════════════════════

/**
 * Lag correlation data point
 */
export interface LagCorrelation {
  lag: number;
  correlation: number;
}

/**
 * Lag analysis results
 */
export interface LagAnalysis {
  optimalLag: number;
  laggedCorrelations: LagCorrelation[];
}

/**
 * Correlation analysis result
 */
export interface CorrelationResult {
  id: string;
  userId: string;
  trackerA: string;
  trackerB: string;
  calculatedAt: string;
  dateRange: {
    start: string;
    end: string;
  };
  results: {
    correlation: number;
    pValue: number;
    sampleSize: number;
    insight: string;
    strengthLabel: 'weak' | 'moderate' | 'strong' | 'very_strong' | 'insufficient_data';
    lagAnalysis?: LagAnalysis;
  };
}

/**
 * Correlation insight for UI display
 */
export interface CorrelationInsight {
  iconA: string;
  iconB: string;
  nameA: string;
  nameB: string;
  strength: number;
  insight: string;
  sampleSize: number;
  pValue: number;
}

// ═══════════════════════════════════════════════════════════════
// COMPONENT PROPS TYPES
// ═══════════════════════════════════════════════════════════════

/**
 * Props for DailyLogger component
 */
export interface DailyLoggerProps {
  trackers: Tracker[];
  existingEntry?: DailyEntry;
  onSave: (data: { values: Record<string, unknown>; notes: string }) => void;
}

/**
 * Props for YearWheel component
 */
export interface YearWheelProps {
  data: Record<string, Record<string, unknown>>;
  tracker: Tracker;
  year?: number;
}

/**
 * Props for YearInPixels component
 */
export interface YearInPixelsProps {
  data: Record<string, Record<string, unknown>>;
  tracker: Tracker;
  year?: number;
}

/**
 * Props for CorrelationInsights component
 */
export interface CorrelationInsightsProps {
  correlations: CorrelationInsight[];
}

// ═══════════════════════════════════════════════════════════════
// UTILITY TYPES
// ═══════════════════════════════════════════════════════════════

/**
 * Year data structure for visualizations
 */
export type YearData = Record<string, Record<string, unknown>>;

/**
 * Day data for visualizations
 */
export interface DayData {
  date: string;
  day: number;
  month: number;
  value: unknown;
  dayIndex?: number;
  color?: string;
}

/**
 * Tab configuration for navigation
 */
export interface TabConfig {
  id: string;
  label: string;
  icon: string;
}
