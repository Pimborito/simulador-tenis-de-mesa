"""Crea el jugador con MakeHuman/MPFB: cuerpo, ropa, pelo, zapatillas y esqueleto de juego."""

import bpy, importlib
from rutas import TRABAJO

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module="bl_ext.user_default.mpfb")
S = "bl_ext.user_default.mpfb.services."
H = importlib.import_module(S + "humanservice").HumanService
T = importlib.import_module(S + "targetservice").TargetService
m = T.get_default_macro_info_dict()
m.update(gender=1.0, age=0.5, muscle=0.72, weight=0.46, height=0.56, proportions=0.85)
m["race"].update(asian=0.15, caucasian=0.75, african=0.10)
b = H.create_human(macro_detail_dict=m)
b.name = "Cuerpo"
rig = H.add_builtin_rig(b, "game_engine")
E = str(TRABAJO / "recursos") + "/"
P = E + "packs/"


def add(f, t, s=1):
    o = H.add_mhclo_asset(f, b, asset_type=t, subdiv_levels=s, material_type="MAKESKIN")
    print("+", o.name, len(o.data.vertices))
    return o


add(P + "shirts01_cc0/clothes/namuhekam_male_polo_shirt/namuhekam_male_polo_shirt.mhclo", "Clothes")
add(P + "pants03_ccby/clothes/mindfront_male_swimming_trunks_01/mindfront_male_swimming_trunks_01.mhclo", "Clothes")
add(E + "as/clothes/shoes06/shoes06.mhclo", "Clothes")
add(E + "as/hair/short04/short04.mhclo", "Hair")
add(E + "as/eyebrows/eyebrow001/eyebrow001.mhclo", "Eyebrows")
add(E + "as/eyelashes/eyelashes01/eyelashes01.mhclo", "Eyelashes")
add(E + "as/eyes/high-poly/high-poly.mhclo", "Eyes")
H.set_character_skin(E + "as/skins/young_caucasian_male2/young_caucasian_male2.mhmat", b, skin_type="MAKESKIN")
for o in bpy.data.objects:
    print(
        o.name,
        o.type,
        [(x.name, x.type) for x in o.modifiers],
        round(o.dimensions.z, 3),
        (
            [
                i.image.name
                for s in o.material_slots
                if s.material
                for i in s.material.node_tree.nodes
                if i.type == "TEX_IMAGE" and i.image
            ]
            if o.type == "MESH"
            else ""
        ),
    )
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(TRABAJO / "jugador.blend"))
