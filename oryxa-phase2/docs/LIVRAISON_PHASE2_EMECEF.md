# Livraison Oryxa – Phase 2 / e-MECeF

## Contenu inclus dans cette archive

Cette archive repart du projet source `oryxa-phase2-pdf-ui` fourni dans la conversation. Elle conserve le frontend, le backend, les modèles, les routes, les scripts, les tests et la documentation existants.

L'intégration e-MECeF présente dans ce code comprend notamment :

- Configuration du vendeur (IFU, nom opérateur et jeton API chiffré) et test de connexion depuis le profil.
- Récupération des informations DGI : statut, groupes de taxation, types de factures et types de paiement.
- Préparation d'une facture et confirmation/annulation selon les routes prévues.
- Gestion des types FV, FA, EV et EA dans l'écran de détail, avec référence de facture originale exigée pour les avoirs.
- Conservation de l'UID, des réponses DGI, du statut et des éléments de sécurité de la facture normalisée.
- Contrôle de cohérence des totaux Oryxa/DGI et verrouillage des factures en cas de résultat incertain afin d'éviter un renvoi automatique.
- Environnement e-MECeF limité au bac à sable `https://developper.impots.bj/sygmef-emcf` ; la production n'est pas activée par ce code.

## Vérifications effectuées lors de la préparation de l'archive

- Inventaire et extraction de l'archive source.
- Vérification syntaxique Node.js de tous les fichiers JavaScript du backend avec `node --check` : réussie.
- Relecture des tests e-MECeF existants (service, payload, contrôleur, QR/PDF et chiffrement).

## Vérifications non effectuées

Les dépendances npm n'étaient pas présentes dans l'environnement. L'installation des dépendances frontend a expiré ; en conséquence, le build TypeScript/Vite et la suite Jest n'ont pas pu être exécutés ici. Cette archive ne doit donc pas être présentée comme une version compilée ou certifiée.

Aucun appel réel à la DGI n'a été effectué. Il faut utiliser un jeton de test autorisé et valider les scénarios sur le portail DGI de test avant tout déploiement.

## Point d'attention : activation de l'espace utilisateur

Dans le code source de cette archive, aucune occurrence de la route `activer-espace-utilisateur` n'a été retrouvée dans le backend ou le frontend. Le 404 mentionné dans les échanges antérieurs n'est donc pas réputé corrigé par cette livraison. Il faut récupérer la version réellement déployée et le parcours d'activation attendu pour ajouter ou rétablir la bonne route sans inventer son contrat API.

## Mise en route

- Backend : `cd backend && npm ci && npm test && npm start`
- Frontend : `cd frontend && npm ci && npm run typecheck && npm run build`
- Renseigner les variables d'environnement depuis `backend/.env.example` et configurer `EMECEF_ENCRYPTION_KEY` avec 32 octets aléatoires encodés en hexadécimal.
- Ne jamais intégrer de jeton DGI réel dans l'archive ou dans le dépôt.

## Correctif de flux et total (livraison suivante)

Voir `CORRECTION_TEST3_ET_ENVOI_DGI.md` pour le correctif du test 3 (5 540 FCFA), le verrou d'envoi client avant confirmation DGI et le parcours de transmission immédiate depuis le formulaire de création.
