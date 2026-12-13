# Correctifs ciblés — test 05 et contexte multi-entreprises

Base de travail : `Oryxa_Phase2_CORRECTION_BACKEND_ET_CALCULS.zip`, conservée comme référence des tests 03 et 04.

## Préservation
- Le calcul fiscal par ligne, les groupes A-F, les prix transmis TTC à la DGI et le contrôle strict du total Oryxa/DGI n'ont pas été modifiés.
- Le test automatisé de référence du test 03 (A/B, 5 540 FCFA) est conservé.

## IFU acheteur — test 05
- Ajout du champ IFU facultatif à la fiche client.
- Stockage de l'IFU dans le modèle Client.
- Validation serveur : si l'IFU est renseigné, il doit comporter exactement 13 chiffres.
- Transmission du nom et de l'IFU de l'acheteur dans `payload.client`.
- Ajout de tests automatisés pour le scénario FV mixte A/B à 5 540 FCFA et le rejet d'un IFU mal formé.
- L'IFU reste facultatif pour les autres scénarios lorsque les règles DGI ne l'exigent pas ; le test 05 doit utiliser le véritable IFU de test fourni par la DGI.

## Profil vendeur / NIM
- Le jeton vendeur reste chiffré dans le profil de l'espace entreprise.
- Le middleware d'authentification rattache déjà les collaborateurs à l'identifiant du propriétaire via `req.userId`.
- Le NIM retourné par une connexion DGI réussie est maintenant enregistré dans le profil de cet espace entreprise et affiché dans Profil.
- Si l'IFU vendeur est changé, le NIM précédemment récupéré est effacé pour éviter d'associer un ancien NIM au nouvel IFU.
- Aucun jeton éditeur global n'est injecté dans les comptes clients.

## Limites
- Cette modification n'implémente pas une délégation ou une mutualisation de jetons : chaque entreprise doit disposer des accès attribués par la DGI et d'un SFE autorisé selon les règles applicables.
- L'acceptation réelle du payload test 05 reste à confirmer sur la plateforme DGI avec l'IFU acheteur fourni par la DGI.
