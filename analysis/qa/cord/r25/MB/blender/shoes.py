# The pair under the bare hanger: about the point between them, toes to +x, each a little out of true (src/cord/rail.ts).
import shoe
from kit import *
SIZE={0:2048};EDGE=.0025;QUALITY=88;REACH=.12;PAINT=shoe.PAINT
L=shoe.shoe(1,1).rot('z',.09).move(0,.066,0);R=shoe.shoe(-1,2).rot('z',-.09).move(-.012,-.066,0);parts=Set(L+R)
