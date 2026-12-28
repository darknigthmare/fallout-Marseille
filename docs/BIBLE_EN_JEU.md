# La bible en jeu — arsenal, bestiaire, compagnons, dossiers et vie publique

Ce chapitre décrit ce que les modules `src/v050/26` à `30` ajoutent réellement. Tout est de la fiction Fallout superposée aux lieux existants : aucun bâtiment, axe routier, pont ou relief relevé n’est créé ni modifié.

## Arsenal (`26_bible_arsenal.js`)

- Les armes des sections 38 à 42 qui n’avaient pas d’entrée au catalogue en ont une. Les 49 noms de la bible correspondent maintenant à une arme du jeu, à l’identique.
- Les boules, pavés, bombes et cochonnets sont de vrais projectiles : trajectoire, rebond, choc, ramassage. Les boules laissées au sol reviennent au sac en quittant le lieu.
- Quinze tenues portent un effet chiffré ; douze vivres régionaux se consomment. Les bonus et sources se lisent dans **DATA → MATÉRIEL**.
- Chaque entrée a une source vérifiée : marchand, boss, dossier ou compagnon.

## Bestiaire (`27_bible_bestiary.js`)

- 75 espèces à corps paramétrique : insectes, oiseaux, rongeurs, faune marine, végétaux, goules, mutants et automates civils.
- Traits propres : émergence, vol de capsules (rendues à la mort), essaim, aura, régénération, onde sonore, étreinte. Le mistral dissipe les auras végétales.
- Boss : Midi-Zéro, Général Biset, Roi des Égouts, La Sardine, César ATLAS et d’autres.
- Les goules conscientes et les agents municipaux sont neutres. On leur parle ou on suit leur procédure ; les frapper rompt cette neutralité.
- Le relevé des espèces rencontrées se trouve dans **DATA → BESTIAIRE**.

## Compagnons (`28_bible_companions.js`)

Quatorze personnes à rencontrer dans leur lieu, chacune avec un besoin, deux réponses possibles, un passif, un souvenir et un cadeau : Carmagnole, Nora, Baptiste, Camille, René, COCHONNET‑3, Inès, Composteur, Sœur Agnès, Maître Élias, Josiane, Mireia, Livia et GASTON.

## Trente dossiers (`29_bible_quests.js`)

- Les vingt quêtes emblématiques de la section 55.
- Dix dossiers pour les factions de la section 27 restées documentaires : Enseignes, Virages, Maquis des Treize Vents, Cohorte Viénot, Confrérie du Vœu, Félibres, Brigade 13, Conservateurs du MuCEM et Friche Libre, plus la succession du Lys.
- Chacun suit la même forme : une institution, une absurdité, un besoin, deux pièces à retrouver, deux solutions défendables et une installation posée sur place.
- Quand une conséquence dépasse cette installation, le texte dit qu’elle n’a pas encore eu lieu.

## Vie publique (`30_bible_life.js`)

- Belote jouable contre l’ordinateur, six jeux de lecture, loto, bouillabaisse, brocante, Tour des Ruines.
- Cinq pétanques : classique, magnétique, siège, explosive, civique.
- Huit émissions de Radio Mistral dont le texte lit l’état réel de la partie.
- Minitel 3615, pneumatiques, santons civiques gravés avec trois témoins, turbines.
- Trois véhicules se conduisent : la Dauphine Atomique, la Phocéa 404 et le Scooter Vélocité. Les quatre autres sont fouillables mais immobiles.
- Le mistral dévie les objets lancés, étend le feu, porte le bruit et fait confirmer la sortie en mer.

## Sauvegarde

Cinq registres séparés, `b26` à `b30`, chacun avec sa migration. Une ancienne partie les reçoit vides ; ses quêtes, lieux et objets ne sont pas touchés. Une donnée invalide est ignorée sans réinitialiser le reste.

## Ce qui a été vérifié

- **Tests unitaires** : `node --test tests/expansion/bible_content.cjs` — sources, géométrie finie, règles des jeux, migrations.
- **Smoke navigateur** : `python tests/expansion/bible_browser_smoke.py` — le programme livré, dans Chromium, avec positions scriptées, stockage isolé et rendu logiciel. Il joue les 30 dossiers, recrute les 14 compagnons, tire, vole, sauvegarde et relit.
- **Test humain** : aucun. L’équilibrage, la durée et le plaisir de jeu ne sont pas certifiés.

Captures du jeu : `verification/bible/`.

## Opérations en mer

Au Relais des Secours de la baie de La Ciotat, quatre sorties en skiff : remorquer un pointu sans casser le bout, hisser trois colis, escorter un chaland en désamorçant trois mines, rattraper un péage flottant. Le joueur règle ensuite le sort du percepteur, écoute l’Amirauté et les Francs du Large, puis choisit le pavillon de la flottille : les bateaux annoncés comme navigants patrouillent réellement, les autres restent amarrés.

- Maj en marche avant : pleins gaz, consommation proportionnelle. L’allure de croisière n’a pas changé.
- Les épaves et pontons du large sont devenus solides ; les bouées de chenal sont espacées d’au moins 24 m.
- La flottille existe seulement dans cette baie d’instance, inventée. Ni port, ni navire, ni route réels ne sont décrits. Les pleins gaz n’ont pas encore de touche tactile ou manette.
- Fichier : `src/v050/40_sea_operations.js`. Tests : `tests/expansion/sea_operations.cjs` et `sea_operations_browser.py` (pilote automatique au clavier ; coque et carburant remis à neuf, donc aucun avis sur l’équilibrage).

## Lieux stables

Chaque lieu garde ses passants (nom, métier, place), ses arbres et ses rochers d’une visite et d’une partie à l’autre : le hasard de construction part du nom du lieu. Combats et butin ne changent pas. Fichier : `src/v050/39_stable_places.js`.

## Acte III — Guerre des infrastructures

Sept réseaux arrêtés, un par lieu (Huveaune, Longchamp, Saint-Charles, La Penne, Garlaban, port de La Ciotat, Panier), et deux prétendants par réseau, soit quatorze camps.

- Trois interventions sur place, dans un ordre propre à chaque réseau : dégager les abords, retrouver et remonter trois pièces, régler trois pupitres couplés, tenir pendant l’essai (48 s, deux vagues ; s’éloigner suspend sans rien perdre).
- Le partage se tranche à l’installation : un camp, l’autre, ou une règle commune, ouverte seulement après avoir demandé à chacun ce qu’il céderait. L’étendard change sur place, la réputation aussi, et une petite part se retire une fois par jour.
- Au septième réseau, un bilan s’affiche dans le journal. Aux États généraux, une délégation qui a obtenu son réseau vote plus volontiers la charte proposée (+1), une délégation écartée moins (−1) ; un réseau partagé pousse les deux camps vers la Charte des Vivants ou la République des Services. Une charte déjà ratifiée ne change pas. L’Arsenal et les Francs du Large n’ont pas de délégation au conseil.
- Les installations et leur emplacement sont inventés. Aucune patrouille ne reprend un réseau attribué et la région ne change pas ailleurs.

Fichier : `src/v050/38_network_war.js`. Contrôles : `tests/expansion/network_war.cjs`, `network_war_browser.py`. Capture : `verification/modeles-textures/guerre_infrastructures.jpg`.

## La Ceinture

- Une ligne de secours relie la gare d’instance d’Aubagne au « Quai Zéro », salle **inventée** sous Saint-Charles. Aucun tracé, tunnel ni quai réel n’est décrit.
- Trois travaux à Aubagne (voie, aiguille, autorail), chacun visible. Premier trajet : trois personnes marchent sur la voie ; tirer la poignée rouge les fait monter, ne rien faire les laisse au bord, indemnes, puis sur le quai.
- Au Quai Zéro, L’Horloge et la mécanicienne Odile Ferrand défendent deux règlements ; les écouter toutes les deux en ouvre un troisième. Le choix change l’attente du train (14 s, illimitée, 45 s) et le mobilier du quai.
- Ensuite l’autorail assure le service dans les deux sens. Une sauvegarde prise à bord ramène sur le quai de départ ou d’arrivée.
- Limites : un seul autorail, pas de fret ni de campagne de souveraineté ferroviaire ; le tunnel est un fondu, pas un trajet continu.
- Fichier : `src/v050/41_rail_line.js`. Tests : `tests/expansion/rail_line.cjs` et `rail_line_browser.py` (le train y avance par pas de simulation).

## Ce qui manque encore

- Les dix sièges sont meublés de l’entrée au fond (barque sur socle au Musée, projecteur et salon à la Friche, caisses et rayons aux Enseignes, tambours et but aux Virages…). Un contrôle vérifie que chaque personnage et la sortie restent atteignables à pied.
- Les dix sièges de délégations se visitent (Virages, Musée-citadelle, Friche Libre, Enseignes, Maquis des Treize Vents, Cohorte Viénot, Confrérie du Vœu, Félibres de Cendre, Brigade 13, Cour du Lys) : trois voix à écouter, une décision, une conséquence construite dans la salle. Leur architecture est inventée et ne reproduit aucun bâtiment réel, même celui dont la porte donne au Château d’If. La décision ne change que la salle, la réputation et l’inventaire. L’acte III est désormais jouable (voir ci-dessous) ; une campagne propre à chaque faction reste à écrire.
- La succession du Lys se joue en un dossier. Les trains roulent sur une seule ligne, entre deux arrêts (voir « La Ceinture ») ; la mer se joue en une baie (voir « Opérations en mer »).
- L’écologie n’existe que dans les lieux instanciés et aux nids de la grande carte : pas de migrations ni de chaîne alimentaire.
- Pas de doublage, pas d’animation de métier ou de repas.
- Trois véhicules terrestres se conduisent, dans leur zone seulement ; ils reprennent leur place au rechargement de la zone.
- « Roi-Couronne », nom cité par la liste des témoins, attend une décision éditoriale face au Roi des Égouts.
