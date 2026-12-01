# Blender per Python automatisieren

Ausführen (Blender muss installiert sein):

```bash
blender --background --python szene.py            # ohne Oberfläche
blender --background datei.blend --python render.py
```

Alternativ in Blender: Workspace **Scripting** → Skript einfügen → ▶ (Run Script).

> Die Skripte unten sind Ausgangsvorlagen. API-Details können zwischen
> Blender-Versionen abweichen – bei Fehlern die Blender-Python-API-Doku der
> installierten Version prüfen (docs.blender.org/api/current).

## Vorlage: Produkt-Szene + GLB-Export + Turntable-Render

```python
import bpy, math

# --- Szene leeren ---
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()

# --- Objekt: einfache Flasche aus Zylinder ---
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.035, depth=0.20, location=(0, 0, 0.10))
flasche = bpy.context.active_object
flasche.name = "Flasche"
bpy.ops.object.shade_smooth()

# --- PBR-Material ---
mat = bpy.data.materials.new("Flasche_Material")
mat.use_nodes = True
bsdf = mat.node_tree.nodes["Principled BSDF"]
bsdf.inputs["Base Color"].default_value = (0.05, 0.25, 0.20, 1)
bsdf.inputs["Roughness"].default_value = 0.25
flasche.data.materials.append(mat)

# --- Boden ---
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 0))
bpy.context.active_object.name = "Boden"

# --- Licht & Kamera ---
bpy.ops.object.light_add(type="AREA", location=(0.4, -0.4, 0.6))
licht = bpy.context.active_object
licht.data.energy = 60
licht.data.size = 0.5

bpy.ops.object.camera_add(location=(0, -0.6, 0.18), rotation=(math.radians(85), 0, 0))
kamera = bpy.context.active_object
kamera.data.lens = 70
bpy.context.scene.camera = kamera

# --- GLB-Export nur des Produkts (für Web/Shop) ---
bpy.ops.object.select_all(action="DESELECT")
flasche.select_set(True)
bpy.ops.export_scene.gltf(filepath="//flasche.glb", export_format="GLB", use_selection=True)

# --- Turntable: Objekt in 120 Frames um 360° drehen ---
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, 120
flasche.rotation_euler = (0, 0, 0)
flasche.keyframe_insert("rotation_euler", frame=1)
flasche.rotation_euler = (0, 0, math.radians(360))
flasche.keyframe_insert("rotation_euler", frame=121)  # 121 = nahtlose Schleife
for fc in flasche.animation_data.action.fcurves:
    for kp in fc.keyframe_points:
        kp.interpolation = "LINEAR"

# --- Render-Einstellungen: Hochformat 9:16 für Reels/TikTok ---
scene.render.resolution_x, scene.render.resolution_y = 1080, 1920
scene.render.fps = 30
scene.render.image_settings.file_format = "FFMPEG"
scene.render.ffmpeg.format = "MPEG4"
scene.render.filepath = "//turntable_"
# bpy.ops.render.render(animation=True)  # einkommentieren zum Rendern
```

`//` bedeutet „relativ zur .blend-Datei“; bei `--background` ohne Datei einen absoluten Pfad verwenden.

## Häufige Aufgaben

| Aufgabe | Ansatz |
| --- | --- |
| Farbvarianten rendern | Schleife über Farbliste → `Base Color` setzen → `bpy.ops.render.render(write_still=True)` |
| Mesh für Druck prüfen | Add-on **3D-Print Toolbox** (in Blender mitgeliefert/als Erweiterung) → Checks |
| Polygone reduzieren | Modifier **Decimate** oder **Remesh**, danach anwenden |
| Maßgenaue Druckteile | Besser **OpenSCAD** (parametrisch, Code-basiert) |
