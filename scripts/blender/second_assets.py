"""Blender -b --factory-startup --python scripts/blender/second_assets.py

The second movement. All dimensions in metres. The guide pivots at the star's
heart, the sage at the nape of his neck. Frontal axis +Z in the exported GLB.
"""
from pathlib import Path
from math import *
from random import Random
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
rnd=Random(1003)
scene=bpy.context.scene

def color(h):
    return Vector(tuple((x/255)**2.2 for x in bytes.fromhex(h)))
def ease(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)
def bell(x):
    return exp(-x*x)
def lerp(rows,y):
    i=1
    while i<len(rows)-1 and y>rows[i][0]: i+=1
    a,b=rows[i-1:i+1]
    f=(y-a[0])/(b[0]-a[0])
    return tuple(x+(z-x)*f for x,z in zip(a[1:],b[1:]))

class Sculpt:
    def __init__(self):
        self.vertices=[]
        self.colors=[]
        self.faces=[]
    def spin(self,rows,n,fn,sealed=False,reverse=False):
        first=len(self.vertices)
        for i,v in enumerate(rows):
            k=len(self.vertices)
            for j in range(n):
                x,y,z,c=fn(v,tau*j/n)
                self.vertices.append((x,-z,y))
                self.colors.append(c)
                if i:
                    a,b=k+j,k+(j+1)%n
                    q=(a-n,b-n,b,a)
                    self.faces.append(q[::-1] if reverse else q)
        if sealed:
            self.faces.extend([tuple(range(first,first+n))[::-1],tuple(range(k,k+n))])
    def oval(self,p,r,c,m=10,n=16,slant=0):
        def fn(u,a):
            x,y,z=r[0]*sin(a)*cos(u),r[1]*sin(u),r[2]*cos(a)*cos(u)
            return p[0]+x*cos(slant)-y*sin(slant),p[1]+y*cos(slant)+x*sin(slant),p[2]+z,c
        self.spin([(i/m-.5)*3.135 for i in range(m+1)],n,fn)
    def finish(self,name):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices,[],self.faces)
        mesh.update()
        for p in mesh.polygons:p.use_smooth=True
        col=mesh.color_attributes.new(name="Pigment",type="BYTE_COLOR",domain="POINT")
        for i,c in enumerate(self.colors):
            col.data[i].color=(*c,1)
        ob=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(ob)
        return ob

milk=color('fff4e9')
blue=color('c3bfde')
pearl=color('fff7fb')

def mantle():
    # Five recurved cusps, swelled around a central ridge, pinched into
    # a thin membrane where two oval fenestrations pierce the lobes.
    star=Sculpt()
    arcs=[((0,.761),(.044,.358),(.376,.105),(.728,.071)),
          ((.728,.071),(.344,.03),(.261,-.153),(.45,-.433)),
          ((.45,-.433),(.18,-.226),(-.18,-.226),(-.45,-.433))]
    arcs+= [tuple((-x,y) for x,y in a[::-1]) for a in arcs[1::-1]]
    def outline(t):
        curve=arcs[int(t)%5]
        f=t%1
        return sum((c*Vector(v) for c,v in zip(((1-f)**3,3*f*(1-f)**2,3*f*f*(1-f),f**3),curve)),Vector((0,0)))
    def panel(u,a):
        x,y=outline(a*5/tau+1.e-7)*cos(u)
        depth=sin(u)*(.049+.144*bell(x/.216)*bell(y/.394))
        return x,y,depth-.072*y+.024*sin(y*5)*x*x,pearl
    star.spin([(i/40-.5)*3.137 for i in range(41)],100,panel,True)
    # Build matching oval loops for the front and back edges of both
    # windows. They stay continuous and turn inward across the whole depth.
    for side in (-1,1):
        l,r=(5,15) if side==1 else (85,95)
        b,t=22,35
        star.faces=[q for q in star.faces if len(q)!=4 or not (
            l<=q[0]%100<r and (b<=q[0]//100<t or 40-t<=q[0]//100<40-b))]
        edge=([(b,j) for j in range(l,r)]+[(k,r) for k in range(b,t)]+
              [(t,j) for j in range(r,l,-1)]+[(k,l) for k in range(t,b,-1)])
        A=.37*side
        cx,cy=.143*side,.226
        angles=[]
        for i,j in edge:
            x,nz,y=star.vertices[i*100+j]
            dx=x-cx
            dy=y-cy
            angles.append(atan2((dx*cos(A)+dy*sin(A))/.047,(dy*cos(A)-dx*sin(A))/.083))
        for _ in range(9):
            angles=[a+(.25*sin(angles[i-1]-a)+.25*sin(angles[(i+1)%len(edge)]-a)) for i,a in enumerate(angles)]
        inside=[]
        for front in (True,False):
            last=[(i if front else 40-i)*100+j for i,j in edge]
            for bump,scale in [(.016,1.),(.008,1.),(.004,.966),(.001,.88),(0,.705),(0,.32)]:
                ring=[]
                for a in angles:
                    u,v=(.047+bump)*sin(a),(.081+bump)*cos(a)
                    x=cx+u*cos(A)-v*sin(A)
                    y=cy+u*sin(A)+v*cos(A)
                    lo,hi=0,1
                    for _ in range(15):
                        X,Y=outline((lo+hi)*.5)
                        if X*y<Y*abs(x):lo=(lo+hi)*.5
                        else:hi=(lo+hi)*.5
                    f=hypot(x,y)/hypot(X,Y)
                    d=scale*sqrt(max(.006,1-f*f))*(.049+.144*bell(x/.216)*bell(y/.394))
                    z=(d if front else -d)-.072*y+.024*sin(y*5)*x*x
                    ring.append(len(star.vertices))
                    star.vertices.append((x,-z,y))
                    star.colors.append(pearl*(.62+.38*scale))
                for j in range(len(ring)):
                    q=(last[j-1],last[j],ring[j],ring[j-1])
                    star.faces.append(q if front else q[::-1])
                last=ring
            inside.append(last)
        a,b=inside
        for j in range(len(a)):star.faces.append((a[j-1],a[j],b[j],b[j-1]))
    star.finish('Mantle').data.flip_normals()

def silk():
    cloth=Sculpt()
    def folds(f,a):
        bias=.036*sin(2*a+f*.8)+.072*sin(3*a+1+f)+.078*f
        u=a+bias
        pleat=(.5+.5*cos(u*13+1.25*sin(3*u+f)))**2
        flare=1-f
        bunch=ease((1.02-f)/.092)
        wide=.177+.146*flare
        radius=wide*(1-.65*(1-bunch))
        groove=(-.064*pleat+.037*sin(5*u+.07)+.013*sin(9*u+f*2)+.018*sin(19*u+2*f))*(.48+.52*flare)
        x=sin(a)*(radius+groove*bunch)
        z=cos(a)*(.65*radius+.029+.9*groove*bunch)
        hem=-1.87+.066*sin(3*u)+.066*cos(5*u)-.132*cos(u)
        y=hem+(-.112-hem)*f
        z-=.44*flare**2
        tint=milk.lerp(blue,flare*.66)
        return x,y,z,tint*(.98-.43*pleat-.088*flare)
    cloth.spin([i/27 for i in range(28)],112,folds)
    # Pendent sleeves: a long bias cut on the far side of the cuff catches
    # the current while the runner over the hand is short and gathered.
    for sign in (-1,1):
        def sleeve(f,a):
            u=a+.064*sin(2*a+f)
            flute=(.5+.5*cos(7*u+f))**2
            gather=ease((1-f)*10)
            r=(.13+.073*(1-f)-.039*flute+.014*cos(3*u))*gather
            hem=-.71-.75*(.5-.5*cos(a))-.047*cos(a*3+1)
            y=hem+(-.18-hem)*f
            x=sign*(.155+.52*(1-f)+.046*sin(f*pi))+.72*r*sin(a)
            z=.03-.19*(1-f)**2+.81*r*cos(a)
            shade=milk
            return x,y,z,shade*(1.-.35*flute)
        cloth.spin([i/20 for i in range(21)],48,sleeve)
        def forearm(t,a):
            r=.039+.013*t+.017*bell((t-.58)*3.7)
            return sign*(.883-.69*t)+r*sin(a),-.76+.525*t+r*cos(a)*.5,.20-.124*t+r*cos(a),milk
        cloth.spin([i/16 for i in range(17)],20,forearm)
        cloth.oval((sign*.899,-.76,.203),(.083,.032,.049),milk,10,16,-.28*sign)
        for j in range(5):
            cloth.oval((sign*(.963-.045*(j==0)),-.788-.005*j,.160+.019*j),
                       (.065-.008*abs(j-2),.011,.011),milk,6,9,sign*(-.41+.042*j))
    cloth.finish('Wake')

def vestments():
    cloth=Sculpt()
    edge=Sculpt()
    trim=color('c0a279')
    cord=color('927359')
    # A raised collar, sloped shoulder seam and a slight inward sweep at the ribs.
    sections=[(0,.485,.32),(.12,.47,.304),(.46,.395,.262),(.68,.341,.23),
              (.97,.305,.202),(1.2,.292,.191),(1.35,.307,.183),
              (1.404,.311,.176),(1.445,.282,.168),(1.47,.226,.148),
              (1.489,.154,.118),(1.515,.108,.103),(1.564,.105,.106)]
    def cut(y,a):
        w,d=lerp(sections,y)
        f=y/1.564
        u=a+.027*sin(a*3+f*6)+.047*cos(a*5-.34*f)+.046*f
        shoulder=ease((y-1.22)/.3)
        flute=.019*sin(11*u+1.24*sin(4*u))+.008*cos(23*u)+.003*cos(33*u+f)
        sag=(1-.84*shoulder)*max(0,cos(a))**4
        tuck=.0033*sin(47*y+12*a*a)*sag
        r=(flute*(1-.66*shoulder)+tuck)*(1-.91*ease((y-1.445)/.08))
        x=(w+r)*sin(a)
        z=(d+r)*cos(a)-.079*(1-f)**3
        level=y+(.019+.014*cos(9*u)+.012*sin(6*u))*(1-f)**5
        stain=1-.54*ease((y-1.33)/.22)-.18*(1-f)
        c=color('c198d7')*stain*(.81+7*r+.075*sin(22*u))
        return x,level,z,c
    cloth.spin(sorted(set([i/39*1.564 for i in range(40)]+[p[0] for p in sections])),108,cut)
    for s in (-1,1):
        def sleeve(f,a):
            u=a+.08*sin(2*a+f)-.054*s*f
            flute=(.5+.5*cos(u*9+1.36*sin(3*u)+2*f))**1.7
            r=(.158+.066*(1-f)-.037*flute+.017*cos(3*u))*sqrt(ease((1-f)*7.4))
            hem=.345+.098*cos(a)-.111*sin(a)*s+.018*cos(7*a)
            y=hem+(1.45-hem)*f
            x=s*(.218+.145*(1-f)+.027*sin(pi*f))+.68*r*sin(a)
            z=-.008+.86*r*cos(a)+.045*(1-f)
            return x,y,z,color('a583c1')*(.85-.37*flute+.079*sin(5*a))
        cloth.spin([i/26 for i in range(27)],54,sleeve)
        # Velvet orphreys follow the same folds as their silk ground.
        def strip(u,f):
            a=s*(.117+.206*u+.022*f**7+.05*(1-f))
            x,y,z,c=cut(.05+1.13*f,a)
            gold=bell((u-.048)/.019)+bell((u-.946)/.019)
            braid=bell((u-.84)/.035)+bell((u-.15)/.035)
            c=color('5b446f')*(.79+.21*sin(u*53)) if not .038<u<.963 else color('856598')
            return x,y,z+.008+.002*sin(pi*u),c.lerp(cord,.55*braid).lerp(trim,gold)
        panel(cloth,18,56,strip,s<0)
        # A scalloped shoulder cape in two layers with a narrow metallic edge.
        for k in range(2):
            def cape(u,v):
                a=u*2.71+.078
                start=1.204+.091*sin(a)**2+.049*k+.022*cos(4*a)
                y=start+(1.478-start)*v
                x,q,z,c=cut(y,a)
                flare=(.021+.012*k+.005*cos(18*a))*(1-v)+.011
                x+=flare*sin(a)
                z+=flare*cos(a)+.008*(1-v)
                c=color('b28cc6' if k else '896fa3')*(.83+.14*cos(16*a+v)-.32*v**3)
                c=c.lerp(trim,.72*bell((v-.057)/.023))
                return s*x,q,z,c
            panel(cloth,66,18,cape,s<0)
    # Eight-point star setting, seed pearls and a faceted amethyst.
    def compass(pt,a):
        r,d=pt
        q=.69+.31*abs(cos(4*a))**7+.24*abs(cos(a))**11
        return r*q*sin(a),1.322+r*q*cos(a),.237+d,trim
    edge.spin([(.062,0),(.059,.004),(.048,.008),(.026,.01),(.021,.016)],96,compass,reverse=True)
    edge.oval((0,1.322,.251),(.016,.022,.009),color('62357d'),8,10)
    for j in range(8):
        a=j*pi/4
        edge.oval((.031*sin(a),1.322+.034*cos(a),.248),(.0032,.0032,.003),milk,6,8)
    cloth.finish('Vestments')
    edge.finish('Clasp')

def crown():
    coif=Sculpt()
    # Both sides close at the same vertex above the arch of the brow.
    # The front edge sweeps out over the sides of the shoulder cape.
    def sheet(u,v):
        y=-.131+v*.63
        t=ease((y-.174)/.325)
        spread=ease((.135-y)/.266)
        w=(.125+.093*spread)*(1-t**.78)
        d=(.142+.023*spread)*(1-t**.76)
        openangle=(.756+.25*spread)*sqrt(1-ease((y-.19)/.064))
        a=openangle+(tau-2*openangle)*u
        lateral=abs(sin(a))
        front=max(0,cos(a))
        peak=bell((y-.251)/.046)
        hem=bell((y+.131)/.109)
        z=d*cos(a)+.059*(1-t)+.038*front**3*peak+.024*spread
        z+=.107*hem*front+.013*sin(2*a)**2*(1-t)
        bend=peak*(.012*bell((lateral-.32)/.26)-.014*bell(lateral/.17))
        y+=bend*front+.132*hem*(1-front)**.73
        x=w*sin(a)
        y-=.061*hem*max(0,front-.32)
        band=min(u,1-u)*110
        ox=ease((.26-y)/.013)
        z+=ox*.0027*bell((band-.4)/.36)
        c=color('aca7ce').lerp(color('f4edff'),.52*front+.28*peak)
        c=c.lerp(color('685770'),ox*.63*bell(band/.19))
        return x,y,z,c*(.66+.25*t+.15*front)
    panel(coif,82,60,sheet)
    # Weld the crown above the opening before adding the satin lining.
    obj=coif.finish('Cowl')
    import bmesh
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00006)
    bm.to_mesh(obj.data)
    bm.free()
    bpy.context.view_layer.objects.active=obj
    mod=obj.modifiers.new('Bound in satin','SOLIDIFY')
    mod.thickness=.004
    bpy.ops.object.modifier_apply(modifier=mod.name)
    lining=Sculpt()
    lining.oval((0,.128,.057),(.105,.157,.111),color('423448'),24,38)
    lining.oval((0,.052,.037),(.113,.125,.116),color('43314d'),18,34)
    lining.finish('Lining')
    rim=Sculpt()
    # Spoon-shaped silver back shell carries the midnight iris.
    def bowl(row,a):
        r,z=row
        return r*sin(a),.426+r*cos(a),z,blue
    rim.spin([(.001,-.335),(.14,-.324),(.28,-.291),(.4,-.221),(.477,-.122),
              (.496,-.054),(.495,-.04),(.492,-.036),(.488,-.041),(.486,-.054)],128,bowl,reverse=True)
    for s in (-1,1):
        def wing(t,a):
            r=.012+.084*(1-t)**1.61
            h=.24+1.24*t
            x=s*(.494*sin(h)+r*cos(h)*sin(a))
            return x,.426-.494*cos(h)+r*sin(a)*sin(h),-.077+.014*(1-t)+r*cos(a)*1.61,blue
        rim.spin([i/23 for i in range(24)],36,wing)
    rim.finish('Silver')
    void=Sculpt()
    void.spin([(.49,-.053),(.45,-.062),(.36,-.103),(.22,-.164),(.001,-.2)],128,bowl,reverse=True)
    void.finish('Midnight')

def mask():
    # Sections through the chin, philtrum, cheekbones, orbits and temples.
    head=Sculpt()
    profile=[(-.128,.01,.024),(-.119,.043,.073),(-.108,.059,.095),(-.087,.072,.097),
        (-.052,.083,.101),(-.017,.09,.102),(.009,.094,.1),(.029,.092,.102),
        (.067,.092,.109),(.103,.082,.101),(.124,.065,.085),(.142,.044,.058),(.155,.002,.006)]
    skin=milk
    shadow=color('d5a5a7')
    def coords(x,y,z):
        return .83*x,.89*y-.031,z*.66+.185
    def face(y,a):
        rx,rz=lerp(profile,y)
        x=rx*sin(a)
        u=abs(x)
        z=rz*cos(a)
        c=skin
        if cos(a)>0:
            eye=bell((u-.036)/.023)*bell((y-.027)/.016)
            brow=bell((u-.039)/.023)*bell((y-.048)/.012)
            cheek=bell((u-.05)/.024)*bell(y/.023)
            bridge=bell(x/.0125)*bell((y-.008)/.045)
            nose=bell(x/.015)*bell((y+.015)/.014)
            lip=bell(x/.026)*bell((y+.054)/.009)
            z+=-.013*eye+.008*brow+.008*cheek+.025*bridge+.024*nose+.007*lip
            z+=.01*bell((u-.012)/.007)*bell((y+.02)/.007)+.013*bell(x/.031)*bell((y+.098)/.022)
            c=c.lerp(shadow,min(.94,(eye+brow)*.77))
            c=c.lerp(color('984344'),lip*.81)
        return *coords(x,y,z),c
    head.spin([-.128+.283*i/50 for i in range(51)],62,face)
    for sign in (-1,1):
        def detail(x,y,z,rx,ry,rz,tint,angle=0):
            head.oval(coords(x*sign,y,z),(rx*(.86),ry,rz),color(tint),7,14,angle*sign)
        detail(.035,.025,.089,.019,.0058,.007,'652930',.13)
        detail(.034,.026,.0951,.0065,.0058,.0019,'47303b')
        detail(.034,.026,.0967,.003,.004,.001,'160f1c')
        detail(.032,.028,.0972,.0014,.0014,.0008,'fff7d9')
        detail(.011,-.023,.119,.0045,.0029,.003,'52262a',.18)
    for row,tone in enumerate(('bc625d','481e26','d07e78')):
        def mouth(u,a):
            x=.024*sin(u)
            r=cos(u)*(.0038 if row!=1 else .002)
            y=-.055+.0044*(1-row)+.003*abs(sin(u))**2
            if row==0:y+=.0015*bell((abs(x)-.006)/.004)
            z=.098+.011*cos(u)
            return *coords(x,y+r*cos(a),z+r*sin(a)),color(tone)
        head.spin([i*pi/24-pi*.5 for i in range(25)],10,mouth)
    head.finish('Mask')

def panel(mesh,nu,nv,fn,reverse=False):
    """Sample an open patch. Keep the edges available for cuffs and lids."""
    for i in range(nv+1):
        for j in range(nu+1):
            x,y,z,c=fn(j/nu,i/nv)
            k=len(mesh.vertices)
            mesh.vertices.append((x,-z,y))
            mesh.colors.append(c)
            if i and j:
                q=(k-nu-2,k-nu-1,k,k-1)
                mesh.faces.append(q[::-1] if reverse else q)

def lock(mesh,path,n=15,sides=6):
    """Sweep a tapering, elliptical lock perpendicular to its centre line."""
    def sample(t,a):
        x,y,z,r,c=path(t)
        x1,y1,*_=path(min(1,t+.002) if t<.998 else t-.002)
        alpha=atan2(y1-y,x1-x)+(pi if t>=.998 else 0)
        return x-r*sin(alpha)*sin(a),y+r*cos(alpha)*sin(a),z+r*.64*cos(a),c*(.87+.13*cos(a))
    mesh.spin([i/n for i in range(n+1)],sides,sample)

def elder():
    # Coordinates are relative to the pivot at the nape. Flatten the plane
    # across the brow, then break it into the temples and high cheekbones.
    flesh=color('c98772')
    warm=color('ad5d4c')
    umber=color('4b252a')
    dusk=color('543747')
    hair=color('4b4143')
    profile=[(.045,.037,.17),(.069,.063,.193),(.108,.076,.19),
             (.15,.086,.188),(.169,.087,.19),(.188,.085,.189),
             (.205,.086,.193),(.229,.087,.19),(.253,.081,.179),(.28,.067,.145)]
    face=Sculpt()
    def relief(x,y):
        u=abs(x)
        rx,front=lerp(profile,y)
        z=.084+(front-.084)*max(0,1-(u/rx)**2)**.36
        bone=bell((u-.048)/.023)*bell((y-.163)/.013)
        cheek=bell((u-.048)/.015)*bell((y-.13)/.02)
        orbit=bell((u-.034)/.023)*bell((y-.179)/.012)
        brow=bell((u-.031)/.031)*bell((y-.198-.004*sin(u*61-1.25))/.0095)
        z+=.009*bone-.007*cheek-.014*orbit+.011*brow
        # The glabella, nasal root, convex dorsum, tip, alae and columella.
        bridge=bell(x/(.0128+.004*ease((y-.164)/.039)))
        z+=bridge*(.032*bell((y-.164)/.039)+.003*bell((y-.199)/.014))
        z+=.018*bell(x/.013)*bell((y-.146)/.011)
        wing=bell((u-.014)/.006)*bell((y-.14)/.006)
        nares=bell((u-.009)/.0048)*bell((y-.138-.18*u)/.0027)
        z+=.014*wing-.004*nares+.005*bell(x/.004)*bell((y-.136)/.006)
        z+=.011*bell(x/.03)*bell((y-.117)/.015)
        # Lower eyelid, tear trough and the descending nasolabial fold.
        bag=bell((u-.035)/.021)
        under=.162+.007*((u-.038)/.024)**2
        trough=bag*bell((y-under)/.0019)
        z+=bag*.004*bell((y-under-.004)/.005)-.0018*trough
        fold=bell((u-.022+.58*(y-.138))/.0022)*bell((y-.127)/.018)
        z-=.0023*fold
        # Two short frown lines and fine crow's feet in the temples.
        crease=bell((u-.004-.16*(y-.197)-.0006*sin(y*370))/.00155)*bell((y-.207)/.012)
        for i in range(3):
            yp=.216+.007*i-.0037*(u/.05)**2+.0008*sin(x*146+i*.73)+.00035*sin(x*376)
            crease+=.58*bell((y-yp)/.0013)*bell(x/.044)
            crease+=.36*bell((y-.178+(u-.051)*(.39-.26*i))/.001)*bell((u-.061)/.01)
        z-=.00165*crease
        z+=.001*bell((u-.036)/.023)*bell((y-.154)/.002)
        tint=flesh.lerp(warm,min(1,.46*bone+.46*wing+.3*bridge))
        tint=tint.lerp(dusk,min(.96,.75*orbit+.16*bag*bell((y-.166)/.014)))
        shade=.48*crease+.34*fold+.36*trough+.92*nares+.31*bell(x/.015)*bell((y-.135)/.003)
        shade+=.65*ease((u-.055)/.033)+.53*ease((y-.213)/.038)
        shade+=.29*bell((y-.19)/.005)*bag+.34*ease((.14-y)/.019)
        # Embed the brow and sideburn shadow in the flesh before growing hair.
        b=(u-.008)/.056
        ridge=.188+.008*sin(b*2.7)-.005*b**3
        if 0<b<1:
            density=bell((y-ridge)/(.0054*sin(pi*b**.703)**.62))
            tint=tint.lerp(hair*.37,min(.99,1.34*density))
        shade+=.24*bell((y-.184)/.008)*bag
        beardline=.105+.038*ease((u-.013)/.03)+.034*ease((u-.044)/.043)
        mottled=.001*(sin(x*3460+y*251)+sin(x*795-y*530))
        stubble=ease((beardline-y+.009+mottled)/.018)
        tint=tint.lerp(color('473b40'),stubble)
        return z,tint*max(.07,1-shade)
    def skull(u,v):
        y=.045+.235*v
        x=lerp(profile,y)[0]*sin((u-.5)*pi)
        z,c=relief(x,y)
        return x,y,z,c
    panel(face,106,119,skull)
    eyes=Sculpt()
    brows=Sculpt()
    for s in (-1,1):
        # The lid margins, whites and irises share the same curved cornea.
        # This makes the narrowed eye continuous through a three-quarter view.
        def eye(t):
            x=.016+.034*t
            h=sin(pi*t)**.76
            line=.1779+.0002*t+.00038*s
            up=line+.004*h*(1.11-.27*t)
            low=line-.00285*h
            z=.1792-.0084*t+.009*h
            return x,h,up,low,z
        def cornea(t,f):
            x,h,up,low,z=eye(t)
            y=low+(up-low)*f
            depth=z+.0011*sin(pi*f)*h
            clr=color('ac9084')*(.25+.54*h)*(.35+.65*bell((f-.37)/.4))
            return s*x,y,depth,clr
        panel(eyes,38,10,cornea,s==-1)
        for top in (True,False):
            def lid(t,f):
                x,h,up,low,z=eye(t)
                edge=up if top else low
                y=edge+(1 if top else -1)*f*(.003+.007*h)
                base,tint=relief(s*x,y)
                d=z+.0008+(.0023 if top else .0016)*sin(pi*f*1.65)*h
                shade=(.53*bell(f/.115)+.32*bell((f-.54)/.106)) if top else .21*bell((f-.54)/.1)
                c=flesh.lerp(umber,.58 if top else .31)*(1-shade)
                k=ease((f-.09)/.85)
                return s*x,y,d*(1-k)+(base-.001)*k,c.lerp(tint,k)
            panel(face,32,12,lid,(s<0)==top)
        # Taper the ends into the eye corners and lay real hairs over the brow.
        def lash(t):
            x,h,up,low,z=eye(t)
            return s*x,up-.0001,z+.0011,.00052*h,hair*.36
        lock(brows,lash,23)
        for j in range(68):
            a=.85*rnd.random()
            off=rnd.uniform(-.0043,.0043)
            span=min(1-a,rnd.uniform(.09,.26))
            tint=color(rnd.choice(['503e3a','392c2b','766360','978581','4f4040']))
            def strand(t):
                b=a+t*span
                u=.008+.056*b
                f=sin(pi*b**.703)**.62
                y=.188+.008*sin(b*2.7)-.005*b**3+f*(off+.0029*sin(t*2.8-1.2))
                return s*u,y,relief(u,y)[0]+.0007,.00046*(1-t**2),tint
            lock(brows,strand,4,3)
        # Shadow under the wings of the nose.
        face.oval((s*.0105,.1396,.2125),(.004,.00162,.0028),umber*.24,7,13,s*.31)
    # A quiet, slightly downturned mouth set back under the moustache.
    def lips(t,v):
        x=.026*(t*2-1)
        k=1-(2*t-1)**2
        mid=.1125-.0029*(x/.026)**2
        y=mid+k*(v-.5)*.011
        z=.194+.012*k+.0032*sin(v*pi*2)**2*k
        c=color('8d514a')*(.78+.22*v)
        c=c.lerp(color('281320'),bell((v-.52)/.13))
        return x,y,z,c
    panel(face,32,12,lips)
    face.finish('Visage')
    eyes.finish('Eyes')
    brows.finish('Brows')
    mane(relief)

def mane(relief):
    beard=Sculpt()
    steel=color('817e84')
    ash=color('b9b1ac')
    def flow(a,t):
        side=abs(sin(a))
        x=.086*sin(a)
        u=abs(x)
        top=.104+.039*ease((u-.013)/.029)+.034*ease((u-.046)/.04)
        top+=.0015*sin(a*22)+.0014*sin(a*43)
        bottom=-.045+.074*side**2.5+.009*sin(a*7)**2+.004*sin(a*14.5)
        y=top*(1-t)+bottom*t
        crest=.0036*sin(a*21+2.7*t+1.23*sin(a*5+10*t))+.0021*cos(a*41-4*t+.66*cos(a*7-10*t))
        x=x*(1+.09*sin(t*4.3)-.09*t)+t*.004*sin(12*t+6*a)+crest*.42*ease(t/.18)
        d=relief(.084*sin(a),top)[0]
        thick=.105+(.118+.009*sin(pi*t)+crest)*max(0,cos(a))**.81-.024*t**3
        z=d-.0004+(thick-d+.0004)*ease(t/.36)
        c=steel.lerp(ash,.16+.55*t+.15*sin(a*7))
        c*=.81+crest*46+.09*sin(a*78+7*t)-.44*ease((.23-t)/.23)-.22*side
        return x,y,z,c
    panel(beard,108,31,lambda u,t:flow((u-.5)*pi,t),True)
    for i in range(182):
        a=rnd.uniform(-1.5,1.5)
        height=rnd.uniform(.003,.041)
        span=rnd.uniform(.08,.27)
        tint=steel*rnd.uniform(.39,1)
        def roots(t):
            f=-height+t*(height+span)
            x,y,z,c=flow(a+.043*t*sin(a*56),f)
            if f<0:z=relief(x,y)[0]
            return x,y,z+.0008,.00087*sin(pi*t)**.68,tint
        lock(beard,roots,5,3)
    # Silver curls break up the jaw and taper into a fork at the chin.
    for j in range(125):
        a=(j/125-.5)*3.065
        start=rnd.uniform(.07,.59)
        end=rnd.uniform(.82,1.078)
        phase=rnd.random()*tau
        width=rnd.uniform(.001,.0035)
        tint=rnd.uniform(.64,1.32)
        def curl(t):
            f=start+t*(end-start)
            x,y,z,c=flow(a+.026*sin(9*f+phase),f)
            r=width*sin(t*pi)**.65
            return x,y,z+.0017*sin(phase+12*f)+.001,r,c*tint
        lock(beard,curl,10,4)
    for s in (-1,1):
        for j in range(62):
            v=rnd.random()
            trunc=rnd.uniform(.69,1.11)
            phase=rnd.random()*tau
            tint=steel.lerp(ash,rnd.random()*.6)*rnd.uniform(.55,1.16)
            def whisker(t):
                f=t*trunc
                x=-.0013+(.041+.019*v)*f**.86
                y=.114+.017*v-(.035+.016*v)*f**1.72+.0014*sin(6*t+phase)
                z=.209+.011*sin(pi*f)-.019*f**2+.003*sin(pi*v)+.002*sin(8*t+phase)+.001*ease((.16-f)/.16)
                return s*x,y,z,.0019*(1-t**2),tint
            lock(beard,whisker,10,4)
    beard.finish('Beard')

mantle()
silk()
mask()
vestments()
elder()
crown()
for ob in scene.objects:
    print(ob.name,len(ob.data.loop_triangles))
out = Path(__file__).resolve().parents[2]/'public/models/second.glb'
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_materials='NONE',
    export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,export_animations=False)
# Byte normals and pigment, triangle strips: the same packing as the Crown kits.
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import pack
pack(out)
