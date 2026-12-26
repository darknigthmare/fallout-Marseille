# HUD en exploration

Le suivi de quête, la boussole, les jauges et les munitions occupent des zones distinctes. La santé et les PA sont à gauche, le chargeur et les réserves à droite, les commandes de terrain en bas. Les jauges d’état de l’arme et de l’armure restent dans leur panneau, même au format portrait. Les anciennes dimensions fixes du panneau de munitions sont remplacées pour permettre cette adaptation.

La boussole suit réellement l’orientation du joueur. Son losange indique la direction de l’objectif présent dans la même scène ; les flèches en bordure signalent une direction située hors de la bande visible. Un objectif d’une autre scène garde son indication de destination, sans faux repère local.

Le bouton **Suivi** masque ou affiche les cartes d’objectif. **Options → Affichage en jeu** propose aussi un HUD compact. Ces préférences sont conservées dans le stockage local du navigateur. Un échec de stockage annule le changement de préférence et affiche un message. Les quêtes et leurs progrès ne sont pas modifiés.

Le bouton **Visée** se maintient comme X ou le clic droit. Son état suit la présentation de l’arme ; il se désactive en vue extérieure, en bateau et avec une arme de mêlée. Les relâchements, annulations du pointeur, changements d’interface et pertes de focus libèrent le maintien. Les [mains et armes](VUE_FPS.md) partagent la même commande, sans changer la direction ni la précision des tirs.

Le panneau de munitions distingue chargeur vide, rechargement actif et mêlée. La santé basse et la posture accroupie proviennent des valeurs du joueur. Le HUD ne déplace pas le personnage, ne modifie pas son volume de collision et ne fournit pas d’information sur un adversaire caché.

Une confirmation statique près du réticule suit les dégâts réellement appliqués par le tir ou le coup de mêlée du joueur. Elle distingue touche, critique et neutralisation ; un tir manqué, une cible déjà morte ou un impact sans perte de PV ne crée pas de confirmation. Une même victime ne compte qu’une fois dans un tir de zone. Les dégâts des compagnons et les explosions différées ne sont pas attribués au tir du joueur. Cette indication s’efface après 0,75 seconde, dans une interface ou lors d’un changement d’arme, de scène ou de partie.

Les PV effectivement perdus après protection s’affichent brièvement au-dessus des jauges, sans position ni identité supposée de l’attaquant. Le rechargement présente ses secondes restantes et une petite barre qui suit le vrai délai, y compris ses modificateurs. La pause conserve le délai, une annulation retire la barre, et le panneau distingue chargeur plein et réserve vide. Les retours n’ajoutent aucun état sauvegardé ; la réduction des flashes conserve les textes statiques.

La gâchette **LT** de la manette standard maintient également la présentation de visée. La connexion, le changement d’interface et la déconnexion conservent les règles existantes de relâchement des commandes. Le retour **B** ferme le distributeur par sa commande normale. Les tests avec l’API Gamepad simulée ne certifient pas une manette physique.

En extérieur géographique, le grand cartouche technique de tuiles et de hauteurs laisse place à une ligne d’attribution séparée sous les raccourcis. Elle conserve les contributeurs OpenStreetMap, le cadastre et l’IGN ; son activation ouvre Cartes & territoire. Les mesures et diagnostics détaillés restent accessibles depuis ce panneau. Un banc synthétique affiche explicitement ses données de test.

Le pilote [fps_hud_native.py](../tests/expansion/fps_hud_native.py) contrôle les rectangles des groupes et des commandes, les jauges, les préférences et les commandes réelles sur quatre tailles d’écran et un contexte tactile émulé. Il utilise une scène narrative et des positions de diagnostic déclarées. Les captures ne certifient ni un téléphone physique, ni l’accessibilité de chaque interface du jeu.

Le pilote [fps_feedback_native.py](../tests/expansion/fps_feedback_native.py) exerce les tirs sur une créature déjà présente dans la scène d’Aubagne, le rechargement par R et la chaîne réelle de dégâts reçus. Ses placements, gels et appels de diagnostic restent décrits dans le script ; ils ne représentent pas un parcours humain continu. Les [contrats contrôlés](../tests/expansion/fps_hud.cjs) vérifient notamment les pertes de PV, le surdommage et les touches multiples.

Les sous-titres cherchent une zone libre entre les groupes HUD réellement visibles, y compris en portrait. Leur colonne peut se resserrer pour conserver le texte complet à côté des commandes. Ils ont priorité sur les notifications : le placement essaie ensuite de garder les deux messages séparés. Si un écran très encombré ne laisse aucune zone de hauteur suffisante, la position CSS ordinaire est conservée : le sous-titre n’est ni supprimé ni tronqué pour simuler une absence de chevauchement.

Les notifications cherchent aussi une zone libre parmi les rectangles réels des jauges, de l’assistance, du suivi, des sous-titres et des commandes tactiles. Leur texte passe à 12 px et peut changer de colonne. Une file trop haute utilise une zone de défilement, sans retirer ses messages ; lorsqu’aucune zone suffisante n’existe, le placement ordinaire reste explicitement le repli. L’ajout d’un message, le redimensionnement des groupes et les vrais événements de combat déclenchent le recalcul, sans relire toutes les géométries à chaque image. Les temporisations ordinaires des messages sont conservées.

Les neuf vues du bilan du 1er novembre incluaient un contexte tactile émulé et exposaient une notification transitoire sous assistance/suivi en petit paysage. Elles restent historiques. Le pilote courant conserve leurs contrôles et ajoute de vraies notifications déclenchées par H, l’arrivée d’un sous-titre de dégât et le passage au portrait ; ses résultats sont consignés dans le nouveau bilan de livraison. Les [huit cas contrôlés du placement](../tests/expansion/hud_notification_layout.cjs) restent distincts de ces essais Chromium. La capture immédiate de maintien de visée sous gel de simulation ne démontre pas, seule, son interpolation animée : les états et relâchements réels sont contrôlés séparément. Les captures des retours de combat utilisent un pré-rendu avant événement et un encodage PNG sans perte, avec états DOM avant/après et temps enregistrés ; aucune horloge ni durée de vie du jeu n’est remplacée.

Sur le HTML final `4581c0c29ce5c74da3aba7430227fba844aed1eb40f1b1fc4d7965c7a6600d78`, la [passe HUD](../verification/expansion/city_continuation_20261102/hud/FPS_HUD_NATIVE.json) réussit 98 contrôles et 12 captures ; les [retours de combat](../verification/expansion/city_continuation_20261102/feedback/FPS_FEEDBACK_NATIVE.json) en réussissent 43 avec huit captures. Les deux processus sortent réellement avec le code 0. Une première tentative du même pilote de combat avait manqué un échantillon d’affichage transitoire ; elle reste archivée hors du bilan et la reprise réussie conserve exactement le pilote, les horloges et les durées du jeu. Les vingt images ont été ouvertes : la zone basse droite reste chargée en portrait et le suivi peu lisible en paysage court. La seule vue HUD `live_notifications_portrait` montre ses deux notifications et son sous-titre, mais sa marque orange de dégâts n’est pas clairement lisible ; les vues spécialisées des retours de combat montrent leurs pertes réelles de PV.

## Vue subjective WebGL2

Le rendu WebGL2 remplace l'ancienne vue en main. Le repli WebGL1/Canvas garde
`17_first_person.js` sans changement de gameplay.

| Module | Rôle |
| --- | --- |
| `23g_viewmodel.js` | 39 mécanismes procéduraux (pistolet, pompe, levier, barillet, bobine, scie…), choisis d'après l'arme ou son champ `view` |
| `23h_view_rig.js` | bras sculptés à 18 os, doigts enroulés sur la prise, recul, balancement, course, mur proche, visée, sept familles de rechargement, enchaînements de mêlée |
| `25b_view_render.js` | matières (tissu, cuir, acier, bois, peinture écaillée…), terminal avec jauge de santé, armure assistée, lunette |
| `25c_view_fx.js` | flammes et lumière de bouche, fumée, douilles, traçantes, faisceaux, arcs, jets, impacts, sang ou étincelles, explosions, ripostes ennemies, sons superposés |
| `26b_fps_arsenal.js` | huit armes des ateliers marseillais |

Règles :

- la vue lit l'état du jeu et ne l'écrit jamais. Dégâts, cadence, dispersion,
  portée et consommation viennent toujours de `v020Emit`. Le test navigateur
  compare tirages aléatoires et munitions avec et sans effets ;
- une rafale est résolue d'un coup par la règle, puis montrée balle par balle ;
- les traits partent de la bouche et finissent au point calculé par la règle.
  Le sol n'arrête que le trait visible ;
- viser rapproche l'image (×1,22, ou le grossissement de la lunette) et ralentit
  la souris d'autant. La dispersion ne change pas ;
- **Mouvement réduit** coupe roulis, balancement et secousse. **Flashs réduits**
  supprime les lumières de tir et atténue les flammes.

### Armes des ateliers

Création originale. Aucune n'est donnée : chaque marchand reçoit son lot une
seule fois, y compris sur une ancienne sauvegarde (`state.v064Arsenal`).

| Arme | Vendeur |
| --- | --- |
| Frelon du Panier (pistolet-mitrailleur) | Marché de Noailles |
| Rascasse (pompe courte) | Comptoir du Vieux-Port |
| Sémaphore (fusil à lunette) | Baptiste Arnaud, Aubagne |
| Cigale électrique (arc) | Bourse des Arcades |
| Escourtin (lance-grenades à barillet) | Magasin de la Cale Sèche |
| Sourdine (arbalète à poulies) | Comptoir des Céramistes |
| Tranche-thon (longue lame) | Comptoir du Vieux-Port |
| Griffes de docker (poing) | Comptoir de l'Arsenal |

### Finitions et armes alternatives

Dix-sept finitions s'appliquent depuis le Pip-Boy, **DATA > MATÉRIEL**. Elles sont purement visuelles : dégâts,
portée et prix de l'arme ne changent pas. Treize se vendent chez les marchands (70 à 340 caps) ; quatre se gagnent :
fin de l'histoire principale, niveau 10, dossier d'Aubagne conclu, douze armes possédées. Une finition acquise vaut
pour toutes les armes, et chaque arme retient son choix. Elles ne sont visibles qu'en rendu WebGL2.

| Arme alternative | Particularité | Vendeur |
| --- | --- | --- |
| Galéjeur | Revolver .44, deux balles par tir | Bourse des Arcades |
| Calissonne | Pistolet .45, rafale de deux | Céramistes |
| Miradou | Levier .45-70, bonus contre les créatures | Baptiste Arnaud |
| Bordille | Mitrailleuse .38, rafale de cinq, s'use vite | Arsenal |
| Phare éteint | Laser à longue portée, perce l'armure | Vieux-Port |
| Santonnier | Aiguilles silencieuses, saignement | Céramistes |
| Oursinade | Double canon, quatorze projectiles | Vieux-Port |
| Longue-Mireille | Gauss à quatre coups | Cale Sèche |
| Enclume de la Joliette | Masse, bonus contre les robots | Arsenal |
| Serpette d'olivier | Lame silencieuse, saignement | Noailles |

Les marchands reçoivent ces objets une seule fois, y compris dans une partie déjà commencée. Leur équilibre n'a pas
été éprouvé en partie longue.

### Vérifier

```sh
node --test tests/expansion/fps_view.cjs
python tests/expansion/fps_view_browser.py
```

Captures du jeu : `verification/fps-view/`. Limites : pas de mesure sur GPU
réel, pas de partie humaine ; équilibrage des huit armes à éprouver ; impacts
sans distinction fine des matériaux ; douilles et impacts temporaires.
