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

## Matières et lumière

Seize matières sont calculées une fois sur la carte graphique (`23i_materials.js`) : enduit, béton, pierre,
brique, bois, peinture, rouille, panneau riveté, tuile, enrobé, terre, roche, tissu, dalle, verre et lisse.
Aucune image n'est importée.

| Technique | Mise en œuvre | Qualité |
| --- | --- | --- |
| Cartes de matière | Bruit procédural raccordable ; pente, hauteur, occlusion, teinte, rugosité, usure, cavité | Toutes |
| Parallaxe | Relief suivi sur 6 pas, jusqu'à 16 m | Haute |
| Reflets | GGX et Fresnel sur toutes les surfaces, occlusion spéculaire | Toutes |
| Ombres du soleil | Pénombre qui s'élargit avec la distance à l'objet, 8 recherches et 16 prises | Haute ; bord fixe sinon |
| Peau | Diffusion sous la surface approchée par la courbure, lumière traversante | Toutes |
| Herbe et feuilles | Lumière transmise à contre-jour | Toutes |
| Brume | Volume parcouru sur 16 pas : nappe basse, volutes, soleil et six lumières locales ; aussi en intérieur | Haute |
| Reflet plan | Scène redessinée dans le miroir de l'eau à 60 % ; tracé dans l'image pour les plans d'eau à une autre hauteur | Haute |
| Rayons du soleil | Ciel clair suivi sur 16 prises vers le disque, masqué par toits, arbres et nuages ; la brume reçoit aussi l'ombre des nuages | Haute |
| Embruns | Paquets de gouttes et de brume levés par le vent au-delà de 5 m/s, le long du contour de mer IGN ou OSM et des bassins d'instance, à moins de 36 m | Moyenne et haute |
| Caustiques | Sur les fonds immergés, et renvoyées sur les quais et coques des bassins d'instance | Toutes |
| Image | ACES (ajustement RRT + ODT), dehors comme dedans ; halo des surfaces lumineuses | Toutes |

- La matière se déduit de la couleur, de la forme et de la taille de l'objet : **le monde n'est pas modifié**.
  Une couleur ambiguë peut donc recevoir une matière discutable.
- Sur Marseille relevée, l'enduit des façades est un habillage : l'IGN ne décrit pas leur matériau.
- **Immeubles de décor** : le shader dessine des fenêtres sur les blocs nus des instances. Jamais sur le bâti relevé.
- **Bassins des instances** : la mer des calanques et du Vieux-Port d'instance utilise la même eau que le territoire.
  Leur profondeur visuelle est supposée.
- **Embruns** (`25d_spray.js`) : purement visuels, aucun effet sur le jeu. Pas d'embruns d'étrave ni de crête au large ;
  leur débit est réglé à l'œil, pas mesuré.
- **Déjà présents avant cette passe** : albédo des modèles et des matières, instanciation sur la carte graphique, ombres
  projetées, diffusion atmosphérique, diffusion sous la peau, tone mapping filmique (ACES).
- La diffusion sous la peau et les caustiques sont des approximations, pas un calcul de trajets lumineux.

## Mer et eau

- **Houle** : spectre JONSWAP étalé en direction, trois cascades de 128² (163, 37 et 7,3 m)
  transformées par FFT sur le GPU. Crêtes pincées, écume là où la surface se replie, puis
  dissipation. Le vent est celui de la météo du jeu ; le fetch de 40 km est une **hypothèse**.
- **Surface** : reflets tracés dans l'image, ciel et nuages en repli ; réfraction et absorption
  des objets immergés ; lumière à travers les crêtes ; impacts de pluie ; rouleaux et bord d'écume.
- **Rivages** : polygones IGN et OSM déjà chargés, jamais modifiés. La houle s'amortit près des
  côtes et dans les bassins. Faute de bathymétrie, la teinte vient de la distance au rivage :
  ce n'est pas une profondeur.
- **Correction** : une version précédente de ce document disait que le bassin du Vieux-Port était
  du sol dans les données. C'était faux. L'IGN le classe en mer ; le relief LiDAR, interpolé
  au-dessus de l'eau, le recouvrait. Ce relief est maintenant retiré à l'image, dans l'eau
  seulement ; physique et altitudes sont inchangées.

## Monde OpenStreetMap

Arbres, lampadaires, passages piétons, bancs, piscines, parkings, pontons et noms de quartier
viennent d'extraits OpenStreetMap, © les contributeurs d'OpenStreetMap, licence ODbL.

| Extrait | Date | SHA-256 |
| --- | --- | --- |
| Bouches-du-Rhône | 2026-12-15T03:39:42Z | `b5cd2141…eb3b` |
| Var | 2026-12-21T03:50:31Z | `58f53e53…39de` |

317 tuiles (14 Mo) : 27 041 arbres, 27 607 lampadaires, 12 733 passages, 2 627 bancs, 9 815 piscines
et 3 399 parkings. Positions et contours sont sourcés ; les tailles absentes de la source sont
supposées. Un lampadaire sur trois allumé relève de la fiction. Ces objets n'ont pas de collision
et les pontons (hauteur supposée : 0,8 m) ne sont pas praticables. Empreintes complètes : `data/osm/`.

Les bandes blanches du sol venaient de la couture entre deux finesses de relief (corde droite
de 350 m). `v060Stitch` relie désormais les bords point à point.

## Modèles

Tout est sculpté par le code, sans fichier importé ni service payant (`23d_sculpt.js`).

- **Personnages** : neuf silhouettes, dont soignant, ouvrier, archiviste, garde, marin, marchand
  et goule ; six variantes de visage et de carrure ; squelette de 13 os.
- **Bêtes** : douze gabarits dédiés et un griffemort ; les autres espèces reçoivent une peau
  continue tirée de leur assemblage d'origine.
- **Espèces et robots de la bible** : une sculpture propre à chacun (`23d_sculpt_species.js`) :
  insectes, oiseaux, rongeurs, crustacés, poissons, plantes, agents, véhicules automates. Gilet,
  armure de chantier et parure royale sont moulés sur le corps au lieu d'être des blocs.
- **Objets** : arêtes biseautées et usées, métal, feuillages, conifères, rochers.
- **Arme en main** : même géométrie, lissée et éclairée par la scène.

Un Worker fabrique les maillages ; l'assemblage d'origine reste visible en attendant et au-delà de
60 m. Zones de tir, collisions et IA lisent toujours cet assemblage : la silhouette affichée peut
donc différer légèrement de la zone touchée. Les robots et drones plus anciens que la bible gardent
leurs pièces, biseautées.

## Sol et massifs

- **Couvert végétal** (`23f_cover.js`) : touffes, coussins de garrigue et cailloux instanciés autour du
  joueur, agités par le vent. Portée 34 m en qualité haute, 22 m en moyenne ; absent en qualité basse.
  Le tirage dépend de la cellule de 8 m du monde : même endroit, même herbe.
- Sur le territoire réel, l'herbe suit les zones végétales OpenStreetMap et les bois de l'IGN ; jamais
  sur une voie, un bâtiment, l'eau ou une altitude inconnue. L'emplacement de chaque touffe est décoratif.
- Dans les instances, seulement sur les sols de terre ou d'herbe. Aucune collision, aucun effet de jeu.
- **Massifs de fond** : les pics coniques des instances sont dessinés en chaînons calcaires. Ce décor
  fictif ne représente aucun relief mesuré.

## Sens du regard

Un acteur visant une cible sur le côté était dessiné en miroir et percevait du même mauvais côté. Il
regarde maintenant sa cible, et son cône de vue suit son regard. **Effet de jeu** : l'approche dans le
dos fonctionne là où l'ennemi tourne réellement le dos. Angles, distances et dégâts sont inchangés.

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

Coût des matières et de la lumière, image de 480 × 270 en qualité haute, médiane de neuf images
sous SwiftShader (comparaison relative, sans valeur pour une vraie carte) :

| Scène | Avant | Après |
| --- | ---: | ---: |
| Garlaban | 347 ms | 557 ms |
| Vieux-Port d'instance, face à l'eau | 182 ms | 468 ms |

Le second cas ajoute l'eau animée et la scène en miroir. La résolution dynamique et le palier
suivant (341 ms et 287 ms ici) retirent parallaxe, pénombre variable, brume en volume et miroir.

La position relative à la caméra supprime aussi la perte de précision à 12 km de
l'origine, qui effaçait des fenêtres et des routes (`avant_port_morning.jpg`).

## Vérifier

```bash
node tests/expansion/atmosphere.cjs
node tests/expansion/renderer_batches.cjs
node tests/expansion/osm_world.cjs
node tests/expansion/terrain_seam.cjs
node --test tests/expansion/sculpt.cjs
node --test tests/expansion/cover.cjs
node --test tests/expansion/materials_finishes.cjs
python tests/expansion/materials_finishes_browser.py
python tests/expansion/next_gen_browser.py
# avec serve_game.py lancé et les cartes installées :
python tests/expansion/next_gen_browser.py --url http://127.0.0.1:8765/index.html
```

[Captures avant et après](../verification/next-gen-2026-12-22/) : pages réelles du jeu,
positions, heures et météos choisies par script.
Les images `galerie_*` alignent des personnages et créatures placés par script, sans interface.

## Limites

- Aucune partie humaine ni aucun essai sur GPU, mobile, Firefox ou Safari.
- Les reflets de l'eau ne voient que l'image ; le sol mouillé reflète seulement le ciel.
- L'ancien rendu ne reçoit ni la nouvelle eau, ni le sol peint, ni les modèles sculptés.
- Modèles sans photogrammétrie ni capture de mouvement ; pas d'expression faciale ni de tissu simulé.
- Le remplissage d'une cellule d'herbe prend environ 3 ms sur ce processeur au repos, 5 ms au pire
  (parc Borély, 36 cellules), une par image au plus après le premier affichage.
- Pendant un geste de la main, un personnage reprend son assemblage d'origine.
- Après un aller-retour, de petites façades peuvent être refaites : leur cache est plafonné à 8 Mo.
