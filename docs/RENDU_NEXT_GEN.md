# Rendu WebGL2 — 22 décembre 2026

Le moteur maison reste en place. Un second chemin de rendu WebGL2 remplace l'ancien
quand la carte graphique le permet ; les règles de jeu, sauvegardes et données IGN
ne changent pas.

| Domaine | Ce qui est rendu |
| --- | --- |
| Ciel | Diffusion Rayleigh, Mie et ozone ; soleil calculé pour la latitude de Marseille ; lune, étoiles, cirrus |
| Nuages | Volume 3D parcouru par rayons, accumulé d'une image à l'autre ; la même densité projette l'ombre au sol |
| Météo | Transitions continues ; `cloudy` et `rain` s'ajoutent ; pluie, sol mouillé, flaques, éclairs |
| Lumière | HDR, trois cascades d'ombres, rebond indirect et occlusion en espace écran, faisceaux, douze lumières locales |
| Streaming | Cellules de 160 m, conservées sur le GPU après leur sortie (192 au plus) ; façades par bâtiment |
| LOD | Sphères, cylindres et cônes simplifiés selon la distance ; objets inférieurs au pixel et hors champ ignorés |
| Charge | Résolution et effets ajustés selon le temps d'image mesuré |

L'éclairage indirect **n'est pas Lumen**, qui appartient à Unreal Engine. Il ne voit
que ce qui est à l'écran : une surface hors champ ne renvoie pas de lumière.

## Repli

L'ancien rendu reste utilisé sans WebGL2, en qualité basse (donc en mode sans échec),
sur un GPU logiciel, ou si le nouveau chemin échoue. `?render=nextgen` force le nouveau.
Les éclairs sont coupés par « flashs réduits » et par « mouvements réduits ».

## Mesures

Relevées sous SwiftShader, sans GPU :

| Scène | Appels de dessin avant | Après (passe principale) |
| --- | ---: | ---: |
| Aubagne | 3 912 | 22 |
| Abri 113 | 1 883 | 8 |
| Vieux-Port | 446 | environ 135, avant le découpage des façades par bâtiment |

Les ombres ajoutent 8 appels à Aubagne et 150 à 400 à Marseille. Sur ce processeur,
l'image complète est plus lente qu'avant, d'où le repli. **Aucune fréquence d'image
n'a été mesurée sur une vraie carte graphique.**

La position relative à la caméra supprime aussi la perte de précision à 12 km de
l'origine, qui effaçait des fenêtres et des routes (`avant_port_morning.jpg`).

## Vérifier

```bash
node tests/expansion/atmosphere.cjs
node tests/expansion/renderer_batches.cjs
python tests/expansion/next_gen_browser.py
# avec serve_game.py lancé et les cartes installées :
python tests/expansion/next_gen_browser.py --url http://127.0.0.1:8765/index.html
```

[Captures avant et après](../verification/next-gen-2026-12-22/) : pages réelles du jeu,
positions, heures et météos choisies par script.

## Limites

- Aucune partie humaine ni aucun essai sur GPU, mobile, Firefox ou Safari.
- Pas de reflets en espace écran ; l'eau et le sol mouillé reflètent seulement le ciel.
- Le bassin du Vieux-Port apparaît en sol dans les données chargées. Aucune eau n'a été inventée.
- Les modèles de personnages et d'objets gardent leur géométrie simple.
- Après un aller-retour, de petites façades peuvent être refaites : leur cache est plafonné à 8 Mo.
