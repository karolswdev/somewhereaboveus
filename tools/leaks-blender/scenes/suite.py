BUDGET=100000
MAXTEX=512
VIEW=(.22,.13,1)
def build(L):
    clock=L.model('wall_clock')
    L.fit(clock,.78,'x')
    a,b=L.bounds()
    clock.scale.y*=.109/(b.z-a.z)
    a,b=L.bounds()
    clock.location=L.v3(-(a.x+b.x)/2,-(a.y+b.y)/2,-a.z)
