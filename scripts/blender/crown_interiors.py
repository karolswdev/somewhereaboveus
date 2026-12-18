"""Crown kit -> public/models/crown_interiors.glb

  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/crown_interiors.py
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import *  # noqa: E402,F401


def marker():
    c = Clay()
    c.box(0, .05, 0, .1, .1, .1)
    c.finish('Marker_interiors', smooth=False)


begin()
marker()
export('crown_interiors.glb')
