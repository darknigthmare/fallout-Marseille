# Modèles texturés

Les objets, arbres, matières et personnages affichés par le rendu WebGL2 viennent de `data/models/*.mm`. Le code qui les lit est dans `src/v050/23k_assets.js` et `23l_humans.js`.

- Deux niveaux de détail par modèle, trois textures : couleur, relief, et occlusion/rugosité/métal.
- Les collisions, positions, dégâts et sauvegardes ne changent pas : seul le dessin est remplacé.
- Fichier absent, tronqué, ou page ouverte en `file://` : les pièces d’origine restent dessinées.

## Sources

| Contenu | Source | Licence |
|---|---|---|
| Objets, plantes, matières scannées | Poly Haven ; adresses et empreintes MD5 dans `data/models/SOURCES_POLYHAVEN.json` | CC0 |
| Corps et vêtements | MakeHuman / MPFB, paquets CC0 | CC0 |
| Gestes | Quaternius, Universal Animation Library (Standard) | CC0 |
| Créations propres au jeu | `tools/blender/build_craft.py`, matières Poly Haven | dépôt |

Les vêtements portant un logo et les armures inspirées de films ont été écartés.

## Refaire les fichiers

`tools/blender/fetch_cc0.py` télécharge et vérifie les sources Poly Haven, puis `build_materials.py`, `build_props.py`, `build_trees.py`, `build_humans.py`, `build_anim.py` et `build_craft.py` écrivent les `.mm` avec Blender (`bpy`). Le jeu n’a besoin d’aucun de ces outils.
