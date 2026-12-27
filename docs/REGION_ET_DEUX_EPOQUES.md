# La région en 1:1 et ses deux époques — 27 décembre 2026

## Région

Toute la région jouable hors Marseille est désormais couverte à l’échelle réelle, avec les mêmes contrôles que la ville : Aubagne, Cassis, La Ciotat, Allauch, la Sainte-Baume et les communes entre elles.

| Donnée | Contenu | Source |
|---|---|---|
| Bâtiments | 181 989 objets, avec altitudes mesurées du sol et du toit quand la source les donne | IGN BD TOPO (WFS) |
| Voies | 63 749 tronçons | IGN BD TOPO (WFS) |
| Relief | 133 tuiles au pas d’environ 5 m, 29,6 millions de nœuds valides, altitudes NGF-IGN69 | IGN RGE ALTI |
| Arbres, mobilier, sols, noms | 412 tuiles | OpenStreetMap, ODbL |

- 194 rectangles de requête, 293 tuiles. L’identité d’un bâtiment est son `cleabs` ; 360 objets à cheval sur la limite communale gardent la version déjà livrée pour Marseille.
- Les archives sont dans `data/map_pack/region_archives/`. `python3 tools/region_atlas.py install` les contrôle (SHA-256) puis les installe ; `tools/serve_game.py` et `tools/build_web.py` le font seuls.
- Toits : quand la gouttière et le faîtage sont mesurés et l’emprise rectangulaire, la pente respecte ces altitudes. Le sens du faîtage est déduit de l’emprise.
- Enduits, tuiles, fenêtres et volets sont inventés. Le volume et l’emprise ne changent pas.

## Deux époques

**Après** est la campagne, en 2297 : enduits tombés, suie, fenêtres noires ou condamnées de planches, gravats, épaves rouillées.
**Avant** est un souvenir gardé par CONCORDE, le 22 octobre 2077, veille du Jour des Six Sirènes : façades propres, fenêtres éclairées le soir, voitures garées et en circulation, passants qui répondent.

- Accès : Pip-Boy › Carte › Époques, dehors, à pied et hors combat. Même endroit, même chemin pour revenir.
- Les voitures garées de 2077 occupent les places où restent les épaves de 2297.
- Le souvenir se joue sur une copie de la partie. La vraie partie est sauvegardée à l’entrée et reprise à l’identique ; rien de ce qui s’y passe n’est écrit. Aucun combat, butin, danger ni intérieur.
- **La géographie est celle des relevés actuels dans les deux époques.** Ce n’est pas une reconstitution historique : seuls voitures, passants, usure et éclairage changent.

## Vérifié

- `node --test tests/expansion/two_eras.cjs` et `measured_roofs.cjs` : règles de stationnement, de circulation et de toiture.
- `python3 tests/expansion/two_eras_browser_smoke.py` (Chromium, rendu logiciel, données installées) : frontière Marseille/Aubagne dans les deux sens, chargements répétés, annulation, entrée et retour du souvenir, sauvegarde intacte. Résultats et captures du jeu : `verification/region-deux-epoques/`.

## Limites

- Pas d’essai humain ni sur carte graphique réelle ; en rendu logiciel, un premier secteur dense demande 11 à 17 s.
- Un fichier régional manquant ou altéré bloque le chargement de son secteur, comme en ville.
- Aucun bâtiment n’est détruit : les dégâts de 2297 restent en surface. Aux ruelles de moins de 5 m, ni voiture ni épave.
- Le passage entre fenêtres dessinées et fenêtres modelées peut se voir vers 70 m.
