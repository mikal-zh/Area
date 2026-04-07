# ADR-001 - Migration Progressive vers une Architecture Microservices

- Date: 2026-04-02
- Statut: Accepted
- Décideurs: Equipe AREA

## Contexte

Le backend actuel est une application NestJS modulaire unique (monolithe modulaire), avec une base PostgreSQL commune.

Cette architecture est adaptée au démarrage, mais elle crée des limites pour:
- la scalabilite selective (on scale tout le backend meme pour une charge locale),
- l'isolation des pannes (un incident peut impacter l'ensemble),
- l'autonomie d'evolution des domaines metier,
- la separation des responsabilites en CI/CD.

## Decision

Le projet adopte une migration progressive vers des microservices, en conservant une trajectoire de livraison continue.

Cible d'architecture:
- `api-gateway`: point d'entree unique pour les clients web/mobile.
- `auth-service`: authentification, comptes, tokens.
- `area-service`: gestion des automatisations (actions/reactions).
- `webhook-service`: gestion des callbacks et evenements externes.
- communication inter-services: HTTP dans un premier temps, puis event-driven (message broker) si necessaire.
- donnees: trajectoire vers database-per-service, avec phase transitoire controlee.

## Alternatives considerees

1. Conserver le monolithe modulaire
- Avantages: simplicite immediate, faible cout court terme.
- Inconvenients: limite l'isolation, la scalabilite fine et l'autonomie des equipes.

2. Migration "big bang"
- Avantages: cible atteinte plus vite en theorie.
- Inconvenients: risque eleve, interruption de flux de livraison, rollback difficile.

## Pourquoi cette decision

La migration progressive reduit le risque projet, permet de valider la valeur du decoupage par etapes, et preserve la capacite a livrer pendant la transformation.

## Plan de migration (haut niveau)

1. Etape 1 (POC): introduire une topologie microservices (gateway + services isoles + bases dediees) avec endpoints de sante.
2. Etape 2: extraire `webhook-service` depuis le monolithe.
3. Etape 3: extraire `auth-service`.
4. Etape 4: extraire `area-service`.
5. Etape 5: decommissionner progressivement les routes equivalentes dans le monolithe.

## Impacts attendus

Positifs:
- meilleure isolation des incidents,
- deploiements independants,
- scalabilite par domaine metier.

Couts / risques:
- complexite operationnelle accrue,
- observabilite obligatoire (logs/traces/metriques),
- gestion de la coherence des donnees et des contrats API.

## Criteres de succes

- Au moins un domaine extrait en production sans regression majeure.
- SLO/API stables pendant la migration.
- Pipeline CI/CD distinct pour les services extraits.
- Documentation d'architecture et runbooks a jour.

## Preuves dans le repository

- ADR: `doc/ADR-001-migration-microservices.md`
- Compose de demonstration: `docker-compose.microservices.yml`
