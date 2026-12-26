"""Optional regeneration with fonttools==4.69.1 and brotli==1.2.1.

The WOFF2 outputs are committed. Neither Python nor FontTools runs on Vercel.
"""
import json
import shutil
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "node_modules/@fontsource-variable/noto-sans-arabic"
FONT = SOURCE / "files/noto-sans-arabic-arabic-wght-normal.woff2"
TARGET = ROOT / "app/fonts"
TERMS = (ROOT / "messages/ar.json").read_text(encoding="utf-8")
LANGUAGE = json.loads((ROOT / "messages/en.json").read_text(encoding="utf-8"))["nav"]["language"]
SERIF = ROOT / "node_modules/@fontsource-variable/source-serif-4"
ITALIC = SERIF / "files/source-serif-4-latin-wght-italic.woff2"


def build(name, characters, weights, source=FONT):
    font = TTFont(source, recalcTimestamp=False)
    expected = set(font.getBestCmap()) & characters
    options = subset.Options()
    # Keep cursive shaping, marks, contextual forms, ligatures and kerning.
    options.layout_features = ["*"]
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    options.name_languages = [0x409]
    worker = subset.Subsetter(options=options)
    worker.populate(unicodes=characters)
    worker.subset(font)
    instantiateVariableFont(font, {"wght": weights}, inplace=True)
    font.flavor = "woff2"
    file = TARGET / (name + ".woff2")
    font.save(file)
    saved = TTFont(file)
    assert expected <= set(saved.getBestCmap())
    assert all(key in saved for key in ["GSUB", "GPOS"])
    print(file.name, file.stat().st_size, "bytes")


if __name__ == "__main__":
    TARGET.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(SOURCE / "LICENSE", TARGET / "OFL-Noto-Arabic.txt")
    # Retain the entire standard Arabic block for user-entered labels, not just
    # the letters in the interface, plus Extended A/B, Supplement and joiners.
    repertoire = {ord(c) for c in TERMS if ord(c) > 127}
    for start, end in [(0x600, 0x6FF), (0x750, 0x77F), (0x870, 0x8FF), (0x200C, 0x200F)]:
        repertoire.update(range(start, end + 1))
    repertoire.add(0x25CC)
    build("arabic", repertoire, (400, 800))
    build("language", {ord(c) for c in LANGUAGE}, 700)
    # The landing page is the only consumer of the italic face. Keep all basic
    # Latin characters so English copy can change without regenerating fonts.
    shutil.copyfile(SERIF / "LICENSE", TARGET / "OFL-Source-Serif.txt")
    build("display", set(range(32, 127)) | set(range(0x2010, 0x2027)), 530, ITALIC)
