"""Estimate battery life at a common, constant-voltage supply boundary."""
import argparse
from math import isfinite


def estimate(awake_ma, awake_s, sleep_ma, sleep_s, usable_mah):
    if not all(isfinite(x) and x >= 0 for x in (awake_ma, awake_s, sleep_ma, sleep_s, usable_mah)):
        raise ValueError("只接受非负的有限数")
    charge = awake_ma * awake_s + sleep_ma * sleep_s
    period = awake_s + sleep_s
    if not (charge > 0 and period > 0 and usable_mah > 0):
        raise ValueError("每轮耗电、总时间和可用容量都必须大于零")
    current = charge / period
    if not isfinite(current) or current <= 0 or not isfinite(usable_mah / current):
        raise ValueError("数值过大或过小")
    return current, usable_mah / current


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="用同一供电端的读数估计理想续航")
    for key in ("awake_ma", "awake_s", "sleep_ma", "sleep_s", "usable_mah"):
        parser.add_argument(key, type=float)
    try:
        current, hours = estimate(**vars(parser.parse_args()))
    except ValueError as exc:
        parser.error(str(exc))
    print(f"平均 {current:.4g} mA，理想续航 {hours:.4g} 小时，约 {hours/24:.4g} 天")
    print("未计入供电中断、温度变化和计划外重启。")
