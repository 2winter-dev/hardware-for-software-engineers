"""Run the Clock sketch's portable state logic without connecting a board."""
from pathlib import Path
import shutil
import subprocess
import tempfile

if __name__ == "__main__":
    root = Path(__file__).resolve().parent
    compiler = shutil.which("c++") or shutil.which("g++")
    if not compiler:
        raise SystemExit("请先安装支持 C++11 的 c++ 或 g++ 编译器。")
    with tempfile.TemporaryDirectory() as dest:
        exe = Path(dest) / "check.exe"
        subprocess.run([compiler, "-std=c++11", "-Wall", "-Werror", "-Wextra",
                        str(root / "tests/state.cpp"), "-o", str(exe)], check=True)
        subprocess.run([str(exe)], check=True)
