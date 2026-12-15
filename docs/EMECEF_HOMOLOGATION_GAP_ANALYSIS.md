# Oryxa — Écarts constatés avant l'auto-déclaration SFE e-MECeF

Sources : API e-MCF v1.0, manuel e-MECeF v1.0, procédure d'auto-déclaration (annexes 1 et 2), plan de tests Oryxa.
Statut : les tests 1 et 2 sont déclarés réussis sur la plateforme DGI de test ; les tests 3 à 20 restent à exécuter.

## 1. Ce qui était manquant ou faux, et ce que cette archive corrige

| # | Écart | Gravité | Correction |
|---|-------|---------|------------|
| 1 | Le mode « normalisée » et le taux par ligne étaient supprimés par le validateur Zod (réapparu dans l'archive TEST05) | Bloquant tous tests | `modeFacturation` et `taxRate` déclarés dans `invoiceValidators.js` + tests HTTP |
| 2 | Test 02 : il fallait saisir 18 % à la main pour que les totaux concordent | Bloquant | Au moment de l'envoi, le taux de chaque ligne est resynchronisé sur le taux DGI de son groupe |
| 3 | Aucun sélecteur AIB dans le formulaire : tests 8, 9, 10 impossibles | Bloquant | Liste AIB A / B (taux lus dans `/info/taxGroups`), transmise à l'API ; le montant est calculé par la DGI |
| 4 | Libellés du bloc de sécurité du PDF différents de ceux de la DGI | Rejet probable | « Code MECeF/DGI », « MECeF NIM », « MECeF Compteurs », « MECeF Heure » |
| 5 | Le PDF n'affichait ni la ventilation des impôts, ni l'AIB, ni l'impôt spécifique, ni le type DGI, ni la référence d'avoir, ni l'IFU client | Rejet probable (la procédure exige les mêmes montants et éléments que le portail) | Ventilation par groupe (total, imposable, impôt) issue de la réponse DGI ; type, référence, paiement et IFU client ajoutés |
| 6 | Le groupe F (réservé) restait sélectionnable | Conformité | Bloqué côté serveur et retiré de la liste |
| 7 | Le contrôle du total refusait toute facture avec AIB si la DGI ajoute l'AIB au total | Risque tests 8-10 | Écart accepté seulement s'il est égal au montant `aib` renvoyé par la DGI et plausible pour le taux choisi |
| 8 | Deux tests unitaires attendaient un ancien message d'erreur | Qualité | Tests alignés |

## 2. Déclaration de conformité à remplir (annexe 1)

| Rubrique | Réponse proposée | Remarque |
|----------|------------------|----------|
| Types de facture FV, FA, EV, EA | OUI | |
| Groupes A, B, C, D, E | OUI | |
| Groupe F (RES) | NON | Réservé |
| AIB | OUI | |
| Taxe spécifique | OUI | |
| Taxe de séjour | NON, tant que la DGI n'a pas précisé le champ | Si vous répondez NON, Oryxa ne pourra pas produire ce type de facture après approbation |

Tout changement du logiciel après l'approbation exige une nouvelle auto-déclaration : figer un numéro de version avant l'envoi.

## 3. Points à confirmer pendant les tests (la spec ne permet pas de trancher)

1. **AIB (tests 8, 9, 10)** : la spec renvoie `aib` séparément de `total`. Si le montant de paiement envoyé (total sans AIB) est refusé quand la DGI ajoute l'AIB, il faudra envoyer le total AIB inclus. Noter la réponse brute de la DGI.
2. **Taxe spécifique (tests 7, 10, 13, 15)** : la spec dit que la valeur couvre toute la quantité de la ligne. Oryxa l'ajoute au total TTC. Le total DGI dira si c'est exact.
3. **Avoirs (tests 6, 18, 20)** : la référence est le code MECeF/DGI de 24 caractères (tirets retirés) d'une facture confirmée. L'erreur 12 de la DGI apparaît si l'avoir dépasse le montant de l'original.
4. **Action d'annulation** : la spec montre `confirm` en exemple mais « confirmer / annuler » en texte. Oryxa utilise `confirm` et `annuler`. Si l'annulation est refusée, tester `cancel`.
5. **Export (tests 16 à 20)** : vérifier que les types EV/EA et les groupes C et E sont proposés pour votre compte de test ; ne pas substituer un autre groupe.

## 4. Contrôle de chaque facture avant capture d'écran

Comparer le PDF Oryxa au rendu de https://developper.impots.bj/sygmef-test/verification : mêmes articles, mêmes montants, même ventilation, mêmes éléments de sécurité avec les mêmes libellés, QR code lisible. Conserver une capture ou un PDF par test pour l'annexe 2.

## 5. Reste à faire (non traité dans cette archive)

- Choix de la facture originale dans une liste de factures confirmées pour les avoirs (aujourd'hui, saisie manuelle du code).
- Remise globale non prise en charge en mode normalisé (bloquée avec un message). Une remise par ligne peut passer par `originalPrice` et `priceModification`.
- Procédure manuelle pour une facture dont la réponse de confirmation s'est perdue : la spec n'offre aucune méthode pour relire une facture finalisée.
- Environnement de production : le code est verrouillé sur l'environnement de test, ce qui est voulu avant l'approbation.

## 6. Parcours utilisateur : ce qu'un client d'Oryxa voit pour chaque cas

| Cas | Ce que le formulaire propose maintenant |
|-----|------------------------------------------|
| Vente à un client avec IFU (test 5) | Panneau « Acheteur sur la facture normalisée » : nom et IFU préremplis depuis la fiche client, modifiables, avec contrôle des 13 chiffres. Case « Mémoriser cet IFU sur la fiche client ». Le nom et l'IFU sont figés sur la facture et envoyés tels quels à la DGI |
| Vente sans IFU client | Laisser le panneau tel quel ; l'IFU est facultatif |
| Avoir (FA, EA) | Liste des factures déjà confirmées par la DGI pour ce client ; le code de 24 caractères se remplit seul ; bouton pour reprendre les articles de la facture d'origine ; saisie manuelle possible |
| Exportation (EV, EA) | Choix « Vente à l'exportation » avec explication ; groupes C et E décrits en clair |
| Groupes fiscaux | « A — Exonéré », « B — Taxable (TVA) », « C — Exportation de produits taxables », « D — Taxable, régime d'exception », « E — Régime TPS », avec le taux DGI |
| AIB | Liste « Aucun / AIB A 1 % / AIB B 5 % », avec rappel de renseigner l'IFU du client |
| Taxe spécifique | Champ par ligne, montant total de la ligne |
| Moyen de paiement | Liste fournie par la DGI |

Ce qui n'est pas encore guidé : la taxe de séjour (non prise en charge, voir section 2) et la remise globale (bloquée avec un message clair).
