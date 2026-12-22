# python3 textures_get.py walnut_veneer teak_veneer oak_veneer_01 wood_table_worn rough_linen brown_leather   (run in tex/; Poly Haven, CC0). gauge_c, gauge2_c, glass_c and glass_n come from the car: O/blender/textures.py.
import json,sys,urllib.request as u,os
for t in sys.argv[1:]:
    j=json.load(u.urlopen(u.Request("https://api.polyhaven.com/files/"+t,headers={"User-Agent":"asset-fetch"})))
    for k,s in (("Diffuse","diff"),("Color","diff"),("albedo","diff"),("col_01","diff"),("nor_gl","nor"),("arm","arm"),("Rough","rough")):
        if k in j and not (k=="Rough" and "arm" in j):
            f=f"{t}_{s}.jpg"
            if not os.path.exists(f):open(f,"wb").write(u.urlopen(u.Request(j[k]["2k"]["jpg"]["url"],headers={"User-Agent":"asset-fetch"})).read())
    print(t,[k for k in j],[f for f in os.listdir(".") if f.startswith(t+"_")])
