#!/usr/bin/env python3
"""Télécharge les sources Poly Haven (CC0) utilisées par les modèles et les matières.

    python tools/blender/fetch_cc0.py DOSSIER

Chaque fichier est contrôlé par l'empreinte MD5 publiée par Poly Haven.
"""
import concurrent.futures
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

API = 'https://api.polyhaven.com/files/'
AGENT = {'User-Agent': 'asset-build-script/1.0'}
# Ordre des couches lues par le shader (23i_materials.js) ; 0 et 15 restent calculées.
MATERIALS = {1: 'worn_plaster_wall', 2: 'dirty_concrete', 3: 'large_sandstone_blocks_01', 4: 'brick_wall_001', 5: 'weathered_brown_planks',
             6: 'rusty_painted_metal', 7: 'rusty_metal_02', 8: 'metal_plate_02', 9: 'clay_roof_tiles_02', 10: 'worn_asphalt', 11: 'dry_ground_01',
             12: 'rock_face_03', 13: 'rough_linen', 14: 'slab_tiles'}
# Matières appliquées aux modèles faits dans Blender.
CRAFT = ['brown_leather', 'green_metal_rust', 'blue_metal_plate', 'rubber_tiles', 'denim_fabric', 'hessian_230', 'rusty_metal', 'corrugated_iron', 'wood_planks_grey', 'caban', 'bark_platanus', 'tiger_rock']
MODELS = """Barrel_01 Barrel_02 barrel_03 barrel_stove painted_wooden_bench modular_street_seating wooden_crate_01 wooden_crate_02 old_military_crate wooden_military_crate
street_lamp_01 street_lamp_02 boulder_01 rock_07 rock_09 namaqualand_boulder_02 namaqualand_boulder_04 coast_rocks_02 trashbag cardboard_box_01 cement_bag compost_bags
planter_box_01 planter_box_02 outdoor_table_chair_set_01 exterior_aircon_unit modular_electricity_poles fire_hydrant portable_generator steel_frame_shelves_01 steel_frame_shelves_03 worn_metal_rack
shrub_01 shrub_02 shrub_03 shrub_04 stone_fire_pit old_bed_frame dead_tree_trunk_02 dead_tree_trunk ocean_buoy concrete_road_barrier covered_car ammo_box medical_box
Television_01 vintage_radio_transceiver cassette_player metal_toolbox metal_tool_chest bench_vice_01 old_drill_press old_gas_mask old_tyre propane_tank korean_public_payphone_01
tree_small_02 island_tree_01 island_tree_02 pine_tree_01 pine_sapling_medium jacaranda_tree fir_sapling_medium weed_plant_02 street_rat metal_office_desk drawer_cabinet SchoolChair_01
sledgehammer_01 baseball_bat crowbar_01 machete rubber_duck_toy garden_gnome tea_set_01 vintage_oil_lamp utility_box_01 power_box_01 metal_trash_can hand_truck plastic_monobloc_chair_01
Sofa_01 WoodenTable_01 CashRegister_01 BarberShopChair_01 horse_head bull_head modular_airduct_circular_01 modular_industrial_pipes_01 security_camera_01 classic_laptop lifebuoy old_military_compressor""".split()


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=120) as r:
        return r.read()


def save(path, entry):
    if not (path.exists() and hashlib.md5(path.read_bytes()).hexdigest() == entry['md5']):
        path.parent.mkdir(parents=True, exist_ok=True)
        data = get(entry['url'])
        if hashlib.md5(data).hexdigest() != entry['md5']:
            raise ValueError('Empreinte inattendue : ' + entry['url'])
        path.write_bytes(data)
    return {'url': entry['url'], 'md5': entry['md5']}


def texture(root, name):
    files = json.loads(get(API + name))
    return name, [save(root / 'textures' / name / f'{kind}.jpg', files[key]['1k']['jpg'])
                  for kind, key in (('diff', 'Diffuse'), ('nor', 'nor_gl'), ('rough', 'Rough'), ('ao', 'AO'), ('disp', 'Displacement')) if key in files]


def model(root, name):
    g = json.loads(get(API + name))['gltf']['1k']['gltf']
    out = [save(root / 'models' / name / f'{name}.gltf', g)]
    return name, out + [save(root / 'models' / name / k, v) for k, v in g['include'].items()]


def main():
    root = Path(sys.argv[1])
    jobs = [(texture, n) for n in [*MATERIALS.values(), *CRAFT]] + [(model, n) for n in MODELS]
    done, failed = {}, []
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        for (fn, name), f in [(j, pool.submit(j[0], root, j[1])) for j in jobs]:
            try:
                done[name] = f.result()[1]
            except Exception as e:  # une source absente ne bloque pas les autres
                failed.append([name, str(e)])
    (root / 'sources.json').write_text(json.dumps({'licence': 'CC0 1.0', 'site': 'https://polyhaven.com', 'files': done}, indent=1, sort_keys=True))
    print(len(done), 'ressources ;', len(failed), 'échecs', failed)


if __name__ == '__main__':
    main()
