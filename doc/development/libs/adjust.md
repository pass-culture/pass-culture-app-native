# [Adjust](https://dev.adjust.com/en/sdk/react-native/)

Adjust n'est actif que sur mobile : rien ne part sur le web (`src/libs/adjust/adjust.web.ts`).

## Quand les événements partent

Aucun événement n'est envoyé ni marqué comme envoyé avant qu'Adjust soit prêt, c'est-à-dire initialisé après l'acceptation de ses cookies (`isReady`, `src/libs/adjust/store/adjustStore.ts`), car le SDK ne conserve pas les événements reçus avant son initialisation.

Les événements d'inscription (`REGISTRATION`, `REGISTRATION_15`...) partent à chaque inscription réussie.

Les événements bénéficiaire (`COMPLETE_BENEFICIARY*`, `NEW_BENEFICIARY*`, `NEW_FREE_BENEFICIARY*`) ne partent qu'une fois par installation, quel que soit le compte connecté. L'app le retient dans la clé AsyncStorage `adjust_events` (`src/features/auth/helpers/useAdjustBeneficiaryEvent.ts`). Cette clé se vide :

- en supprimant l'application, ou en effaçant ses données dans les réglages Android ;
- en build testing, avec le cheatcode « Reset stockage local ». Celui-ci ne remet pas à zéro l'état interne du SDK Adjust.

La déconnexion ne vide pas `adjust_events`, et `yarn start --reset-cache` non plus : cette commande vide le cache de Metro sur l'ordinateur, pas le stockage de l'appareil.

Si Adjust n'est pas prêt au chargement du profil, les événements bénéficiaire partent dès qu'il le devient.

Deux familles d'événements ont une condition de plus, chacune indépendante de l'autre. Les drapeaux sont propres à l'installation, pas au compte :

- **`NEW_BENEFICIARY`, `NEW_BENEFICIARY_17`, `NEW_BENEFICIARY_18`, `NEW_FREE_BENEFICIARY`, `NEW_FREE_BENEFICIARY_15`, `NEW_FREE_BENEFICIARY_16`** : l'app doit avoir vu un utilisateur **non bénéficiaire**, Adjust prêt, sur la même installation, avant qu'il obtienne son crédit (drapeau `alreadySeenAsNotBeneficiary`). Sinon, elle le considère comme un bénéficiaire existant qui change de téléphone.
- **`NEW_BENEFICIARY_WITH_REGISTRATION`** : une inscription doit avoir été envoyée à Adjust depuis cette installation (drapeau `adjustRegistrationEventAlreadySent`).

Une troisième famille, les événements d'activation (`ACTIVATION_CREDIT_17`, `ACTIVATION_CREDIT_18`), a ses propres drapeaux, eux aussi propres à l'installation : elle est déclenchée même si les événements bénéficiaire sont déjà partis, par exemple pour un bénéficiaire du crédit gratuit qui obtient son crédit 17. L'installation doit avoir vu un compte **sans** ce crédit, Adjust prêt, puis voir ce crédit : un crédit déjà activé avant n'est jamais envoyé. Un profil restauré du cache au lancement peut dater d'avant une activation : il ne compte pas comme « vu sans crédit », et l'app recharge le profil une fois pour poser ce marqueur. Un refus des cookies Adjust efface les marqueurs « vu sans crédit » : une activation faite pendant le refus n'est jamais envoyée, même après une nouvelle acceptation. Chacun part une fois par installation. Le crédit activé se lit aux rôles du profil (`src/features/auth/helpers/getActivatedCredits.ts`) : un jeune validé à 18 ans après une inscription à 17 n'envoie que `ACTIVATION_CREDIT_18`, et l'ancien crédit 15-17 que le back transforme en crédit 17 n'envoie rien, car le rôle ne change pas.

## Tests manuels

### Prérequis

- Sur un build local, activer le SDK, qui ne démarre pas en dev (voir « En développement » plus bas).
- Dans l'app, accepter les cookies Adjust : sans eux, le SDK ne démarre pas.
- Sur iOS, autoriser aussi le suivi des activités pour retrouver l'appareil par son IDFA dans la console de test : sans lui, le SDK démarre mais ne transmet pas l'IDFA.

### Rejouer les événements bénéficiaire

1. Se déconnecter : le cheatcode ne déconnecte pas, et sans déconnexion l'app enverrait les événements du compte précédent.
2. Vider `adjust_events` (voir plus haut), puis relancer l'app.
3. Accepter les cookies Adjust et, sur iOS, le suivi des activités.
4. Se connecter avec un compte non bénéficiaire, ou en créer un pour obtenir aussi `NEW_BENEFICIARY_WITH_REGISTRATION`. Les événements par âge (`REGISTRATION_15`, `NEW_FREE_BENEFICIARY_16`...) demandent un compte de l'âge voulu, calculé à l'envoi.
5. Obtenir le crédit dans l'app. Le parcours recharge le profil, ce qui déclenche les événements.

Si le crédit est accordé hors de l'app, se déconnecter puis se reconnecter pour recharger le profil.

### Rejouer les événements d'activation

Chaque scénario part d'une installation sans marqueur : se déconnecter, vider `adjust_events`, relancer l'app, accepter les cookies Adjust.

1. Se connecter avec un compte qui n'a **pas encore** le crédit visé, et laisser le profil se charger : c'est ce qui pose le marqueur « vu sans crédit ». Si l'app affiche un profil en cache, elle le recharge d'elle-même avant de poser le marqueur.
2. Obtenir le crédit dans l'app, ou hors de l'app puis se déconnecter et se reconnecter.
3. Vérifier dans la console de test Adjust (ci-dessous), puis relancer l'app : rien ne doit repartir.

| L'app voit d'abord le compte… | Puis il obtient… | Événement d'activation attendu |
| --- | --- | --- |
| avec le crédit gratuit | le crédit 17 | `ACTIVATION_CREDIT_17`, une fois |
| sans crédit, à 17 ans | le crédit 17 | `ACTIVATION_CREDIT_17`, une fois |
| avec le crédit 17 | le crédit 18 | `ACTIVATION_CREDIT_18`, une fois |
| sans crédit, à 18 ans | le crédit 18 | `ACTIVATION_CREDIT_18`, une fois |
| déjà avec le crédit, dès la première ouverture | rien de plus | aucun événement d'activation |

Les événements bénéficiaire (`COMPLETE_BENEFICIARY*`, `NEW_BENEFICIARY*`) peuvent partir en plus, selon ce que l'app a vu avant : ils suivent leurs propres règles, décrites plus haut. La console affiche les événements sous leur jeton : voir `AdjustEvents` dans `src/shared/adjust/adjustEvents.ts`.

### [Vérifier dans la console de test Adjust](https://help.adjust.com/fr/article/testing-console)

- Se connecter au compte dev Adjust.
- Récupérer l'identifiant publicitaire de l'appareil avec l'app Adjust Insights (App Store ou Play Store), ou l'[identifiant du simulateur](https://dev.adjust.com/en/sdk/react-native/features/device-info). Sur iOS, c'est l'IDFA ou l'IDFV ; sur Android, le Google Advertising ID.
- Le copier dans la console de test Adjust (App View -> Gestion des données -> Console de test).
- Hors production, le SDK s'initialise déjà en environnement [sandbox](../../../src/libs/adjust/adjust.ts) : rien à changer.

### En développement (simulateur)

En mode `__DEV__`, le SDK n'est pas initialisé : Adjust n'est jamais prêt, rien n'est envoyé ni marqué comme envoyé. Pour tester Adjust en dev, faire les modifications ci-dessous.

Dans `src/libs/adjust/adjust.ts` :

- commenter les lignes `if (!process.env.JEST && __DEV__) return` ;
- décommenter `adjustConfig.setLogLevel(AdjustConfig.LogLevelVerbose)` pour obtenir les logs détaillés.

Puis, dans Xcode, ouvrir la console du run en cours et filtrer les logs sur « Adjust » pour voir les événements envoyés.

Ne pas commiter ces modifications.
