"""
EasyTracker Correlation Engine

A statistical analysis engine to discover correlations between tracked metrics.
Supports multiple correlation methods based on data types and includes
time-lagged correlation analysis for discovering delayed effects.

Features:
- Pearson correlation for continuous variables
- Point-biserial correlation for boolean vs continuous
- Chi-square test for boolean vs boolean
- Time-lagged correlation analysis
- Conditional probability calculations
- Human-readable insight generation
"""

from dataclasses import dataclass, field
from typing import List, Dict, Optional, Tuple, Any, Union
from datetime import datetime, timedelta
from enum import Enum
import json
import math


class TrackerType(Enum):
    """Supported tracker input types"""
    BOOLEAN = "boolean"
    SCALE = "scale"
    NUMBER = "number"
    EMOJI = "emoji"
    DURATION = "duration"
    MULTISELECT = "multiSelect"


@dataclass
class TrackerConfig:
    """Configuration for a tracker"""
    id: str
    name: str
    tracker_type: TrackerType
    config: dict = field(default_factory=dict)
    icon: str = ""
    color: str = "#6366F1"


@dataclass
class CorrelationResult:
    """Result of correlation analysis between two trackers"""
    tracker_a: str
    tracker_b: str
    correlation: float
    p_value: float
    sample_size: int
    insight: str
    strength_label: str
    lag_analysis: Optional[Dict] = None

    def to_dict(self) -> dict:
        """Convert to dictionary for JSON serialization"""
        return {
            "trackerA": self.tracker_a,
            "trackerB": self.tracker_b,
            "correlation": self.correlation,
            "pValue": self.p_value,
            "sampleSize": self.sample_size,
            "insight": self.insight,
            "strengthLabel": self.strength_label,
            "lagAnalysis": self.lag_analysis
        }


class StatisticsUtils:
    """
    Statistical utility functions.
    Implements basic statistical methods without external dependencies.
    """

    @staticmethod
    def mean(values: List[float]) -> float:
        """Calculate arithmetic mean"""
        if not values:
            return 0.0
        return sum(values) / len(values)

    @staticmethod
    def std_dev(values: List[float], sample: bool = True) -> float:
        """Calculate standard deviation"""
        if len(values) < 2:
            return 0.0
        avg = StatisticsUtils.mean(values)
        variance = sum((x - avg) ** 2 for x in values)
        divisor = len(values) - 1 if sample else len(values)
        return math.sqrt(variance / divisor)

    @staticmethod
    def pearson_correlation(x: List[float], y: List[float]) -> Tuple[float, float]:
        """
        Calculate Pearson correlation coefficient and approximate p-value.

        Returns:
            Tuple of (correlation, p_value)
        """
        n = len(x)
        if n < 3 or len(y) != n:
            return 0.0, 1.0

        mean_x = StatisticsUtils.mean(x)
        mean_y = StatisticsUtils.mean(y)

        # Calculate covariance and standard deviations
        covariance = sum((x[i] - mean_x) * (y[i] - mean_y) for i in range(n))
        std_x = math.sqrt(sum((xi - mean_x) ** 2 for xi in x))
        std_y = math.sqrt(sum((yi - mean_y) ** 2 for yi in y))

        if std_x == 0 or std_y == 0:
            return 0.0, 1.0

        correlation = covariance / (std_x * std_y)

        # Approximate p-value using t-distribution
        # t = r * sqrt((n-2)/(1-r^2))
        if abs(correlation) >= 1.0:
            p_value = 0.0 if abs(correlation) == 1.0 else 1.0
        else:
            t_stat = correlation * math.sqrt((n - 2) / (1 - correlation ** 2))
            # Simplified p-value approximation
            p_value = StatisticsUtils._approximate_t_pvalue(abs(t_stat), n - 2)

        return correlation, p_value

    @staticmethod
    def point_biserial_correlation(
        binary: List[float], continuous: List[float]
    ) -> Tuple[float, float]:
        """
        Calculate point-biserial correlation for binary vs continuous data.

        Args:
            binary: List of 0s and 1s
            continuous: List of continuous values

        Returns:
            Tuple of (correlation, p_value)
        """
        n = len(binary)
        if n < 3 or len(continuous) != n:
            return 0.0, 1.0

        # Separate continuous values by binary groups
        group_0 = [continuous[i] for i in range(n) if binary[i] == 0]
        group_1 = [continuous[i] for i in range(n) if binary[i] == 1]

        if not group_0 or not group_1:
            return 0.0, 1.0

        n0, n1 = len(group_0), len(group_1)
        mean_0 = StatisticsUtils.mean(group_0)
        mean_1 = StatisticsUtils.mean(group_1)
        std_total = StatisticsUtils.std_dev(continuous, sample=False)

        if std_total == 0:
            return 0.0, 1.0

        # Point-biserial correlation formula
        correlation = ((mean_1 - mean_0) / std_total) * math.sqrt(n0 * n1 / (n ** 2))

        # Approximate p-value
        if abs(correlation) >= 1.0:
            p_value = 0.0
        else:
            t_stat = correlation * math.sqrt((n - 2) / (1 - correlation ** 2))
            p_value = StatisticsUtils._approximate_t_pvalue(abs(t_stat), n - 2)

        return correlation, p_value

    @staticmethod
    def chi_square_2x2(contingency: List[List[int]]) -> Tuple[float, float]:
        """
        Calculate chi-square test for a 2x2 contingency table.

        Args:
            contingency: 2x2 table [[a, b], [c, d]]

        Returns:
            Tuple of (chi_square, p_value)
        """
        a, b = contingency[0]
        c, d = contingency[1]
        n = a + b + c + d

        if n == 0:
            return 0.0, 1.0

        # Expected frequencies
        row_totals = [a + b, c + d]
        col_totals = [a + c, b + d]

        # Yates' correction for continuity
        chi_square = 0.0
        for i in range(2):
            for j in range(2):
                expected = row_totals[i] * col_totals[j] / n
                if expected > 0:
                    observed = contingency[i][j]
                    chi_square += (abs(observed - expected) - 0.5) ** 2 / expected

        # Approximate p-value for chi-square with 1 degree of freedom
        p_value = StatisticsUtils._approximate_chi_pvalue(chi_square, df=1)

        return chi_square, p_value

    @staticmethod
    def _approximate_t_pvalue(t: float, df: int) -> float:
        """Approximate two-tailed p-value for t-distribution"""
        # Using a simplified approximation
        if df <= 0:
            return 1.0
        x = df / (df + t ** 2)
        # Incomplete beta function approximation
        if t <= 0:
            return 1.0
        if t > 6:
            return 0.0001  # Very significant
        # Simple lookup-based approximation
        thresholds = [(1.0, 0.32), (2.0, 0.05), (2.5, 0.02), (3.0, 0.005), (4.0, 0.001)]
        for thresh, p in thresholds:
            if t < thresh:
                return p
        return 0.0001

    @staticmethod
    def _approximate_chi_pvalue(chi_sq: float, df: int) -> float:
        """Approximate p-value for chi-square distribution"""
        if chi_sq <= 0:
            return 1.0
        # Simple thresholds for df=1
        if df == 1:
            if chi_sq < 0.455:
                return 0.5
            elif chi_sq < 1.323:
                return 0.25
            elif chi_sq < 2.706:
                return 0.1
            elif chi_sq < 3.841:
                return 0.05
            elif chi_sq < 5.024:
                return 0.025
            elif chi_sq < 6.635:
                return 0.01
            else:
                return 0.001
        return 0.05  # Default


class CorrelationEngine:
    """
    Engine for discovering statistical correlations between tracked metrics.

    Supports:
    - Pearson correlation for continuous variables
    - Point-biserial correlation for boolean vs continuous
    - Chi-square test for boolean vs boolean
    - Time-lagged correlation analysis
    - Conditional probability calculations
    """

    def __init__(
        self,
        entries: List[Dict[str, Any]],
        trackers: List[TrackerConfig]
    ):
        """
        Initialize the correlation engine.

        Args:
            entries: List of daily entry dictionaries
            trackers: List of tracker configurations
        """
        self.entries = entries
        self.trackers = {t.id: t for t in trackers}
        self._prepare_data()

    def _prepare_data(self):
        """Transform raw entries into analysis-ready format"""
        self.data_by_date: Dict[str, Dict[str, Any]] = {}
        for entry in self.entries:
            date = entry.get("date", "")
            data = entry.get("data", {})
            # Extract values from nested structure
            processed_data = {}
            for tracker_id, value_data in data.items():
                if isinstance(value_data, dict):
                    processed_data[tracker_id] = value_data.get("value")
                else:
                    processed_data[tracker_id] = value_data
            self.data_by_date[date] = processed_data

    def _extract_series(
        self, tracker_id: str
    ) -> Tuple[List[str], List[float]]:
        """
        Extract time series for a tracker, handling type conversions.

        Returns:
            Tuple of (dates, numeric_values)
        """
        dates: List[str] = []
        values: List[float] = []
        tracker = self.trackers.get(tracker_id)

        if not tracker:
            return dates, values

        for date in sorted(self.data_by_date.keys()):
            value = self.data_by_date[date].get(tracker_id)

            if value is None:
                continue

            # Convert to numeric based on type
            numeric_value: Optional[float] = None
            if tracker.tracker_type == TrackerType.BOOLEAN:
                numeric_value = 1.0 if value else 0.0
            elif tracker.tracker_type in (
                TrackerType.EMOJI,
                TrackerType.SCALE,
                TrackerType.NUMBER,
                TrackerType.DURATION
            ):
                try:
                    numeric_value = float(value)
                except (TypeError, ValueError):
                    continue

            if numeric_value is not None:
                dates.append(date)
                values.append(numeric_value)

        return dates, values

    def _align_series(
        self,
        dates_a: List[str],
        values_a: List[float],
        dates_b: List[str],
        values_b: List[float],
        lag: int = 0
    ) -> Tuple[List[float], List[float]]:
        """
        Align two series by date, optionally with time lag.

        Args:
            lag: Number of days to shift series B (positive = B lags behind A)

        Returns:
            Tuple of (aligned_a, aligned_b)
        """
        b_lookup = dict(zip(dates_b, values_b))

        aligned_a: List[float] = []
        aligned_b: List[float] = []

        for date, val_a in zip(dates_a, values_a):
            # Calculate target date with lag
            try:
                date_obj = datetime.strptime(date, "%Y-%m-%d")
                target_date = (date_obj + timedelta(days=lag)).strftime("%Y-%m-%d")
            except ValueError:
                continue

            if target_date in b_lookup:
                aligned_a.append(val_a)
                aligned_b.append(b_lookup[target_date])

        return aligned_a, aligned_b

    def calculate_correlation(
        self,
        tracker_a_id: str,
        tracker_b_id: str,
        include_lag_analysis: bool = True,
        max_lag: int = 7
    ) -> CorrelationResult:
        """
        Calculate correlation between two trackers.

        Args:
            tracker_a_id: ID of first tracker
            tracker_b_id: ID of second tracker
            include_lag_analysis: Whether to analyze time-lagged correlations
            max_lag: Maximum lag days to analyze

        Returns:
            CorrelationResult with statistical analysis
        """
        tracker_a = self.trackers.get(tracker_a_id)
        tracker_b = self.trackers.get(tracker_b_id)

        if not tracker_a or not tracker_b:
            return CorrelationResult(
                tracker_a=tracker_a_id,
                tracker_b=tracker_b_id,
                correlation=0.0,
                p_value=1.0,
                sample_size=0,
                insight="Tracker not found",
                strength_label="error"
            )

        # Extract series
        dates_a, values_a = self._extract_series(tracker_a_id)
        dates_b, values_b = self._extract_series(tracker_b_id)

        # Align at lag 0 for main correlation
        aligned_a, aligned_b = self._align_series(
            dates_a, values_a, dates_b, values_b, lag=0
        )

        if len(aligned_a) < 10:
            return CorrelationResult(
                tracker_a=tracker_a_id,
                tracker_b=tracker_b_id,
                correlation=0.0,
                p_value=1.0,
                sample_size=len(aligned_a),
                insight="Insufficient data for analysis (need at least 10 overlapping days)",
                strength_label="insufficient_data"
            )

        # Determine correlation method based on types
        a_is_binary = tracker_a.tracker_type == TrackerType.BOOLEAN
        b_is_binary = tracker_b.tracker_type == TrackerType.BOOLEAN

        if a_is_binary and b_is_binary:
            # Chi-square test for two binary variables
            contingency = [
                [
                    sum(1 for i in range(len(aligned_a))
                        if aligned_a[i] == 0 and aligned_b[i] == 0),
                    sum(1 for i in range(len(aligned_a))
                        if aligned_a[i] == 0 and aligned_b[i] == 1)
                ],
                [
                    sum(1 for i in range(len(aligned_a))
                        if aligned_a[i] == 1 and aligned_b[i] == 0),
                    sum(1 for i in range(len(aligned_a))
                        if aligned_a[i] == 1 and aligned_b[i] == 1)
                ]
            ]
            chi2, p_value = StatisticsUtils.chi_square_2x2(contingency)
            n = len(aligned_a)
            correlation = math.sqrt(chi2 / n) if n > 0 else 0
            # Determine sign based on diagonal dominance
            if contingency[0][0] * contingency[1][1] < contingency[0][1] * contingency[1][0]:
                correlation = -correlation
        elif a_is_binary or b_is_binary:
            # Point-biserial correlation
            binary = aligned_a if a_is_binary else aligned_b
            continuous = aligned_b if a_is_binary else aligned_a
            correlation, p_value = StatisticsUtils.point_biserial_correlation(
                binary, continuous
            )
        else:
            # Pearson correlation for continuous variables
            correlation, p_value = StatisticsUtils.pearson_correlation(
                aligned_a, aligned_b
            )

        # Lag analysis
        lag_analysis = None
        if include_lag_analysis:
            lag_results = []
            optimal_lag = 0
            max_abs_corr = abs(correlation)

            for lag in range(-max_lag, max_lag + 1):
                lagged_a, lagged_b = self._align_series(
                    dates_a, values_a, dates_b, values_b, lag=lag
                )
                if len(lagged_a) >= 10:
                    lag_corr, _ = StatisticsUtils.pearson_correlation(
                        lagged_a, lagged_b
                    )
                    lag_results.append({"lag": lag, "correlation": lag_corr})

                    if abs(lag_corr) > max_abs_corr:
                        max_abs_corr = abs(lag_corr)
                        optimal_lag = lag

            lag_analysis = {
                "optimalLag": optimal_lag,
                "laggedCorrelations": lag_results
            }

        # Generate insight
        insight = self._generate_insight(
            tracker_a, tracker_b, correlation, p_value,
            len(aligned_a), lag_analysis
        )

        # Determine strength label
        abs_corr = abs(correlation)
        if abs_corr < 0.2:
            strength_label = "weak"
        elif abs_corr < 0.5:
            strength_label = "moderate"
        elif abs_corr < 0.7:
            strength_label = "strong"
        else:
            strength_label = "very_strong"

        return CorrelationResult(
            tracker_a=tracker_a_id,
            tracker_b=tracker_b_id,
            correlation=round(correlation, 4),
            p_value=round(p_value, 4),
            sample_size=len(aligned_a),
            insight=insight,
            strength_label=strength_label,
            lag_analysis=lag_analysis
        )

    def _generate_insight(
        self,
        tracker_a: TrackerConfig,
        tracker_b: TrackerConfig,
        correlation: float,
        p_value: float,
        sample_size: int,
        lag_analysis: Optional[Dict]
    ) -> str:
        """Generate human-readable insight from correlation analysis"""
        if p_value > 0.05:
            return (
                f"No statistically significant relationship found between "
                f"{tracker_a.name} and {tracker_b.name}."
            )

        direction = "positively" if correlation > 0 else "negatively"
        strength = abs(correlation)

        if strength < 0.3:
            strength_word = "weakly"
        elif strength < 0.5:
            strength_word = "moderately"
        elif strength < 0.7:
            strength_word = "strongly"
        else:
            strength_word = "very strongly"

        base_insight = (
            f"{tracker_a.name} is {strength_word} {direction} correlated "
            f"with {tracker_b.name}"
        )

        # Add lag insight if relevant
        if lag_analysis and lag_analysis.get("optimalLag", 0) != 0:
            lag = lag_analysis["optimalLag"]
            if lag > 0:
                base_insight += f". The effect appears {lag} day(s) later"
            else:
                base_insight += (
                    f". {tracker_b.name} tends to precede by {abs(lag)} day(s)"
                )

        # Add specific interpretations
        names_lower = (tracker_a.name.lower(), tracker_b.name.lower())
        if correlation < -0.5:
            if "caffeine" in names_lower[0] and "sleep" in names_lower[1]:
                base_insight += ". Consider reducing caffeine intake for better sleep"
            elif "sleep" in names_lower[0] and "mood" in names_lower[1]:
                base_insight += ". Prioritizing sleep may improve your mood"
        elif correlation > 0.5:
            if "exercise" in names_lower[0] and "mood" in names_lower[1]:
                base_insight += ". Regular exercise appears to boost mood"
            elif "sleep" in names_lower[0] and "energy" in names_lower[1]:
                base_insight += ". Getting enough sleep helps maintain energy levels"

        return base_insight + "."

    def find_all_correlations(
        self,
        min_correlation: float = 0.3,
        max_p_value: float = 0.05
    ) -> List[CorrelationResult]:
        """
        Find all significant correlations between trackers.

        Args:
            min_correlation: Minimum absolute correlation to include
            max_p_value: Maximum p-value to consider significant

        Returns:
            List of correlations sorted by absolute strength
        """
        results = []
        tracker_ids = list(self.trackers.keys())

        for i, tracker_a in enumerate(tracker_ids):
            for tracker_b in tracker_ids[i + 1:]:
                result = self.calculate_correlation(tracker_a, tracker_b)

                if (abs(result.correlation) >= min_correlation and
                        result.p_value <= max_p_value):
                    results.append(result)

        # Sort by absolute correlation strength
        results.sort(key=lambda x: abs(x.correlation), reverse=True)
        return results

    def calculate_conditional_probability(
        self,
        condition_tracker_id: str,
        condition_value: Union[bool, float],
        target_tracker_id: str,
        target_value: Union[bool, float]
    ) -> Dict[str, Any]:
        """
        Calculate conditional probability.

        Example: P(Migraine=True | LowSleep=True)
        "What's the probability of a migraine when sleep is low?"

        Args:
            condition_tracker_id: Tracker to condition on
            condition_value: Value to check (bool for boolean, threshold for numeric)
            target_tracker_id: Target tracker
            target_value: Target value to calculate probability for

        Returns:
            Dictionary with probability analysis
        """
        dates_cond, values_cond = self._extract_series(condition_tracker_id)
        dates_target, values_target = self._extract_series(target_tracker_id)

        target_lookup = dict(zip(dates_target, values_target))

        condition_met_count = 0
        both_met_count = 0

        for date, cond_val in zip(dates_cond, values_cond):
            # Check if condition is met
            if isinstance(condition_value, bool):
                cond_met = cond_val == (1.0 if condition_value else 0.0)
            else:
                cond_met = cond_val >= condition_value

            if cond_met and date in target_lookup:
                condition_met_count += 1
                target_val = target_lookup[date]

                if isinstance(target_value, bool):
                    target_met = target_val == (1.0 if target_value else 0.0)
                else:
                    target_met = target_val >= target_value

                if target_met:
                    both_met_count += 1

        if condition_met_count == 0:
            probability = 0.0
        else:
            probability = both_met_count / condition_met_count

        # Calculate baseline probability
        if values_target:
            if isinstance(target_value, bool):
                baseline = sum(
                    1 for v in values_target
                    if v == (1.0 if target_value else 0.0)
                ) / len(values_target)
            else:
                baseline = sum(
                    1 for v in values_target if v >= target_value
                ) / len(values_target)
        else:
            baseline = 0

        relative_risk = probability / baseline if baseline > 0 else float("inf")

        cond_tracker = self.trackers.get(condition_tracker_id)
        target_tracker = self.trackers.get(target_tracker_id)

        cond_name = cond_tracker.name if cond_tracker else condition_tracker_id
        target_name = target_tracker.name if target_tracker else target_tracker_id

        return {
            "conditionalProbability": round(probability, 4),
            "baselineProbability": round(baseline, 4),
            "relativeRisk": round(relative_risk, 2),
            "sampleSize": condition_met_count,
            "insight": (
                f"{round(probability * 100)}% chance of {target_name} "
                f"when {cond_name} condition is met "
                f"(vs {round(baseline * 100)}% baseline). "
                f"Risk is {round(relative_risk, 1)}x "
                f"{'higher' if relative_risk > 1 else 'lower'}."
            )
        }


def main():
    """Example usage of the CorrelationEngine"""
    # Sample tracker configurations
    trackers = [
        TrackerConfig(
            id="mood",
            name="Mood",
            tracker_type=TrackerType.SCALE,
            config={"min": 1, "max": 5},
            icon="😊"
        ),
        TrackerConfig(
            id="sleep",
            name="Sleep",
            tracker_type=TrackerType.NUMBER,
            config={"min": 0, "max": 12, "unit": "hours"},
            icon="😴"
        ),
        TrackerConfig(
            id="caffeine",
            name="Caffeine",
            tracker_type=TrackerType.NUMBER,
            config={"min": 0, "max": 500, "unit": "mg"},
            icon="☕"
        ),
        TrackerConfig(
            id="migraine",
            name="Migraine",
            tracker_type=TrackerType.BOOLEAN,
            config={},
            icon="🤕"
        ),
        TrackerConfig(
            id="energy",
            name="Energy",
            tracker_type=TrackerType.SCALE,
            config={"min": 1, "max": 10},
            icon="⚡"
        ),
    ]

    # Generate sample entries
    import random
    random.seed(42)

    entries = []
    prev_caffeine = 150
    prev_sleep = 7.5

    for day_offset in range(365):
        date = (datetime(2024, 1, 1) + timedelta(days=day_offset)).strftime("%Y-%m-%d")
        day_of_week = (datetime(2024, 1, 1) + timedelta(days=day_offset)).weekday()
        is_weekend = day_of_week in [5, 6]

        # Skip some days randomly
        if random.random() < 0.1:
            continue

        # Generate correlated data
        base_caffeine = 80 if is_weekend else 180
        caffeine = max(0, min(400, int(
            base_caffeine + random.gauss(0, 50) + (prev_caffeine - 150) * 0.2
        )))

        base_sleep = 8.5 if is_weekend else 7.0
        caffeine_effect = -0.015 * (caffeine - 100)
        sleep = max(4, min(11, round(
            base_sleep + caffeine_effect + random.gauss(0, 0.8), 1
        )))

        sleep_effect = (sleep - 7) * 0.8
        energy = max(1, min(10, round(5 + sleep_effect + random.gauss(0, 1.5))))

        sleep_mood_effect = (prev_sleep - 7) * 0.3
        weekend_effect = 0.5 if is_weekend else 0
        mood = max(1, min(5, round(
            3 + sleep_mood_effect + weekend_effect + random.gauss(0, 0.6)
        )))

        migraine_prob = 0.05
        if prev_sleep < 6:
            migraine_prob += 0.15
        if caffeine > 300:
            migraine_prob += 0.10
        has_migraine = random.random() < migraine_prob

        entries.append({
            "date": date,
            "data": {
                "mood": {"value": mood},
                "sleep": {"value": sleep},
                "caffeine": {"value": caffeine},
                "energy": {"value": energy},
                "migraine": {"value": has_migraine}
            }
        })

        prev_caffeine = caffeine
        prev_sleep = sleep

    # Create engine and find correlations
    engine = CorrelationEngine(entries, trackers)

    print("=" * 60)
    print("EasyTracker Correlation Analysis")
    print("=" * 60)

    # Find all significant correlations
    correlations = engine.find_all_correlations(min_correlation=0.2, max_p_value=0.1)

    print(f"\nFound {len(correlations)} significant correlations:\n")

    for corr in correlations:
        print(f"  {corr.tracker_a} ↔ {corr.tracker_b}")
        print(f"    Correlation: {corr.correlation:+.2f} ({corr.strength_label})")
        print(f"    P-value: {corr.p_value:.4f}")
        print(f"    Sample size: {corr.sample_size}")
        print(f"    Insight: {corr.insight}")
        print()

    # Conditional probability example
    print("-" * 60)
    print("Conditional Probability Analysis:")
    print("-" * 60)

    prob_result = engine.calculate_conditional_probability(
        condition_tracker_id="sleep",
        condition_value=6.0,  # Sleep >= 6 hours
        target_tracker_id="migraine",
        target_value=True
    )
    print(f"\n{prob_result['insight']}")

    # Export results as JSON
    print("\n" + "=" * 60)
    print("JSON Export:")
    print("=" * 60)
    results_json = json.dumps([c.to_dict() for c in correlations[:3]], indent=2)
    print(results_json)


if __name__ == "__main__":
    main()
