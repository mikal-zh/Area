# AREA

Plateforme d'automatisation type IFTTT/Zapier: l'utilisateur connecte ses services (Google, Discord, GitHub, etc.) et cree des workflows Action -> Reaction.

## Pourquoi ce projet est pertinent pour un recruteur

- Produit complet en architecture multi-clients: Web + Mobile + API + BDD.
- Integration OAuth2 multi-providers avec gestion de permissions.
- Stack moderne et professionnelle: React, Flutter, NestJS, Prisma, PostgreSQL, Docker.
- Niveau "engineering" visible: scripts d'exploitation, docker-compose, separation frontend/backend/mobile.

## Stack

- Frontend web: React + TypeScript + Vite
- Backend: NestJS + Prisma
- Base de donnees: PostgreSQL
- Mobile: Flutter
- Infra locale: Docker Compose + ngrok

## Architecture

```text
[Web React] ----\
                \ 
                 > [API NestJS] <-> [PostgreSQL]
                /
[Mobile Flutter]-

OAuth Providers (Google, Discord, GitHub, ...)
          |
          v
      [API NestJS]
```

## Fonctionnalites cles

- Authentification locale + OAuth2
- Connexion de services tiers
- Creation d'applets Action -> Reaction
- Gestion des applets utilisateur (activation/desactivation)
- Interface web et mobile pour le meme domaine metier

## Lancement rapide (demo locale)

Prerequis:

- Docker + Docker Compose
- `curl`

Etapes:

```bash
# 1) Configurer les variables (OAuth/API keys)
cp .env .env.local 2>/dev/null || true
# puis editer .env

# 2) Demarrer la stack
./start_area.sh

# 3) Verifier l'etat
./status_area.sh
```

Acces par defaut:

- Frontend: `http://<LOCAL_IP>:8081`
- Backend: `http://<LOCAL_IP>:8080/api`

Arret:

```bash
./stop_area.sh
```

## Structure du repository

```text
.
├── front-end/        # Client web React
├── mobile_area/      # Client mobile Flutter
├── server/           # API NestJS + Prisma
├── doc/              # Documentation fonctionnelle/technique
├── docker-compose.yml
├── start_area.sh
├── status_area.sh
└── stop_area.sh
```

## Focus technique a raconter en entretien

- Conception d'un moteur Action/Reaction pilotant plusieurs integrations externes.
- Gestion de flux OAuth2 sur plusieurs clients (web + mobile).
- Mise en production locale reproductible via Docker Compose.
- Separation des responsabilites entre UI, logique metier et persistence.

## Limites connues et ameliorations prevues

- Renforcer la couverture de tests automatises (unitaires + e2e).
- Ajouter CI/CD (lint, tests, build images) sur pull requests.
- Ajouter observabilite (logs structurees, traces, metriques).
- Fournir un environnement de demo cloud public.

## Documentation detaillee

- `doc/ADR-001-migration-microservices.md`
- `doc/SET_OAUTH.md`
- `mobile_area/README.md`
- `front-end/Readme.md`

## Equipe

- Aescyruii
- mikal-zh
- VepTuX
- NguDavid
- Mikanlover
