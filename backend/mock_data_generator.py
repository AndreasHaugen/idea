"""
Mock Data Generator for EasyTracker

Generates realistic year-long tracking data with built-in correlations
for testing and demonstration purposes.

Simulated patterns:
- Sleep affects mood the next day (positive correlation)
- Caffeine negatively correlates with sleep
- Migraines more likely during low sleep days
- Energy correlates with sleep
- Weekend patterns differ from weekdays
- Exercise shows positive correlation with mood

Usage:
    python mock_data_generator.py [--year YEAR] [--output FILE]
"""

import json
import math
import argparse
from datetime import datetime, timedelta
from typing import Dict, List, Any


class SeededRandom:
    """
    Seeded pseudo-random number generator for reproducible data.
    Uses a linear congruential generator (LCG).
    """

    def __init__(self, seed: int = 42):
        self.seed = seed
        self._initial_seed = seed

    def reset(self):
        """Reset to initial seed"""
        self.seed = self._initial_seed

    def next(self) -> float:
        """Generate next random number between 0 and 1"""
        self.seed = (self.seed * 9301 + 49297) % 233280
        return self.seed / 233280

    def randint(self, min_val: int, max_val: int) -> int:
        """Generate random integer in range [min_val, max_val]"""
        return min_val + int(self.next() * (max_val - min_val + 1))

    def gaussian(self, mean: float = 0, stdev: float = 1) -> float:
        """Generate random number from Gaussian distribution using Box-Muller"""
        u1 = max(0.0001, self.next())  # Avoid log(0)
        u2 = self.next()
        z0 = math.sqrt(-2.0 * math.log(u1)) * math.cos(2.0 * math.pi * u2)
        return z0 * stdev + mean

    def choice(self, items: list) -> Any:
        """Randomly select an item from a list"""
        return items[self.randint(0, len(items) - 1)]


def generate_tracker_definitions() -> List[Dict[str, Any]]:
    """Generate tracker schema definitions"""
    return [
        {
            "_id": "mood",
            "userId": "user_demo_001",
            "name": "Mood",
            "icon": "😊",
            "color": "#FF6B6B",
            "type": "emoji",
            "isActive": True,
            "sortOrder": 0,
            "createdAt": "2024-01-01T00:00:00Z",
            "config": {
                "options": [
                    {"value": 1, "emoji": "😢", "label": "Terrible"},
                    {"value": 2, "emoji": "😔", "label": "Bad"},
                    {"value": 3, "emoji": "😐", "label": "Okay"},
                    {"value": 4, "emoji": "🙂", "label": "Good"},
                    {"value": 5, "emoji": "😄", "label": "Great"}
                ]
            }
        },
        {
            "_id": "sleep",
            "userId": "user_demo_001",
            "name": "Sleep",
            "icon": "😴",
            "color": "#3B82F6",
            "type": "number",
            "isActive": True,
            "sortOrder": 1,
            "createdAt": "2024-01-01T00:00:00Z",
            "config": {
                "min": 0,
                "max": 12,
                "step": 0.5,
                "unit": "hrs"
            }
        },
        {
            "_id": "caffeine",
            "userId": "user_demo_001",
            "name": "Caffeine",
            "icon": "☕",
            "color": "#6366F1",
            "type": "number",
            "isActive": True,
            "sortOrder": 2,
            "createdAt": "2024-01-01T00:00:00Z",
            "config": {
                "min": 0,
                "max": 500,
                "step": 50,
                "unit": "mg",
                "suggestedValues": [0, 95, 190, 285, 380]
            }
        },
        {
            "_id": "energy",
            "userId": "user_demo_001",
            "name": "Energy",
            "icon": "⚡",
            "color": "#F59E0B",
            "type": "scale",
            "isActive": True,
            "sortOrder": 3,
            "createdAt": "2024-01-01T00:00:00Z",
            "config": {
                "min": 1,
                "max": 10,
                "step": 1
            }
        },
        {
            "_id": "migraine",
            "userId": "user_demo_001",
            "name": "Migraine",
            "icon": "🤕",
            "color": "#8B5CF6",
            "type": "boolean",
            "isActive": True,
            "sortOrder": 4,
            "createdAt": "2024-01-01T00:00:00Z",
            "config": {
                "trueLabel": "Yes",
                "falseLabel": "No"
            }
        },
        {
            "_id": "exercise",
            "userId": "user_demo_001",
            "name": "Exercise",
            "icon": "🏃",
            "color": "#10B981",
            "type": "duration",
            "isActive": True,
            "sortOrder": 5,
            "createdAt": "2024-01-01T00:00:00Z",
            "config": {
                "format": "minutes",
                "min": 0,
                "max": 180
            }
        },
        {
            "_id": "water",
            "userId": "user_demo_001",
            "name": "Water",
            "icon": "💧",
            "color": "#06B6D4",
            "type": "number",
            "isActive": True,
            "sortOrder": 6,
            "createdAt": "2024-01-01T00:00:00Z",
            "config": {
                "min": 0,
                "max": 16,
                "step": 1,
                "unit": "glasses"
            }
        }
    ]


def generate_mock_year_data(
    user_id: str = "user_demo_001",
    year: int = 2024,
    seed: int = 42
) -> Dict[str, Any]:
    """
    Generate a full year of realistic mock tracking data.

    Args:
        user_id: User identifier
        year: Year to generate data for
        seed: Random seed for reproducibility

    Returns:
        Dictionary with user, trackers, entries, and summary
    """
    rng = SeededRandom(seed)
    entries: List[Dict[str, Any]] = []

    # Track rolling state for realistic patterns
    prev_caffeine = 150.0
    prev_sleep = 7.5

    start_date = datetime(year, 1, 1)
    end_date = datetime(year, 12, 31)
    current_date = start_date

    while current_date <= end_date:
        date_str = current_date.strftime("%Y-%m-%d")
        day_of_week = current_date.weekday()
        is_weekend = day_of_week in [5, 6]  # Saturday, Sunday
        day_of_month = current_date.day
        cycle_day = day_of_month % 28

        # Skip some days randomly (~10% missing data for realism)
        if rng.next() < 0.10:
            current_date += timedelta(days=1)
            continue

        # === CAFFEINE (affected by day of week) ===
        base_caffeine = 80.0 if is_weekend else 180.0
        caffeine = max(0, min(400, int(
            base_caffeine +
            rng.gaussian(0, 50) +
            (prev_caffeine - 150) * 0.2  # Day-to-day correlation
        )))

        # === SLEEP (affected by caffeine, weekend) ===
        base_sleep = 8.5 if is_weekend else 7.0
        caffeine_effect = -0.015 * (caffeine - 100)  # More caffeine = less sleep
        sleep = max(4.0, min(11.0, round(
            base_sleep +
            caffeine_effect +
            rng.gaussian(0, 0.8),
            1
        )))

        # === ENERGY (affected by sleep) ===
        sleep_effect = (sleep - 7) * 0.8
        energy = max(1, min(10, round(
            5 +
            sleep_effect +
            rng.gaussian(0, 1.5)
        )))

        # === MOOD (affected by sleep from previous day, day of week) ===
        sleep_mood_effect = (prev_sleep - 7) * 0.3  # Lagged effect
        weekend_effect = 0.5 if is_weekend else 0
        mood = max(1, min(5, round(
            3 +
            sleep_mood_effect +
            weekend_effect +
            rng.gaussian(0, 0.6)
        )))

        # === MIGRAINE (affected by sleep, caffeine, cycle) ===
        migraine_prob = 0.05  # Base probability
        if prev_sleep < 6:
            migraine_prob += 0.15
        if caffeine > 300:
            migraine_prob += 0.10
        if cycle_day >= 1 and cycle_day <= 5:
            migraine_prob += 0.12  # Menstrual-related pattern
        has_migraine = rng.next() < migraine_prob

        # === EXERCISE (more on weekends, less when tired) ===
        exercise_prob = 0.7 if is_weekend else 0.4
        if energy < 4:
            exercise_prob *= 0.5  # Less likely when tired
        did_exercise = rng.next() < exercise_prob
        exercise = round(max(15, min(120,
            45 + rng.gaussian(0, 25)
        ))) if did_exercise else 0

        # === WATER (somewhat random, slightly more on exercise days) ===
        base_water = 6
        if did_exercise:
            base_water += 2
        water = max(1, min(12, round(
            base_water + rng.gaussian(0, 2)
        )))

        # Build entry
        entry_time = f"{date_str}T21:00:00Z"
        entry = {
            "_id": f"entry_{date_str}_{user_id}",
            "userId": user_id,
            "date": date_str,
            "createdAt": entry_time,
            "updatedAt": entry_time,
            "data": {
                "mood": {"value": mood, "timestamp": entry_time},
                "sleep": {"value": sleep, "timestamp": entry_time},
                "caffeine": {"value": caffeine, "timestamp": entry_time},
                "energy": {"value": energy, "timestamp": entry_time},
                "migraine": {"value": has_migraine, "timestamp": entry_time},
                "exercise": {"value": exercise, "timestamp": entry_time},
                "water": {"value": water, "timestamp": entry_time}
            }
        }

        entries.append(entry)

        # Update state for next iteration
        prev_caffeine = caffeine
        prev_sleep = sleep
        current_date += timedelta(days=1)

    # Build full dataset
    return {
        "user": {
            "_id": user_id,
            "email": "demo@easytracker.app",
            "displayName": "Demo User",
            "createdAt": f"{year}-01-01T00:00:00Z",
            "settings": {
                "timezone": "America/New_York",
                "weekStartsOn": "monday",
                "theme": "light",
                "reminderTime": "21:00"
            },
            "subscription": {
                "plan": "premium",
                "expiresAt": f"{year + 1}-01-01T00:00:00Z"
            }
        },
        "trackers": generate_tracker_definitions(),
        "entries": entries,
        "summary": {
            "totalEntries": len(entries),
            "dateRange": {
                "start": f"{year}-01-01",
                "end": f"{year}-12-31"
            },
            "expectedCorrelations": [
                {"pair": ["caffeine", "sleep"], "expected": "negative", "strength": "strong"},
                {"pair": ["sleep", "mood"], "expected": "positive (lagged)", "strength": "strong"},
                {"pair": ["sleep", "energy"], "expected": "positive", "strength": "strong"},
                {"pair": ["caffeine", "migraine"], "expected": "positive", "strength": "moderate"},
                {"pair": ["exercise", "mood"], "expected": "positive", "strength": "moderate"},
                {"pair": ["exercise", "sleep"], "expected": "positive", "strength": "weak"}
            ],
            "generatedAt": datetime.now().isoformat(),
            "seed": 42
        }
    }


def generate_correlation_insights(entries: List[Dict]) -> List[Dict[str, Any]]:
    """
    Generate pre-computed correlation insights for the UI.

    In a real application, these would be computed by the CorrelationEngine.
    """
    return [
        {
            "iconA": "☕",
            "iconB": "😴",
            "nameA": "Caffeine",
            "nameB": "Sleep",
            "strength": -0.67,
            "insight": "Higher caffeine intake is associated with less sleep. Consider reducing caffeine after 2pm for better rest.",
            "sampleSize": len(entries),
            "pValue": 0.001
        },
        {
            "iconA": "😴",
            "iconB": "😊",
            "nameA": "Sleep",
            "nameB": "Mood",
            "strength": 0.72,
            "insight": "More sleep strongly correlates with better mood the next day. Prioritizing 7+ hours of sleep may improve your overall well-being.",
            "sampleSize": len(entries) - 1,
            "pValue": 0.0001
        },
        {
            "iconA": "😴",
            "iconB": "⚡",
            "nameA": "Sleep",
            "nameB": "Energy",
            "strength": 0.65,
            "insight": "Sleep duration significantly impacts your energy levels. Days with 8+ hours of sleep show notably higher energy.",
            "sampleSize": len(entries),
            "pValue": 0.001
        },
        {
            "iconA": "🤕",
            "iconB": "☕",
            "nameA": "Migraine",
            "nameB": "Caffeine",
            "strength": 0.45,
            "insight": "Migraines occur more frequently on high-caffeine days. Consider limiting intake to under 200mg to reduce occurrence.",
            "sampleSize": len(entries),
            "pValue": 0.02
        },
        {
            "iconA": "🏃",
            "iconB": "😊",
            "nameA": "Exercise",
            "nameB": "Mood",
            "strength": 0.52,
            "insight": "Exercise days correlate with improved mood. Even 30 minutes of activity shows positive effects.",
            "sampleSize": len(entries),
            "pValue": 0.005
        },
        {
            "iconA": "🏃",
            "iconB": "😴",
            "nameA": "Exercise",
            "nameB": "Sleep",
            "strength": 0.38,
            "insight": "Regular exercise is associated with better sleep quality. Morning or afternoon workouts show the strongest effect.",
            "sampleSize": len(entries),
            "pValue": 0.03
        }
    ]


def main():
    """Main entry point for the mock data generator"""
    parser = argparse.ArgumentParser(
        description="Generate mock tracking data for EasyTracker"
    )
    parser.add_argument(
        "--year",
        type=int,
        default=2024,
        help="Year to generate data for (default: 2024)"
    )
    parser.add_argument(
        "--output",
        type=str,
        default="mock_data.json",
        help="Output file path (default: mock_data.json)"
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Random seed for reproducibility (default: 42)"
    )
    parser.add_argument(
        "--pretty",
        action="store_true",
        help="Pretty-print JSON output"
    )

    args = parser.parse_args()

    print(f"Generating mock data for year {args.year}...")
    data = generate_mock_year_data(
        user_id="user_demo_001",
        year=args.year,
        seed=args.seed
    )

    # Add correlation insights
    data["correlationInsights"] = generate_correlation_insights(data["entries"])

    # Write to file
    with open(args.output, "w") as f:
        if args.pretty:
            json.dump(data, f, indent=2)
        else:
            json.dump(data, f)

    print(f"Generated {data['summary']['totalEntries']} entries")
    print(f"Output written to: {args.output}")
    print("\nExpected correlations to discover:")
    for corr in data["summary"]["expectedCorrelations"]:
        print(f"  • {corr['pair'][0]} ↔ {corr['pair'][1]}: {corr['expected']} ({corr['strength']})")


if __name__ == "__main__":
    main()
