# Claude Fable 5.2 on the Blender performance

[Production decisions](../story-feedback.md#the-blender-comparison) · [Animation](../../scripts/blender/performance.py)

The initial long-form CLI request stalled without returning a take. The compact keyframe request and the subsequent head-to-head review below both completed on Fable 5.2.

## Compact take

The charts below give frames followed by angles in degrees. The columns are spine pitch and yaw, hood pitch and roll, left shoulder pitch and roll, left elbow pitch and roll, then right shoulder and elbow pitch. The character’s left sleeve appears on the right of the screen.

```text
1    0   0    0   0    0    0    0   0    0    0
10   1   3  -10   4    0    0   -2   0   -2   -2
28  -2   5  -16   7   -6   -4  -14   2   -3   -6
38   4   2    8  -3  -14   -8  -38   4   -6  -12
46   9   9  -18  -2  -56  -28  -48  12  -12  -18
56   6   7  -24   0  -48  -24  -63  10  -10  -15
68   5   6  -27   3  -46  -23  -66   9   -9  -14
76   7  10  -20  -5  -52  -27  -50  12   -8  -12
82   4  12  -14  -8  -40  -20  -44   8   -6  -10
96   1   8    4  -4  -20  -10  -30   4   -4  -10
114 -1   3    7   2   -6   -3  -12   1   -2   -5
130  0   1    3   1   -2   -1   -4   0   -1   -2
144  0   0    0   0    0    0    0   0    0    0
```

**Acting idea:** The hood leads and the arm confesses. The child peeks and tilts (10–28), ducks and clutches the ticket to their chest (38), then over-commits past the pose (46) and settles into the offer (56). The hold breathes, sneaking a higher peek (68). When the paper leaves, the elbow opens after it (76), the hood tracks it away (82), then bows, satisfied (96–114).

**Adult:** Scale arm and spine values to about 60% and hood to 75%. Delete the frame 38 duck and the frame 46 overshoot. Delay the arm by 4 frames behind the hood, and hold 56–76 nearly still.

## Cross-review

Both artists received the same pair. A or 1 is the Fable chart, B or 2 is the first Neon excerpt.

**Pick: Take B's skeleton, Take A's timing.** (I'm judging B from an excerpt that cuts off at frame 63.)

**Best of A:** the sneaked higher peek at 68 during the hold. It is the only beat where the child thinks.

**Best of B:** the 38 turn toward the recorder to gather. It motivates the ticket, and the live `Root` grounds the pillar.

**Cut from A:** the 38 chest-clutch and the 96–114 satisfied bow, which are stock shy-kid. Keep the 46 overshoot, since the damped hem will sell it.

**Cut from B:** the 63 "weightless lift", because the wrist socket should release, not float. Also drop `Shoulder.R` counterweight past 3°.

**Clerk:** stay vertical and mostly still, receiving low and late, about 6 frames behind. Eyes go to the ticket, never the child. Don't mirror the tilt.
