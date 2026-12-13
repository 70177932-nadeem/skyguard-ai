"""Create a synthetic drone telemetry dataset and save it as drone_data.csv."""

import numpy as np
import pandas as pd
from pathlib import Path

# Same random numbers every time we run the script.
np.random.seed(42)

# How many rows to create for each flight condition.
CLASS_COUNTS = {
    "Healthy": 3000,
    "Motor Fault": 1500,
    "Battery Fault": 1500,
}

# Normal distribution settings: (mean, standard deviation) for each sensor.
DISTRIBUTIONS = {
    "Healthy": {
        "vibration": (0.8, 0.25),
        "temperature": (45, 6),
        "voltage": (15.2, 0.4),
        "current": (18, 3),
        "rpm": (5500, 400),
    },
    "Motor Fault": {
        "vibration": (2.2, 0.7),
        "temperature": (70, 9),
        "voltage": (15.0, 0.5),
        "current": (28, 5),
        "rpm": (4600, 700),
    },
    "Battery Fault": {
        "vibration": (1.0, 0.35),
        "temperature": (55, 8),
        "voltage": (13.2, 0.6),
        "current": (24, 5),
        "rpm": (4900, 600),
    },
}

FEATURES = ["vibration", "temperature", "voltage", "current", "rpm"]


def sample_features(label, row_count):
    """Draw sensor values for one class from its normal distribution."""
    samples = {}
    for feature in FEATURES:
        mean, std = DISTRIBUTIONS[label][feature]
        samples[feature] = np.random.normal(mean, std, row_count)
    return samples


def clip_to_realistic_ranges(samples):
    """Keep every sensor inside a range a real drone could produce."""
    samples["vibration"] = np.clip(samples["vibration"], 0.1, None)
    samples["temperature"] = np.clip(samples["temperature"], 15, 110)
    samples["voltage"] = np.clip(samples["voltage"], 10, 17)
    samples["current"] = np.clip(samples["current"], 2, 60)
    samples["rpm"] = np.clip(samples["rpm"], 1500, 8000)


# Build one block of rows per class, then stack them together.
blocks = []

for label, row_count in CLASS_COUNTS.items():
    samples = sample_features(label, row_count)

    # About 5% of rows use another class's sensor pattern, but keep this label.
    # That overlap stops the model from becoming perfectly accurate.
    mix_count = int(round(row_count * 0.05))
    mix_indexes = np.random.choice(row_count, size=mix_count, replace=False)
    other_labels = [name for name in CLASS_COUNTS if name != label]
    chosen_labels = np.random.choice(other_labels, size=mix_count)

    for other_label in other_labels:
        picked = chosen_labels == other_label
        picked_count = int(picked.sum())
        if picked_count == 0:
            continue
        alternate = sample_features(other_label, picked_count)
        row_indexes = mix_indexes[picked]
        for feature in FEATURES:
            samples[feature][row_indexes] = alternate[feature]

    clip_to_realistic_ranges(samples)

    block = pd.DataFrame(samples)
    # Sensor readings to 2 decimals; RPM is a whole number.
    for feature in FEATURES:
        if feature == "rpm":
            block[feature] = block[feature].round().astype(int)
        else:
            block[feature] = block[feature].round(2)
    block["label"] = label
    blocks.append(block)

# Shuffle so the classes are mixed instead of grouped together.
drone_data = pd.concat(blocks, ignore_index=True)
drone_data = drone_data.sample(frac=1, random_state=42).reset_index(drop=True)

# Save next to this script, even if the command is run from another folder.
output_path = Path(__file__).resolve().parent / "drone_data.csv"
drone_data.to_csv(output_path, index=False)

print("Class counts:")
print(drone_data["label"].value_counts())
print()
print("First 5 rows:")
print(drone_data.head())
print()
print(f"Saved {len(drone_data)} rows to {output_path}")
