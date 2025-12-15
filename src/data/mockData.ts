/**
 * Mock Data for EasyTracker
 *
 * This file contains sample tracker configurations and generates
 * realistic year-long tracking data with built-in correlations.
 *
 * Simulated patterns:
 * - Sleep affects mood the next day (positive correlation)
 * - Caffeine negatively correlates with sleep
 * - Migraines more likely during low sleep days
 * - Energy correlates with sleep
 * - Weekend patterns differ from weekdays
 */

import type { Tracker, CorrelationInsight, YearData } from '../types';

/**
 * Sample tracker configurations
 */
export const mockTrackers: Tracker[] = [
  {
    id: 'mood',
    userId: 'user_demo_001',
    name: 'Mood',
    icon: '😊',
    color: '#FF6B6B',
    type: 'emoji',
    isActive: true,
    sortOrder: 0,
    createdAt: '2024-01-01T00:00:00Z',
    config: {
      type: 'emoji',
      options: [
        { value: 1, emoji: '😢', label: 'Terrible' },
        { value: 2, emoji: '😔', label: 'Bad' },
        { value: 3, emoji: '😐', label: 'Okay' },
        { value: 4, emoji: '🙂', label: 'Good' },
        { value: 5, emoji: '😄', label: 'Great' },
      ],
    },
  },
  {
    id: 'sleep',
    userId: 'user_demo_001',
    name: 'Sleep',
    icon: '😴',
    color: '#3B82F6',
    type: 'scale',
    isActive: true,
    sortOrder: 1,
    createdAt: '2024-01-01T00:00:00Z',
    config: {
      type: 'scale',
      min: 0,
      max: 12,
      step: 0.5,
      unit: 'hrs',
    },
  },
  {
    id: 'caffeine',
    userId: 'user_demo_001',
    name: 'Caffeine',
    icon: '☕',
    color: '#6366F1',
    type: 'number',
    isActive: true,
    sortOrder: 2,
    createdAt: '2024-01-01T00:00:00Z',
    config: {
      type: 'number',
      min: 0,
      max: 500,
      step: 50,
      unit: 'mg',
      suggestedValues: [0, 95, 190, 285, 380],
    },
  },
  {
    id: 'migraine',
    userId: 'user_demo_001',
    name: 'Migraine',
    icon: '🤕',
    color: '#8B5CF6',
    type: 'boolean',
    isActive: true,
    sortOrder: 3,
    createdAt: '2024-01-01T00:00:00Z',
    config: {
      type: 'boolean',
      trueLabel: 'Yes',
      falseLabel: 'No',
    },
  },
  {
    id: 'energy',
    userId: 'user_demo_001',
    name: 'Energy',
    icon: '⚡',
    color: '#F59E0B',
    type: 'scale',
    isActive: true,
    sortOrder: 4,
    createdAt: '2024-01-01T00:00:00Z',
    config: {
      type: 'scale',
      min: 1,
      max: 10,
      step: 1,
    },
  },
  {
    id: 'exercise',
    userId: 'user_demo_001',
    name: 'Exercise',
    icon: '🏃',
    color: '#10B981',
    type: 'duration',
    isActive: true,
    sortOrder: 5,
    createdAt: '2024-01-01T00:00:00Z',
    config: {
      type: 'duration',
      format: 'minutes',
      min: 0,
      max: 180,
    },
  },
];

/**
 * Seeded random number generator for reproducible data
 */
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  gaussian(mean: number = 0, stdev: number = 1): number {
    const u1 = this.next();
    const u2 = this.next();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return z0 * stdev + mean;
  }
}

/**
 * Generate a full year of realistic mock data
 */
export const generateMockYearData = (year: number = 2024): YearData => {
  const data: YearData = {};
  const rng = new SeededRandom(42); // Fixed seed for reproducibility

  let prevCaffeine = 150;
  let prevSleep = 7.5;

  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year, 11, 31);

  for (
    let date = new Date(startDate);
    date <= endDate;
    date.setDate(date.getDate() + 1)
  ) {
    const dateStr = date.toISOString().split('T')[0];
    const dayOfWeek = date.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const dayOfMonth = date.getDate();
    const cycleDay = dayOfMonth % 28;

    // Skip some days randomly (~10% missing data)
    if (rng.next() < 0.1) continue;

    // === CAFFEINE (affected by day of week) ===
    const baseCaffeine = isWeekend ? 80 : 180;
    const caffeine = Math.max(
      0,
      Math.min(
        400,
        Math.round(
          baseCaffeine +
            rng.gaussian(0, 50) +
            (prevCaffeine - 150) * 0.2 // Day-to-day correlation
        )
      )
    );

    // === SLEEP (affected by caffeine, weekend) ===
    const baseSleep = isWeekend ? 8.5 : 7.0;
    const caffeineEffect = -0.015 * (caffeine - 100);
    const sleep = Math.max(
      4,
      Math.min(
        11,
        Math.round(
          (baseSleep + caffeineEffect + rng.gaussian(0, 0.8)) * 2
        ) / 2
      )
    );

    // === ENERGY (affected by sleep) ===
    const sleepEffect = (sleep - 7) * 0.8;
    const energy = Math.max(
      1,
      Math.min(10, Math.round(5 + sleepEffect + rng.gaussian(0, 1.5)))
    );

    // === MOOD (affected by sleep, day of week) ===
    const sleepMoodEffect = (prevSleep - 7) * 0.3;
    const weekendEffect = isWeekend ? 0.5 : 0;
    const mood = Math.max(
      1,
      Math.min(
        5,
        Math.round(3 + sleepMoodEffect + weekendEffect + rng.gaussian(0, 0.6))
      )
    );

    // === MIGRAINE (affected by sleep, caffeine) ===
    let migraineProb = 0.05;
    if (prevSleep < 6) migraineProb += 0.15;
    if (caffeine > 300) migraineProb += 0.10;
    // Add some cycle-based patterns
    if (cycleDay >= 1 && cycleDay <= 5) migraineProb += 0.15;
    const hasMigraine = rng.next() < migraineProb;

    // === EXERCISE (more on weekends, less when tired) ===
    const exerciseProb = isWeekend ? 0.7 : 0.4;
    const didExercise = rng.next() < exerciseProb;
    const exercise = didExercise
      ? Math.round(Math.max(15, Math.min(120, 45 + rng.gaussian(0, 25))))
      : 0;

    data[dateStr] = {
      mood,
      sleep,
      caffeine,
      energy,
      migraine: hasMigraine,
      exercise,
    };

    // Update state for next iteration
    prevCaffeine = caffeine;
    prevSleep = sleep;
  }

  return data;
};

/**
 * Pre-generated mock year data
 */
export const mockYearData = generateMockYearData(2024);

/**
 * Sample correlation insights (would normally be computed by the backend)
 */
export const mockCorrelations: CorrelationInsight[] = [
  {
    iconA: '☕',
    iconB: '😴',
    nameA: 'Caffeine',
    nameB: 'Sleep',
    strength: -0.67,
    insight:
      'Higher caffeine intake is associated with less sleep. Consider reducing caffeine after 2pm for better rest.',
    sampleSize: 329,
    pValue: 0.001,
  },
  {
    iconA: '😴',
    iconB: '😊',
    nameA: 'Sleep',
    nameB: 'Mood',
    strength: 0.72,
    insight:
      'More sleep strongly correlates with better mood the next day. Prioritizing 7+ hours of sleep may improve your overall well-being.',
    sampleSize: 328,
    pValue: 0.0001,
  },
  {
    iconA: '😴',
    iconB: '⚡',
    nameA: 'Sleep',
    nameB: 'Energy',
    strength: 0.65,
    insight:
      'Sleep duration significantly impacts your energy levels. Days with 8+ hours of sleep show notably higher energy.',
    sampleSize: 329,
    pValue: 0.001,
  },
  {
    iconA: '🤕',
    iconB: '☕',
    nameA: 'Migraine',
    nameB: 'Caffeine',
    strength: 0.45,
    insight:
      'Migraines occur more frequently on high-caffeine days. Consider limiting intake to under 200mg to reduce occurrence.',
    sampleSize: 329,
    pValue: 0.02,
  },
  {
    iconA: '🏃',
    iconB: '😊',
    nameA: 'Exercise',
    nameB: 'Mood',
    strength: 0.52,
    insight:
      'Exercise days correlate with improved mood. Even 30 minutes of activity shows positive effects.',
    sampleSize: 329,
    pValue: 0.005,
  },
  {
    iconA: '🏃',
    iconB: '😴',
    nameA: 'Exercise',
    nameB: 'Sleep',
    strength: 0.38,
    insight:
      'Regular exercise is associated with better sleep quality. Morning or afternoon workouts show the strongest effect.',
    sampleSize: 329,
    pValue: 0.03,
  },
];

/**
 * Get a subset of trackers for display
 */
export const getActiveTrackers = (): Tracker[] => {
  return mockTrackers.filter((t) => t.isActive);
};

/**
 * Get tracker by ID
 */
export const getTrackerById = (id: string): Tracker | undefined => {
  return mockTrackers.find((t) => t.id === id);
};

/**
 * Get data for a specific date range
 */
export const getDataForDateRange = (
  data: YearData,
  startDate: string,
  endDate: string
): YearData => {
  const result: YearData = {};
  const start = new Date(startDate);
  const end = new Date(endDate);

  for (const [dateStr, values] of Object.entries(data)) {
    const date = new Date(dateStr);
    if (date >= start && date <= end) {
      result[dateStr] = values;
    }
  }

  return result;
};

/**
 * Calculate basic statistics for a tracker
 */
export const calculateTrackerStats = (
  data: YearData,
  trackerId: string
): {
  count: number;
  average: number | null;
  min: number | null;
  max: number | null;
} => {
  const values: number[] = [];

  for (const dayData of Object.values(data)) {
    const value = dayData[trackerId];
    if (value !== undefined && typeof value === 'number') {
      values.push(value);
    } else if (typeof value === 'boolean') {
      values.push(value ? 1 : 0);
    }
  }

  if (values.length === 0) {
    return { count: 0, average: null, min: null, max: null };
  }

  const sum = values.reduce((a, b) => a + b, 0);

  return {
    count: values.length,
    average: Math.round((sum / values.length) * 100) / 100,
    min: Math.min(...values),
    max: Math.max(...values),
  };
};
