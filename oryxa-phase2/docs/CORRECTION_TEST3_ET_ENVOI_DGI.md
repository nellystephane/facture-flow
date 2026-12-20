# Correctif e-MECeF — Test 3 et émission d'une facture unique

## Objectif

Le parcours normalisé est désormais un flux d'émission unique : la facture est créée avec ses groupes et taux fiscaux par ligne, transmise à l'API e-MECeF, confirmée par la DGI, puis seulement envoyée au client sous forme de PDF normalisé avec le QR code fiscal.

## Test de non-régression 3

- Article exonéré : 2 × 1 000 FCFA, groupe A à 0 % = 2 000 FCFA.
- Article taxable : 3 × 1 000 FCFA, groupe B à 18 % = 3 000 FCFA HT + 540 FCFA TVA.
- Total HT : 5 000 FCFA.
- TVA : 540 FCFA.
- Total TTC Oryxa attendu : **5 540 FCFA**.
- Total envoyé dans le paiement DGI attendu : **5 540 FCFA**.

Un test unitaire vérifie désormais le calcul de 5 540 FCFA à partir des lignes, sans injecter artificiellement `totalTTC` dans l'objet du test.

## Changements

1. Le formulaire normalisé collecte les informations DGI nécessaires (type de facture et moyen de paiement) pendant la création.
2. À la validation, Oryxa crée le brouillon normalisé, transmet la demande DGI et demande la confirmation automatiquement.
3. L'envoi email est déclenché seulement si le backend confirme `status=confirmed` et possède le code MECeF et le QR code.
4. Le backend refuse tout envoi email d'une facture normalisée non confirmée ou dépourvue du QR code fiscal.
5. Le backend refuse la fiscalisation d'une facture créée en mode commercial : il faut créer le document en mode normalisé dès le départ, afin de ne pas fiscaliser 5 540 FCFA un document commercial qui reste à 5 000 FCFA.
6. Les paramètres fiscaux ajoutés après création commerciale ne sont plus proposés sur la fiche facture ; les informations fiscales appartiennent au même document normalisé.

## Limites et validation

- Le parcours est configuré pour l'environnement **test** e-MECeF ; il ne doit pas être utilisé comme preuve d'activation en production.
- Les fichiers JavaScript backend ont passé `node --check`.
- Les deux composants TSX modifiés ont passé la transpilation syntaxique TypeScript.
- Les tests Jest et le build/typecheck complet frontend n'ont pas pu être exécutés dans cet environnement : les dépendances npm ne sont pas disponibles localement et l'installation a expiré / échoué hors cache.
- Le succès d'une transmission réelle dépend toujours des identifiants, options, réponses et disponibilité de la plateforme DGI de test.


## Correctif complémentaire — mode normalisé non persisté (capture utilisateur)

La capture de test montrait que le formulaire était utilisé comme facture normalisée, mais que `prepareInvoice` recevait une facture enregistrée avec `modeFacturation = commerciale`. Le message affiché provenait du garde-fou serveur de `fiscalisationController.prepareInvoice` (HTTP 409 `EMECEF_REQUIRES_NORMALIZED_INVOICE`).

Correctifs frontend ajoutés :
- Après création ou modification, vérifier la valeur `modeFacturation` renvoyée par le serveur.
- Si le serveur n'a pas persisté `normalisee`, arrêter le flux avant tout appel DGI et avant tout envoi client, avec un message signalant explicitement le déploiement backend à vérifier.
- En mode normalisé, ne montrer qu'un seul bouton d'émission DGI + envoi client après confirmation. Le second bouton « fiscaliser et finaliser » a été retiré de ce mode afin d'éviter deux actions concurrentes.

Diagnostic de déploiement :
- Le formulaire envoie déjà `modeFacturation` dans le corps de `POST /api/invoices`.
- Le contrôleur de cette archive autorise ce champ et le modèle MongoDB le définit.
- Si l'application hébergée continue de retourner `commerciale`, le frontend et le backend réellement déployés ne correspondent pas à cette archive, ou l'API cible n'est pas le backend mis à jour. Déployer le dossier `backend` de cette archive sur le service API et vérifier `VITE_API_URL` côté frontend.
