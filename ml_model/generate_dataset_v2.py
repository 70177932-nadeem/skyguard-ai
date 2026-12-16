"""
SkyGuard AI - Physics-based SIMULATED drone telemetry generator (version 2)

IMPORTANT: this data is SIMULATED. It is NOT recorded from a real drone.
It is built from simple physics equations (a "digital twin" of a quadcopter),
so the numbers are connected to each other the way they are on a real drone.
The constants below are ASSUMED typical values for a 1.0-1.8 kg quadcopter
with a 4S LiPo battery. Always say "simulated" in the report and README.

How one flight snapshot is created
----------------------------------
1. Random flight conditions: drone mass, how hard the pilot maneuvers,
   outside temperature, how long the drone has been flying.
2. The propellers must make enough thrust to carry the drone:
       thrust per motor = mass * g / 4 * maneuver_load
       thrust = K_THRUST * rpm^2           ->  rpm needed
3. Mechanical power per motor grows with rpm cubed:
       P_mech = K_POWER * rpm^3
4. Electrical power = mechanical power / motor efficiency (+ avionics).
5. Battery: open-circuit voltage depends on charge (SOC). When the motors
   pull current, the voltage sags:
       V = V_open - I * R_internal ,   I = P_electrical / V
   (solved by repeating the calculation a few times)
   Motors also have a voltage limit: max_rpm ~ KV * V * factor.
6. Motor temperature: heat = electrical power lost inside the motor.
       T = T_outside + R_thermal * heat * (1 - exp(-flight_time / tau))
7. Vibration (g RMS): frame noise + wind turbulence + propeller imbalance
   (grows with rpm^2) + bearing noise + winding noise, added in quadrature.
8. Sensor noise is added to every reading at the end.

Fault types
-----------
Motor Fault   : bearing wear (friction, heat, vibration, lower rpm)
                damaged propeller (imbalance vibration, needs more rpm)
                winding fault (lower efficiency, more current and heat)
Battery Fault : high internal resistance (aged battery, big voltage sag)
                weak cell (one cell lower than the others)
                deep discharge (battery almost empty)
Fault severity is random from mild to strong, so mild faults look close to
Healthy. This gives natural overlap between classes (no fake label swapping).
"""

from pathlib import Path

import numpy as np
import pandas as pd

# ----------------------------- settings --------------------------------
SEED = 42
N_HEALTHY = 3000
N_MOTOR = 1500      # 500 bearing + 500 propeller + 500 winding
N_BATTERY = 1500    # 500 resistance + 500 weak cell + 500 deep discharge

# ------------------- assumed physical constants -------------------------
G = 9.81                    # gravity (m/s^2)
K_THRUST = 1.216e-7         # thrust (N) = K_THRUST * rpm^2   (per motor)
K_POWER = 3.306e-10         # mechanical power (W) = K_POWER * rpm^3 (per motor)
MOTOR_KV = 720              # rpm per volt (no load)
VOLT_LIMIT_FACTOR = 0.62    # loaded max rpm = factor * KV * volts
P_AVIONICS = 8.0            # flight controller, receiver, GPS (watts)
N_CELLS = 4                 # 4S LiPo battery
TAU_MIN = 5.0               # motor heating time constant (minutes)

# LiPo open-circuit voltage per cell versus state of charge (0 to 1)
SOC_POINTS = [0.00, 0.05, 0.10, 0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.80, 0.90, 1.00]
CELL_V_POINTS = [3.30, 3.45, 3.55, 3.66, 3.71, 3.75, 3.79, 3.84, 3.90, 3.98, 4.10, 4.20]

FEATURES = ["vibration", "temperature", "voltage", "current", "rpm"]

rng = np.random.default_rng(SEED)


def simulate(n, motor_fault=None, battery_fault=None):
    """Create n simulated flight snapshots. Returns a DataFrame (5 features)."""
    zero = np.zeros(n)

    # ---- 1. flight conditions ----
    mass = rng.uniform(1.0, 1.8, n)                    # kg
    load = rng.uniform(1.0, 1.35, n)                   # 1.0 = hover, more = maneuvering
    t_out = np.clip(rng.normal(28, 6, n), 12, 45)      # outside temperature (C)
    flight_min = rng.uniform(2, 15, n)                 # minutes flown so far
    severity = rng.uniform(0.25, 1.0, n)               # 0.25 mild ... 1.0 severe

    # ---- 2. motor and propeller health ----
    eta = np.clip(rng.normal(0.82, 0.02, n), 0.74, 0.88)   # motor + ESC efficiency
    prop_eff = np.ones(n)
    p_fric = zero.copy()          # extra friction power (W)
    wind_loss = zero.copy()       # efficiency loss of a bad winding
    imbalance = np.abs(rng.normal(0, 0.30, n))   # normal small prop imbalance
    bearing_vib = zero.copy()
    winding_vib = zero.copy()
    rpm_drop = zero.copy()        # fraction of rpm lost because of the fault

    if motor_fault == "bearing":
        p_fric = severity * rng.uniform(8, 25, n)
        bearing_vib = severity * rng.uniform(0.8, 2.0, n)
        rpm_drop = 0.10 * severity
    elif motor_fault == "propeller":
        prop_eff = 1 - 0.20 * severity
        imbalance = imbalance + severity * rng.uniform(1.0, 2.4, n)
    elif motor_fault == "winding":
        wind_loss = 0.30 * severity
        winding_vib = severity * rng.uniform(0.3, 0.9, n)
        rpm_drop = 0.08 * severity

    # ---- 3. battery health ----
    soc = rng.uniform(0.35, 1.0, n)               # healthy flights land above ~35 %
    r_mult = rng.uniform(1.0, 1.4, n)             # internal resistance multiplier
    cell_drop = zero.copy()                       # weak cell voltage drop (V)

    if battery_fault == "resistance":
        r_mult = 1 + severity * rng.uniform(3.0, 6.0, n)
    elif battery_fault == "weak_cell":
        cell_drop = severity * rng.uniform(0.3, 0.8, n)
        r_mult = rng.uniform(1.2, 2.2, n)
    elif battery_fault == "deep_discharge":
        soc = 0.20 - 0.18 * severity
        r_mult = rng.uniform(1.5, 3.0, n)

    r_pack = rng.uniform(0.020, 0.040, n) * r_mult
    v_open = N_CELLS * np.interp(soc, SOC_POINTS, CELL_V_POINTS) - cell_drop

    # ---- 4. rpm needed to carry the drone ----
    thrust = mass * G / 4 * load
    rpm_req = np.sqrt(thrust / (K_THRUST * prop_eff))

    # ---- 5. repeat the calculation until voltage, current and rpm agree ----
    v = v_open.copy()
    eta_f = eta * (1 - wind_loss)
    for _ in range(25):
        rpm = np.minimum(rpm_req, VOLT_LIMIT_FACTOR * MOTOR_KV * v)
        p_mech = K_POWER * rpm ** 3
        elec_faulty = (p_mech + p_fric) / eta_f     # the one weak motor
        elec_other = p_mech / eta                   # the three normal motors
        p_total = elec_faulty + 3 * elec_other + P_AVIONICS
        i_total = p_total / v
        v = 0.5 * v + 0.5 * np.clip(v_open - i_total * r_pack, 9.0, None)

    # ---- 6. temperature of the hottest motor ----
    heat_hot = elec_faulty - p_mech
    r_thermal = rng.uniform(1.5, 2.3, n)            # C per watt
    temp = t_out + r_thermal * heat_hot * (1 - np.exp(-flight_min / TAU_MIN))

    # ---- 7. vibration (g RMS) ----
    rpm_ratio = rpm / 5500
    v_floor = np.clip(rng.normal(0.62, 0.10, n), 0.35, None)
    v_wind = np.abs(rng.normal(0, 0.15, n))
    v_prop = 0.9 * imbalance * rpm_ratio ** 2
    v_bear = bearing_vib * rpm_ratio
    vib = np.sqrt(v_floor ** 2 + v_wind ** 2 + v_prop ** 2 + v_bear ** 2 + winding_vib ** 2)

    # ---- 8. what the sensors report (with noise) ----
    df = pd.DataFrame({
        "vibration": vib * (1 + rng.normal(0, 0.06, n)),
        "temperature": temp + rng.normal(0, 1.5, n),
        "voltage": v + rng.normal(0, 0.06, n),
        "current": i_total + rng.normal(0, 0.4, n),
        "rpm": rpm * (1 - rpm_drop) * (1 + rng.normal(0, 0.015, n)),
    })
    return df


def build_dataset():
    parts = []

    healthy = simulate(N_HEALTHY)
    healthy["label"] = "Healthy"
    parts.append(healthy)

    for kind in ["bearing", "propeller", "winding"]:
        part = simulate(N_MOTOR // 3, motor_fault=kind)
        part["label"] = "Motor Fault"
        parts.append(part)

    for kind in ["resistance", "weak_cell", "deep_discharge"]:
        part = simulate(N_BATTERY // 3, battery_fault=kind)
        part["label"] = "Battery Fault"
        parts.append(part)

    data = pd.concat(parts, ignore_index=True)

    # keep values inside realistic sensor ranges
    data["vibration"] = data["vibration"].clip(lower=0.1)
    data["temperature"] = data["temperature"].clip(15, 110)
    data["voltage"] = data["voltage"].clip(10, 17)
    data["current"] = data["current"].clip(2, 60)
    data["rpm"] = data["rpm"].clip(1500, 8000)

    # shuffle, then round
    data = data.sample(frac=1, random_state=SEED).reset_index(drop=True)
    data = data.round({"vibration": 2, "temperature": 2, "voltage": 2, "current": 2})
    data["rpm"] = data["rpm"].round().astype(int)
    return data[FEATURES + ["label"]]


def main():
    folder = Path(__file__).resolve().parent
    data = build_dataset()

    csv_path = folder / "drone_data.csv"
    data.to_csv(csv_path, index=False)

    print("Saved:", csv_path)
    print("\nClass counts:")
    print(data["label"].value_counts())

    order = ["Healthy", "Motor Fault", "Battery Fault"]
    summary = data.groupby("label")[FEATURES].agg(["mean", "std"]).round(2).loc[order]
    print("\nMean and standard deviation per class:")
    print(summary.to_string())

    # numbers you can use for slider zones and example buttons
    rows = []
    for label in order:
        sub = data[data["label"] == label]
        for col in FEATURES:
            q = sub[col].quantile([0.05, 0.50, 0.95])
            rows.append({"class": label, "feature": col,
                         "p05": round(q.iloc[0], 2),
                         "median": round(q.iloc[1], 2),
                         "p95": round(q.iloc[2], 2)})
    stats = pd.DataFrame(rows)
    stats.to_csv(folder / "dataset_summary.csv", index=False)
    print("\nMedian (use for example buttons) and 5%-95% range per class:")
    print(stats.to_string(index=False))

    # picture for the report
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        fig, axes = plt.subplots(1, 5, figsize=(20, 3.6))
        colors = {"Healthy": "#22c55e", "Motor Fault": "#ef4444", "Battery Fault": "#f59e0b"}
        for ax, col in zip(axes, FEATURES):
            for label in order:
                ax.hist(data.loc[data["label"] == label, col], bins=40,
                        alpha=0.55, label=label, color=colors[label])
            ax.set_title(col)
        axes[0].legend()
        fig.suptitle("Simulated telemetry distributions per class")
        fig.tight_layout()
        fig.savefig(folder / "dataset_distributions.png", dpi=130)
        print("\nSaved: dataset_distributions.png and dataset_summary.csv")
    except Exception as err:  # the picture is optional
        print("\nCould not draw the picture (optional):", err)


if __name__ == "__main__":
    main()
