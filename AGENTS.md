# Fallout: Mistral — Agent development contract

Follow the upstream gamedev-skills router: https://github.com/gamedev-skills/awesome-gamedev-agent-skills (reviewed at 19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9).

## Project-first rules
- This is an existing custom browser/WebGL game. Do not migrate it to Godot, Unity or Three.js merely because a skill shows an example.
- Inspect README, scripts, existing implementations and tests before editing. Match existing lifecycle, data ownership and version conventions.
- Read only relevant upstream skills for the task: procedural-gen and level-design for geography; save-systems for persistence; game-ui-ux for HUD; camera-systems for FPS; performance-optimization for streaming; rpg for quests; create-game-assets for visuals.
- Preserve geographic source provenance, coordinates, vertical datum, NoData, and SHA-256 validation. Never fabricate surveyed buildings, road links, bridges or elevations. Fallout fiction belongs in a separate authored overlay.
- The same world feature must keep a stable identity across streamed tile boundaries. Test both traversal directions, repeated loads and cancellation.
- Preserve manual saves, autosaves and older save migrations. No silent reset of quest flags, discovered POIs or persistent encounters.
- No claims of tested gameplay without actually running it. Label unit tests, browser smoke tests and human playtests separately.
- For substantial releases provide real in-game screenshots, tested commands, known limitations and regression results. Do not use concept art as proof of implementation.
- Do not silently alter gameplay balance when changing presentation. Keep developer controls out of player-facing menus.
- For commercial release, independently audit trademark, copyright, licensing and franchise rights: this repository is presently described as an unofficial fan prototype.

## Definition of done
1. Describe baseline and exact files to change.
2. Implement the smallest complete feature in existing architecture.
3. Run relevant automated tests and a browser smoke test where available.
4. Verify continuity, persistence, loading failure behavior, accessibility and performance where relevant.
5. Include screenshots captured from the actual build for visual changes.
6. Report passes, failures, untested scenarios and source provenance without exaggeration.

<!-- BEGIN:shared-ai-tooling -->
## Outils de développement IA

Ce dépôt peut utiliser [Spec Kit](https://github.com/github/spec-kit),
[Superpowers](https://github.com/obra/superpowers) et, avec Claude Code,
[Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios).

Lire le [guide d'intégration](.ai-tools/README.md) et les
[révisions de référence](.ai-tools/sources.json) avant leur première utilisation.

- **Spec Kit** : cadrer une fonctionnalité ou une évolution importante en
  spécification, plan et tâches ; réutiliser les documents et le suivi existants.
- **Superpowers** : choisir les pratiques pertinentes pour l'implémentation,
  le diagnostic, la revue et la vérification. Garder un seul plan de travail.
- **Claude Code Game Studios** : utiliser les agents spécialisés dans les
  sessions Claude Code pour les tâches de jeu concernées. Pour un autre type de
  projet, conserver cette possibilité sans imposer une organisation de studio.
- Adapter ces outils à la demande en cours et aux contrats du projet. Préserver
  l'architecture, les conventions, les consignes et les autorisations existantes.
- Vérifier leur disponibilité réelle avant d'annoncer une commande ou un plugin
  comme installé. Le guide fournit les étapes d'activation et un diagnostic local.

Ces consignes ajoutent des outils au projet ; leurs références externes ne
constituent pas une autorisation de modifier les permissions ou de publier.
<!-- END:shared-ai-tooling -->

<!-- BEGIN:assistant-skills -->
## Compétences de projet

- Appliquer [Ponytail](.agents/skills/ponytail/SKILL.md) aux tâches de code et de revue. Chercher la solution complète la plus simple et la vérifier.
- Suivre [Caveman](.agents/skills/caveman/SKILL.md) pour des réponses de travail concises dans la langue demandée. Préserver la précision, les explications demandées et le style des livrables.
- Pour retrouver une décision antérieure, consulter [Claude-Mem](.agents/skills/claude-mem/SKILL.md) dans le projet courant si le service est disponible. Sinon, utiliser la documentation et l’historique Git.

Respecter les préférences explicites de la session et les consignes du projet. Voir les [sources et conditions d’activation locale](.ai-tools/assistant-skills/README.md).
<!-- END:assistant-skills -->
