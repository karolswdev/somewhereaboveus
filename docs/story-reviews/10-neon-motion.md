# agy Neon XHigh on the Blender performance

[Production decisions](../story-feedback.md#the-blender-comparison) · [Animation](../../scripts/blender/performance.py)

## First pass

The first CLI turn timed out mid-key at seven minutes. The fragment ends at frame 63. We used the earlier keys and directed the recovery from the description. The complete compact take follows the fragment.

**Critique & Concept**

In [sheet.jpg](../story-stills/initial-motion.jpg) and [night.py](../../scripts/blender/night.py), `Root` stays frozen at zero, hinging sleeves off an ungrounded pillar. At `Offer` (56), `Cuff.L` aims down the lens as a flat dark tunnel while `Hood` pitches downward (`+13°` combined), breaking eyeline and separating from the counter ticket. At `Follow` (82), negative `Hood` yaw turns screen-left, away from the ticket's screen-right arc ([stage.ts](../../src/story/stage.ts)). Only frame 28 branches on `small`, leaving child and adult identical thereafter.

This 15-pose take builds thought-led weight: early notice (`14`), turning `.L` toward the recorder to gather (`38`), shoulder-led scoop (`47`), a 3/4 offer (`56`) with weightless release lift (`63`), elbow-led drop while the hood tracks screen-right (`73`–`82`), and an inward-gathered bow with settle (`93`–`133`). The child leans, reaches high, and looks up; the tall adult stays vertical, restrained, and downward-gazing, keeping the train grounded.

```python
def take(small):
    if small:
        return {
            # Neutral rest
            1: {},
            # Early notice: hood leads gently before torso commits
            14: {
                'Root': (0.5, 0.5, 2),
                'Spine': (1, 0.5, 2),
                'Hood': (-7, -5, 4),
                'Shoulder.L': (-3, -2, 0),
                'Cuff.L': (-4, 1, 1),
                'Shoulder.R': (-2, 1, 1),
                'Cuff.R': (-4, -2, 1),
            },
            # Listening: small upward gaze, curious tilt, quiet readiness
            28: {
                'Root': (1, 1, 4),
                'Spine': (3, 1, 4),
                'Hood': (-14, -11, -2),
                'Shoulder.L': (-8, -4, 0),
                'Cuff.L': (-12, 3, 2),
                'Shoulder.R': (-5, 2, 2),
                'Cuff.R': (-10, -5, 2),
            },
            # Thought & gather: turn and reach .L toward recorder/counter (+X)
            38: {
                'Root': (2, 1.5, 6),
                'Spine': (4, 2, 8),
                'Hood': (6, 3, 12),
                'Shoulder.L': (-18, -16, 4),
                'Cuff.L': (-24, -2, 6),
                'Shoulder.R': (-4, -3, 3),
                'Cuff.R': (-13, -8, 3),
            },
            # Scoop anticipation: shoulder leads arc up while cuff trails
            47: {
                'Root': (3, -0.5, 4),
                'Spine': (5.5, -1, 6),
                'Hood': (-13, -3, 7),
                'Shoulder.L': (-45, -25, 4),
                'Cuff.L': (-40, 6, -4),
                'Shoulder.R': (3, 5, -2),
                'Cuff.R': (-14, -5, -2),
            },
            # Committed offer ready to hold: 3/4 sleeve (~0.31,-0.53,1.32), upward gaze, .R counterweight
            56: {
                'Root': (3, -0.5, 3),
                'Spine': (5, -1.5, 5),
                'Hood': (-18, -3, 6),
                'Shoulder.L': (-51, -28, 4),
                'Cuff.L': (-58, 10, -8),
                'Shoulder.R': (6, 6, -3),
                'Cuff.R': (-14, -4, -3),
            },
            # Living breath / unburdened release as ticket lifts off cuff
            63: {
                'Root': (2, -0.5, 3),
                'Spine': (3, -1.5, 5),
                'Hood': (-21, 1, 10),
                'Shoulder.L': (-49, -26, 3),
                'Cuff.L': (-62, 11, -7),
                'Shoulder.R': (4, 5, -2),
                'Cuff.R': (-13, -4
```

## Compact take

The charts below give frames followed by angles in degrees. The columns are spine pitch and yaw, hood pitch and roll, left shoulder pitch and roll, left elbow pitch and roll, then right shoulder and elbow pitch. The character’s left sleeve appears on the right of the screen.

```text
1 0 0 0 0 0 0 0 0 0 0
14 -2 -3 -13 5 -3 -2 -6 0 -4 -10
28 2 -2 -21 10 -7 -5 -14 2 -7 -15
38 -1 1 2 2 -16 -13 -30 4 -14 -26
47 4 6 -19 -2 -44 -31 -42 6 -12 -22
56 7 8 -24 -4 -50 -27 -65 11 -10 -17
70 8 9 -27 -6 -53 -26 -68 12 -9 -16
82 9 -3 -15 6 -34 -11 -36 3 -6 -12
96 3 -4 -4 4 -14 -4 -18 1 -4 -8
114 -2 -1 6 2 -4 -1 -7 0 -2 -4
130 -1 0 2 1 -1 0 -2 0 0 -1
144 0 0 0 0 0 0 0 0 0 0
```

**Acting:** Hood leads into a tilted listen, then dips shyly while the right arm tucks in hesitation. The left elbow arcs wide with forearm drag, unfurling into a breathing expectant hold. Spine and hood track the paper across as the empty arm lingers, settling through a shy hood drop, head last.

**Tall adult:** Cut hesitation and right-arm tuck; shift hood pitch positive to look down; halve spine angles and hood roll; trim left-arm lift ~30% for reach; hit an earlier, flatter hold; recover without recoil.

## Cross-review

Both artists received the same pair. A or 1 is the Fable chart, B or 2 is the first Neon excerpt.

**Select Take 2.** On a live armature, Take 1’s frozen root starves the damped hem, omits hood yaw, and mirrors `.R`. Take 2 grounds weight, angles the wrist ticket socket 3/4, and sweeps cloth lining spring bones cleanly, though its poise feels too adult.

**Best acting:** Take 2’s shoulder-led scoop with `.R` counterweight (47–56) sells earnest effort; Take 1’s elbow opening after handoff (76) nails childlike impulse.

**Cut:** Take 1’s chest clutch (38, clips lining) and overshoot (46, rings springs); Take 2’s counter reach (38, fights the socket) and rushed 63 recoil. Hold longer; graft 76.

**Clerk:** Block tall, off-axis, torso still; never mirror the lean. Let 56 breathe, drop eyes first, then pluck flatly screen-right across the rising arc.
