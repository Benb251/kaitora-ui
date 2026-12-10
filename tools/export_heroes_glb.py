"""
Headless Blender 5.2 -> Real-Time WebGL GLB Hero Exporter for KAITORA
Cleans Rigify widgets/extras, rewires MYSTIC/STUDIO procedural chains directly into
glTF 2.0 compliant Principled BSDF (BaseColor + Roughness + Metallic + Normal),
normalizes scale & floor alignment (feet at Z=0 -> glTF Y=0, facing +Z), optimizes
textures to 1024px WebP, and exports clean lightweight .glb files for Three.js.
"""

import os
import sys
import bpy
from mathutils import Vector

OUT_DIR = r"D:\UI-Game\kaitora-ui-kit\assets\models"
os.makedirs(OUT_DIR, exist_ok=True)


def parse_args():
    argv = sys.argv
    if "--" in argv:
        args = argv[argv.index("--") + 1 :]
    else:
        args = []
    out_name = args[0] if len(args) > 0 else "hero.glb"
    target_h = float(args[1]) if len(args) > 1 else 2.1
    return out_name, target_h


def rewire_materials_for_gltf():
    """Bypass Blender-only Hue/Sat, Cavity Mix, and chained Bump nodes so glTF exports full Mystic PBR textures."""
    for mat in bpy.data.materials:
        if not mat.use_nodes or not mat.node_tree:
            continue
        nt = mat.node_tree
        nodes = nt.nodes
        links = nt.links

        bsdf = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
        out = next((n for n in nodes if n.type == "OUTPUT_MATERIAL"), None)
        if not bsdf or not out:
            continue

        if "Displacement" in out.inputs:
            for lk in list(out.inputs["Displacement"].links):
                links.remove(lk)

        tex_nodes = [n for n in nodes if n.type == "TEX_IMAGE" and n.image]
        base_tex = None
        rough_tex = None
        metal_tex = None
        normal_tex = None

        for n in tex_nodes:
            nm = (n.name + " " + n.image.name).lower()
            if "mystic_basecolor" in nm:
                base_tex = n
            elif base_tex is None and ("basecolor" in nm or "albedo" in nm or "diffuse" in nm):
                base_tex = n

            if "mystic_roughness" in nm:
                rough_tex = n
            elif rough_tex is None and "roughness" in nm:
                rough_tex = n

            if "metal" in nm:
                metal_tex = n
            if "normal" in nm:
                normal_tex = n

        if base_tex is not None:
            for lk in list(bsdf.inputs["Base Color"].links):
                links.remove(lk)
            try:
                base_tex.image.colorspace_settings.name = "sRGB"
            except Exception:
                pass
            links.new(base_tex.outputs["Color"], bsdf.inputs["Base Color"])

        if rough_tex is not None:
            for lk in list(bsdf.inputs["Roughness"].links):
                links.remove(lk)
            try:
                rough_tex.image.colorspace_settings.name = "Non-Color"
            except Exception:
                pass
            links.new(rough_tex.outputs["Color"], bsdf.inputs["Roughness"])

        if metal_tex is not None:
            for lk in list(bsdf.inputs["Metallic"].links):
                links.remove(lk)
            try:
                metal_tex.image.colorspace_settings.name = "Non-Color"
            except Exception:
                pass
            links.new(metal_tex.outputs["Color"], bsdf.inputs["Metallic"])

        norm_node = next((n for n in nodes if n.type == "NORMAL_MAP"), None)
        if normal_tex is not None:
            if norm_node is None:
                norm_node = nodes.new("ShaderNodeNormalMap")
            try:
                normal_tex.image.colorspace_settings.name = "Non-Color"
            except Exception:
                pass
            for lk in list(norm_node.inputs["Color"].links):
                links.remove(lk)
            links.new(normal_tex.outputs["Color"], norm_node.inputs["Color"])
            for lk in list(bsdf.inputs["Normal"].links):
                links.remove(lk)
            links.new(norm_node.outputs["Normal"], bsdf.inputs["Normal"])

    # Downscale packed 2K/4K images cleanly to 1024px max so WebGL GLBs load blazingly fast
    for img in bpy.data.images:
        if img.size[0] > 1024 or img.size[1] > 1024:
            try:
                scale = 1024.0 / max(img.size[0], img.size[1])
                nw = max(64, int(round(img.size[0] * scale)))
                nh = max(64, int(round(img.size[1] * scale)))
                img.scale(nw, nh)
                img.pack()
            except Exception as e:
                print(f"Warn resize {img.name}: {e}")


def collect_character_meshes():
    """Return all visible non-widget character meshes in the scene."""
    meshes = []
    for obj in list(bpy.data.objects):
        if obj.type != "MESH":
            continue
        nm = obj.name.upper()
        if (
            nm.startswith("WGT")
            or "WIDGET" in nm
            or "FLOOR" in nm
            or "PLANE" in nm
            or "BACKDROP" in nm
            or "STUDIO" in nm
        ):
            continue
        if obj.hide_render or not obj.visible_get():
            continue
        if len(obj.data.polygons) == 0:
            continue
        meshes.append(obj)
    return meshes


def prepare_and_export(out_name: str, target_h: float):
    rewire_materials_for_gltf()
    meshes = collect_character_meshes()
    print(f"[{out_name}] Visible character meshes: {len(meshes)}")

    if bpy.ops.object.mode_set.poll():
        bpy.ops.object.mode_set(mode="OBJECT")

    bpy.ops.object.select_all(action="DESELECT")
    export_objs = []
    depsgraph = bpy.context.evaluated_depsgraph_get()

    for obj in meshes:
        eval_obj = obj.evaluated_get(depsgraph)
        me = bpy.data.meshes.new_from_object(
            eval_obj, preserve_all_data_layers=True, depsgraph=depsgraph
        )
        new_obj = bpy.data.objects.new(obj.name + "_baked", me)
        new_obj.matrix_world = obj.matrix_world.copy()
        bpy.context.scene.collection.objects.link(new_obj)

        # Gently decimate ultra-heavy decorative rope (>25k polys) to keep WebGL silky 60fps
        if len(me.polygons) > 25000 and (
            "daythung" in obj.name.lower()
            or any(m and "daythung" in m.name.lower() for m in me.materials)
        ):
            mod = new_obj.modifiers.new("DecimateRope", "DECIMATE")
            mod.ratio = 0.28
            bpy.context.view_layer.objects.active = new_obj
            bpy.ops.object.modifier_apply(modifier=mod.name)

        export_objs.append(new_obj)

    min_co = Vector((1e9, 1e9, 1e9))
    max_co = Vector((-1e9, -1e9, -1e9))
    for obj in export_objs:
        mw = obj.matrix_world
        for v in obj.data.vertices:
            wc = mw @ v.co
            min_co.x = min(min_co.x, wc.x)
            min_co.y = min(min_co.y, wc.y)
            min_co.z = min(min_co.z, wc.z)
            max_co.x = max(max_co.x, wc.x)
            max_co.y = max(max_co.y, wc.y)
            max_co.z = max(max_co.z, wc.z)

    size = max_co - min_co
    height = max(0.001, size.z)
    scale_f = target_h / height
    center_x = (min_co.x + max_co.x) * 0.5
    center_y = (min_co.y + max_co.y) * 0.5
    floor_z = min_co.z

    root = bpy.data.objects.new("HeroRoot", None)
    bpy.context.scene.collection.objects.link(root)
    for obj in export_objs:
        obj.parent = root
        obj.matrix_parent_inverse = root.matrix_world.inverted()

    root.location = Vector((-center_x * scale_f, -center_y * scale_f, -floor_z * scale_f))
    root.scale = Vector((scale_f, scale_f, scale_f))

    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for obj in export_objs:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root

    out_path = os.path.join(OUT_DIR, out_name)
    total_polys = sum(len(o.data.polygons) for o in export_objs)
    print(f"[{out_name}] Exporting {len(export_objs)} meshes, {total_polys:,} polys -> {out_path}")

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=84,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )
    sz_mb = os.path.getsize(out_path) / (1024 * 1024)
    print(f"[{out_name}] DONE! Size: {sz_mb:.2f} MB")


if __name__ == "__main__":
    name, th = parse_args()
    prepare_and_export(name, th)
