#!/usr/bin/env python3
"""Subset the bundled fonts to the characters used by the static site.

Requires fonttools + brotli (only when updating fonts):
    python -m pip install fonttools brotli
    python scripts/subset-fonts.py --source /path/to/downloaded-ttfs

Source fonts are not kept in this repository. They come from Google Fonts:
- NotoSerifSC[wght].ttf and NotoSansSC[wght].ttf (ofl/notoserifsc, ofl/notosanssc)
- Newsreader[opsz,wght].ttf (ofl/newsreader)
- JetBrainsMono[wght].ttf (ofl/jetbrainsmono)
Run this script after editing Chinese copy so newly added characters are included.
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "fonts"

# Text that appears in generated pages or runtime messages. Include files that
# hold visible copy, plus JS strings used by the interactive demos.
SOURCES = [
    *sorted((ROOT / "src").glob("*.mjs")),
    ROOT / "scripts" / "build.mjs",
    ROOT / "public" / "site.js",
]

LATIN = "".join(chr(c) for c in range(0x20, 0x7F)) + "".join(
    chr(c) for c in [0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x00B7, 0x00D7, 0x2192, 0x2212]
)
CJK_EXTRA = "".join(chr(c) for c in range(0x2000, 0x206F)) + "".join(
    chr(c) for c in range(0x3000, 0x3040)
) + "".join(chr(c) for c in range(0xFF00, 0xFFF0)) + "，。、；：？！（）【】《》「」『』…—·×→✓"


def collect_text() -> str:
    parts = []
    for file in SOURCES:
        if file.exists():
            parts.append(file.read_text(encoding="utf-8"))
    return "\n".join(parts)


def write_charsets() -> tuple[Path, Path]:
    text = collect_text()
    cjk = {ch for ch in text if ord(ch) >= 0x3400 or ch in CJK_EXTRA}
    cjk.update(CJK_EXTRA)
    latin = {ch for ch in LATIN if ch.isprintable() or ch == " "}
    # Keep symbols that show up in headings/labels and may fall through to the CJK face.
    latin.update("×→–—·…✓")
    work = ROOT / ".cache" / "fonts"
    work.mkdir(parents=True, exist_ok=True)
    cjk_file = work / "chars-cjk.txt"
    latin_file = work / "chars-latin.txt"
    cjk_file.write_text("".join(sorted(cjk)), encoding="utf-8")
    latin_file.write_text("".join(sorted(latin)), encoding="utf-8")
    return cjk_file, latin_file


def run_subset(src: Path, dst: Path, char_file: Path) -> None:
    if not src.exists():
        raise FileNotFoundError(f"Missing source font: {src}")
    command = [
        sys.executable,
        "-m",
        "fontTools.subset",
        str(src),
        f"--text-file={char_file}",
        f"--output-file={dst}",
        "--flavor=woff2",
        "--layout-features=kern,liga,locl,ccmp,calt",
        "--no-hinting",
        "--desubroutinize",
        "--name-IDs=*",
        "--drop-tables+=DSIG",
    ]
    subprocess.run(command, check=True)
    print(f"{dst.relative_to(ROOT)}  {dst.stat().st_size / 1024:.1f} KB")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=Path.cwd())
    args = parser.parse_args()
    src = args.source
    cjk, latin = write_charsets()
    OUT.mkdir(parents=True, exist_ok=True)

    run_subset(src / "NotoSerifSC.ttf", OUT / "xeon-serif.woff2", cjk)
    run_subset(src / "NotoSansSC.ttf", OUT / "xeon-sans.woff2", cjk)
    run_subset(src / "Newsreader.ttf", OUT / "newsreader.woff2", latin)
    run_subset(src / "JetBrainsMono.ttf", OUT / "jetbrains-mono.woff2", latin)

    licenses = {
        "OFL-NotoSerifSC.txt": "OFL-serif.txt",
        "OFL-NotoSansSC.txt": "OFL-sans.txt",
        "OFL-Newsreader.txt": "OFL-newsreader.txt",
        "OFL-JetBrainsMono.txt": "OFL-jetbrains.txt",
    }
    for target, original in licenses.items():
        if (src / original).exists():
            shutil.copyfile(src / original, OUT / target)
    print("Font subsets updated.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
