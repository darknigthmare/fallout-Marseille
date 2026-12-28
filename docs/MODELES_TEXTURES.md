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

## Façades et tégument des créatures

- **Façades** (`23k_assets.js`, `build_craft.py`) : persiennes, portes et génoises posées sur les ouvertures déjà dessinées des lieux d'instance. Le bâti relevé de la carte n'est pas modifié.
- **Créatures** (`v084Coat` dans `23e_models.js`, shader `24_next_gen_shaders.js`) : quatre matières calculées dans le volume du corps, donc sans couture ni image : pelage, écailles, chitine, plumage. Avant, les bêtes portaient la peau et le tissu des humains. Plantes, méduses, agrégats et machines gardent leur matière.
- **Ailes d'insectes** : voile d'épaisseur constante, nervures et irisation calculées. **Écorcheur calcaire** : pectoraux, plastron en lames, plaques d'épaule et de cuisse, ergots ; grandes écailles.
- Le relief s'efface entre 5 et 18 m ; formes, zones de tir et équilibrage inchangés.
- **Pignons et dos d'immeuble** : volets fermés et descentes d'eau sur les murs sans ouverture dessinée. La teinte des immeubles d'instance, tirée au hasard à chaque chargement auparavant, est désormais fixe par lieu.
- **Mobilier de rue et d'atelier** : dix-huit créations (`build_craft.py`) remplacent les assemblages de cubes : panneau, étendoir, filets, amarrage, bittes, jarres, outils, couchettes, bagages, charrette, conduites, enrouleur, soudeuse, signal, abreuvoir, mémorial, bougies. Collisions inchangées ; les feux du signal et l'eau de l'abreuvoir restent les pièces lumineuses d'origine. L'inscription du mémorial est une fiction du jeu.

## Machines

`23m_machines.js` pose et articule dix-huit pièces de `build_craft.py` (`a_*`) : automate, drone, tourelle, marche-grue, Rempart à six roues, automate d'escorte, guichet ambulant, penseur de cale et flotteur. Marche, visée, roues et hélices sont animées ; l'optique vire au rouge avant un tir ; les épaves se couchent. Les pièces d'origine restent la référence des zones touchées et du V.A.T.S. : dégâts, portées et collisions inchangés. Dessins propres au jeu. Les machines de la bible gardent leur sculpture calculée.

## Véhicules

`30b_vehicles.js` pose les sept véhicules de la bible (`v_*` de `build_craft.py`) et gère la conduite. La Dauphine et la Phocéa accélèrent, freinent, reculent et braquent ; roues et assiette suivent la vitesse et la pente. La caméra se place derrière et se rapproche devant un mur ou un arbre. Coût : une cellule toutes les 10 s (Dauphine), 8 s (Phocéa) ou 12 s (scooter). « E » ou un tir fait descendre. Une voiture ne blesse personne et ne quitte pas sa zone. Les carrosseries sont des dessins propres au jeu.

## Bassins des ports

`waterBasin` (cœur) est la règle unique des bassins de Marseille et de La Ciotat. Elle sert aux collisions et au placement automatique : plus aucun personnage, objet ou passage n'est posé dans l'eau de ces deux zones.

## Châssis assisté

`23n_rig.js` remplace les cubes de l'armure assistée par une charpente, six plaques et trois modules (`p_*`). Une plaque détruite disparaît et découvre le vérin ; l'usure assombrit les autres ; les feux suivent l'alimentation. Protection, énergie et réparations inchangées. Le dessin suit le harnais de manutention navale de la bible (§44) et ne reproduit aucune armure d'une autre œuvre.

## Chantiers de La Ciotat

`23o_shipyard.js` habille les six grues (La Ciotat et cale sèche) et la grande coque avec des modèles `y_*` créés par `tools/blender/build_craft.py`. La coque est faite de sections répétées, dont une encore ouverte sur ses membrures. C'est un décor inventé, sans navire ni relevé réel. Emplacements, obstacles et passages ne changent pas.

`build_materials.py` limite l'écart de teinte des dalles et des briques (`CALM`) : le rapport par canal rendait les dalles bleues, les joints orange et les briques trop vives. Les dalles sont aussi moins luisantes.

## Pourtour des zones et gros œuvre

`23p_skyline.js` habille les blocs posés par les passes communes : ateliers et hangars dans les zones industrielles, maisons dans les zones urbaines, chaufferie-repère, garde-corps des terrasses, rampes d'escalier et potence (`z_*`). Chaque modèle reprend l'emprise du bloc et tourne sa façade vers la zone. Collisions, planchers et marches sont inchangés. Les cartes géographiques relevées ne passent pas par ce code.

Le shader des modèles remplace une normale nulle par celle du triangle. Sans cela, 27 modèles simplifiés affichaient au loin des taches blanches éblouissantes.

Les salles ouvertes de 16 × 12 m reçoivent trois murs et une couverture modelés (`z_mur` en zone industrielle, `z_mur_b` ailleurs, `z_toit`) ; le sol et l'entrée ne bougent pas. Les panneaux de graffitis deviennent des palissades peintes (`z_fresque`, `z_fresque_b`), les établis un poste complet (`z_etabli`) et les étagères portent des denrées (`z_lot`, `z_lot_b`) à la hauteur mesurée de leurs tablettes.

## Étendards des factions

`34_banners.js` plante onze étendards (`f_*`) à l'entrée des zones et près des figures de chaque camp : Communes, Rade, Gilets de Cendre, Syndicat Perpétuel, Vigies, Insulaires, Aiguilleurs, Arsenal, Francs du Large, Convention des Cendres et Cour du Lys. La répartition suit la bible (§10 à §26). Les emblèmes sont des créations du jeu. Un étendard n'est posé que si le sol et la hauteur sont libres ; il ne bloque rien et ne change aucune réputation.

`etendards_planche.png` aligne les onze étendards pour la photo : cette rangée n’existe pas en jeu.

## Sièges des délégations

Six modèles `s_*` meublent les nouveaux sièges de `32_sieges.js` : duplicateur du Maquis (`s_presse`), grille des noms de la Cohorte (`s_grille`), poumon de fer du Vœu (`s_respirateur`), pupitre d'écoute des Félibres (`s_lutrin`), trône de LOUIS‑27 (`s_trone`) et literie (`s_literie`). Ce sont des créations du jeu, faites par `tools/blender/build_craft.py`. Les salles reçoivent plinthes, corniches, pilastres, poutres, fenêtres encadrées et suspensions ; les trois intérieurs déjà en place reçoivent plinthes, corniches et pilastres.

Captures du jeu : `verification/bible/sieges.jpg` (arrivée dans neuf salles, dont les trois intérieurs plus anciens) et `verification/bible/sieges_decisions.jpg` (en haut les pièces maîtresses, en bas une conséquence par nouvelle salle). La décision y est posée par script, pas par une partie jouée.

## Personnages : corps et postures

`build_humans.py` produit 35 corps `h_*`, dont seize ajoutés : six habitants, deux métiers manuels, deux marins, un soignant, une marchande, un archiviste, une religieuse et deux enfants. Les rôles « … ans » de dix à treize ans ou « enfant » reçoivent un corps d'enfant. Tous les corps et vêtements viennent de paquets MakeHuman CC0. Les chaussures reprennent un cuir usé.

Au repos, `v080Stand` remplace la garde fléchie du clip d'attente : appui sur une jambe, pieds posés au sol, respiration, et six postures (bras le long du corps, mains jointes, une ou deux mains aux hanches, mains dans le dos, bras croisés). La posture dépend de l'identité du personnage et ne change pas d'un chargement à l'autre. Le combat, la marche et le travail gardent leurs gestes. Aucune règle de jeu n'est modifiée.

`personnages_postures.jpg` aligne des corps pour la photo : cette rangée n'existe pas en jeu.

## Façades et trésors

- **Immeubles d'instance** (`23k_assets.js`) : soubassement de pierre, chaînes d'angle, bandeaux d'étage, balcons de fer
  forgé et souches de cheminée. Les coursives urbaines deviennent des balcons filants. Murs, vitrages et collisions
  d'origine restent ; les bâtiments de métal et le bâti relevé de la carte ne changent pas. Les balcons n'ont pas de collision.
- **Trésors du Wasteland** (`12_iconic_ecosystem.js`) : les sept figurines sont des santons d'argile propres au jeu
  (portefaix, guetteur, berger, tambourinaire, liseuse, danseuse, pêcheur). Fascicules, bouteilles et présentoir sont
  aussi modelés. Bonus, emplacements, noms et sauvegardes inchangés.
- Captures : `verification/modeles-textures/facades.jpg`, `santons.jpg` (alignés pour la photo) et `embruns_rayons.jpg`
  (embruns figés pour la photo).

## Pieds au sec, pins et prénoms

- `35_dry_feet.js` : dans les lieux d'instance, un personnage placé dans un bassin rejoint le point sec et libre le plus
  proche, toujours le même. Neuf personnages de sept lieux étaient concernés. Les pins d'habillage semés en pleine mer
  sont retirés. Dialogues, quêtes et sauvegardes inchangés.
- `build_trees.py` : le pin a des grappes plus fines, coupées le long des rameaux.
- `23l_humans.js` : le corps suit mieux le prénom et le titre (Maëlys, Inès, Manon, Docteure… ; Yacine, Sofiane).
- Capture : `verification/modeles-textures/calanques.jpg`.

## Quais des camps, relief et goélands

- `35_dry_feet.js` : les camps bâtis dans un bassin reposent sur un terre-plein au ras de l'eau ; leurs occupants y
  restent. Les personnages isolés dans l'eau rejoignent le rivage.
- `23d_relief.js`, `36_relief.js` : les falaises posées dans le terrain (Marseille, Garlaban, Calanques, Mugel, île
  Verte) gardent leur emprise d'origine et sont solides ; les massifs de fond ne débordent plus sur le terrain. Points
  d'intérêt, personnages et ennemis restent accessibles. Le relief relevé par l'IGN n'est pas concerné.
- `37_gulls.js`, modèles `goeland_a/b/c` : cinq goélands planent et battent des ailes, à la place de pavés blancs.
- Captures : `verification/modeles-textures/relief_quais.jpg`, `goelands.jpg`.

## Front de ville et carapaces

- `z_immeuble`, `z_tour` : immeuble à persiennes et barre d'après-guerre. `23p_skyline.js` les pose à la place des blocs
  lisses du pourtour et des maisons de lisière des lieux urbains (décor d'instance, pas des bâtiments relevés). Emprise,
  hauteur et collisions inchangées.
- Fangeux de saumure : carapace mate tachée de calcaire, humide seulement dans les creux.
- Capture : `verification/modeles-textures/immeubles.jpg`.

Sept modèles `g_*` meublent l’entrée des sièges : vitrine (`g_vitrine`), caisse à tapis (`g_caisse`), chariot (`g_chariot`), projecteur de cinéma (`g_projecteur`), paravent (`g_paravent`), but rapiécé (`g_but`) et tambour de tribune (`g_tambour`). Créations originales de `tools/blender/build_craft.py`. Captures : `verification/modeles-textures/sieges_meubles.jpg`.

L’éolienne municipale (Garlaban, Cassis, La Garde, col du Garlaban) est modelée : mât `g_eolienne` et rotor `g_pales`, qui tourne selon le vent. Capture : `verification/modeles-textures/eolienne_cassis.jpg`.

Pièces murales des sièges : `g_devanture`, `g_devanture_b`, `g_devanture_c` (enseignes inventées), `g_gaine`, `g_service`, `g_incendie`. Capture : `verification/modeles-textures/murs_sieges.jpg`.

Ligne de la Ceinture (modèles originaux) : `r_autorail`, `r_voie` (toutes les voies du jeu), `r_heurtoir`, `r_levier`, `r_horloge`, `r_trotteuse`, `r_guichet`, `r_voute`, `r_descente`. Capture : `verification/modeles-textures/trains.jpg`.

Flottille (modèles originaux) : `m_skiff`, `m_vedette`, `m_chaland`, `m_peage`, `m_mine`, `m_colis`, `m_ponton`, `m_epave`. Les sillages sont calculés dans le shader d’eau (six bateaux au plus). Capture : `verification/modeles-textures/operations_mer.jpg`.
