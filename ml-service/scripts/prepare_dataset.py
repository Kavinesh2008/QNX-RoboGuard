"""
Dataset Preparation Script for QNX RoboGuard
Generates a clearly labelled synthetic demonstration dataset of industrial robotic
motor telemetry (vibration, temperature, speed, current) with physically grounded
fault regimes so the Random Forest classifier learns meaningful boundaries.
"""
import os
import numpy as np
import pandas as pd

RNG = np.random.default_rng(42)

REGIMES = [
    # (fault_category, condition, n_samples, vib_range, temp_range, speed_range, curr_range)
    ("Nominal Operation", "NORMAL", 700, (0.8, 2.6), (38.0, 58.0), (1380, 1560), (9.5, 15.0)),
    ("Early Bearing Wear", "WARNING", 350, (3.6, 5.2), (55.0, 70.0), (1320, 1520), (13.5, 17.8)),
    ("Thermal Overload", "WARNING", 350, (2.2, 4.0), (72.0, 84.0), (1250, 1480), (16.5, 20.5)),
    ("Electrical Overcurrent", "ABNORMAL", 300, (2.8, 4.8), (66.0, 82.0), (1180, 1440), (20.8, 25.5)),
    ("Rotor / Speed Instability", "ABNORMAL", 300, (4.5, 6.6), (62.0, 78.0), (760, 1140), (15.0, 21.0)),
    ("Critical Multi-Fault", "CRITICAL", 400, (6.8, 10.5), (86.0, 108.0), (650, 1220), (24.5, 33.0)),
]


def generate_dataset(output_path: str) -> pd.DataFrame:
    rows = []
    for fault_category, condition, n, vib_r, temp_r, spd_r, cur_r in REGIMES:
        vib = RNG.uniform(vib_r[0], vib_r[1], n) + RNG.normal(0, 0.15, n)
        temp = RNG.uniform(temp_r[0], temp_r[1], n) + RNG.normal(0, 0.8, n)
        speed = RNG.uniform(spd_r[0], spd_r[1], n) + RNG.normal(0, 15.0, n)
        current = RNG.uniform(cur_r[0], cur_r[1], n) + RNG.normal(0, 0.35, n)

        for v, t, s, c in zip(vib, temp, speed, current):
            rows.append(
                {
                    "vibration": round(float(max(0.1, v)), 3),
                    "temperature": round(float(max(20.0, t)), 2),
                    "speed": round(float(max(0.0, s)), 1),
                    "current": round(float(max(0.5, c)), 2),
                    "condition": condition,
                    "fault_category": fault_category,
                }
            )

    df = pd.DataFrame(rows).sample(frac=1.0, random_state=42).reset_index(drop=True)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"[Dataset] Generated {len(df)} labelled demonstration samples -> {output_path}")
    return df


if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out_csv = os.path.join(base_dir, "data", "motor_fault_dataset.csv")
    generate_dataset(out_csv)
