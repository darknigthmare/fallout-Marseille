# Région hors de Marseille — archives

Bâtiments et routes IGN BD TOPO, relief IGN RGE ALTI 5 m (dalles natives des
départements 13 et 83), Licence Ouverte 2.0. La grille prolonge exactement celle
de `city_archives` ; Marseille n'est pas redemandée.

- 194 rectangles interrogés en entier, 181 989 bâtiments et 63 749 tronçons distincts ;
- identité durable : `cleabs`. Le numéro de ligne WFS (`wfsId`) change à chaque
  édition et n'identifie rien. 360 objets à cheval reprennent la version livrée
  avec Marseille, pour n'exister qu'une fois ;
- relief : 133 dalles, nœuds WGS84 tous les 5 m environ, altitudes NGF-IGN69,
  interpolation bilinéaire déclarée depuis les centres natifs. Un nœud sans ses
  quatre voisins reste absent.

`python3 tools/region_atlas.py install` restaure tout sans réseau et vérifie les
empreintes ; `serve_game.py` et `build_web.py` le font d'eux-mêmes.
`python3 tools/region_atlas.py audit` relit chaque objet.
