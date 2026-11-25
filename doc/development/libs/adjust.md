# [Adjust](https://dev.adjust.com/en/sdk/react-native/)

Adjust n'est actif que sur mobile : rien ne part sur le web (`src/libs/adjust/adjust.web.ts`).

## Quand les événements partent

Les événements d'inscription (`REGISTRATION`, `REGISTRATION_15`...) partent à chaque inscription réussie, sans protection contre un second envoi.

Les événements bénéficiaire (`COMPLETE_BENEFICIARY*`, `NEW_BENEFICIARY*`, `NEW_FREE_BENEFICIARY*`) ne partent qu'une fois par installation, quel que soit le compte connecté. L'app le retient dans la clé AsyncStorage `adjust_events` (`src/features/auth/helpers/useAdjustBeneficiaryEvent.ts`). Cette clé se vide :

- en supprimant l'application, ou en effaçant ses données dans les réglages Android ;
- en build testing, avec le cheatcode « Reset stockage local ». Celui-ci ne remet pas à zéro l'état interne du SDK Adjust.

La déconnexion ne vide pas `adjust_events`, et `yarn start --reset-cache` non plus : cette commande vide le cache de Metro sur l'ordinateur, pas le stockage de l'appareil.

Deux événements ont une condition de plus :

- **`NEW_*`** : l'app doit avoir vu l'utilisateur **non bénéficiaire** sur la même installation, avant qu'il obtienne son crédit (drapeau `alreadySeenAsNotBeneficiary`). Sinon, elle le considère comme un bénéficiaire existant qui change de téléphone.
- **`NEW_BENEFICIARY_WITH_REGISTRATION`** : le compte doit aussi avoir été créé sur cette installation (drapeau `adjustRegistrationEventAlreadySent`).

## Rejouer les événements bénéficiaire

1. Vider `adjust_events` (voir plus haut).
2. Ouvrir l'app et accepter les cookies Adjust **avant** de se connecter.
3. Se connecter avec un compte non bénéficiaire, ou en créer un pour obtenir aussi `NEW_BENEFICIARY_WITH_REGISTRATION`.
4. Obtenir le crédit dans l'app. Le parcours recharge le profil, ce qui déclenche les événements. Si le crédit est accordé hors de l'app, relancer l'app : en dev et en testing, revenir au premier plan ne recharge pas le profil.

L'ordre de l'étape 2 compte. Avant l'initialisation du SDK, c'est-à-dire tant que les cookies Adjust ne sont pas acceptés, `Adjust.isEnabled` répond vrai sur une installation neuve alors que l'événement n'est pas envoyé. L'app marque alors l'événement comme envoyé et ne le renverra plus. Ce comportement est lu dans le code du SDK iOS installé, et constaté sur Android.

## [Vérifier dans la console de test Adjust](https://help.adjust.com/fr/article/testing-console)

- Se connecter au compte dev Adjust.
- Récupérer l'identifiant publicitaire de l'appareil avec l'app Adjust Insights (App Store ou Play Store), ou l'[identifiant du simulateur](https://dev.adjust.com/en/sdk/react-native/features/device-info). Sur iOS, c'est l'IDFA ou l'IDFV ; sur Android, le Google Advertising ID.
- Le copier dans la console de test Adjust (App View -> Gestion des données -> Console de test).
- Hors production, le SDK s'initialise en environnement sandbox (`src/libs/adjust/adjust.ts`).
- Sur iOS, autoriser le suivi des activités pour que l'IDFA soit transmis. Le refuser n'empêche pas le SDK de démarrer.

## En développement (simulateur)

En mode `__DEV__`, l'initialisation du SDK et l'envoi des événements sont désactivés, mais `Adjust.isEnabled` ne l'est pas. Un lancement en dev avec un compte bénéficiaire marque donc les événements bénéficiaire comme envoyés sans rien envoyer. Il faut faire les modifications ci-dessous avant le premier lancement, ou vider `adjust_events` ensuite.

Dans `src/libs/adjust/adjust.ts` :

- commenter les lignes `if (!process.env.JEST && __DEV__) return` ;
- décommenter `adjustConfig.setLogLevel(AdjustConfig.LogLevelVerbose)` pour obtenir les logs détaillés.

Puis, dans Xcode, ouvrir la console du run en cours et filtrer les logs sur « Adjust » pour voir les événements envoyés.

Ne pas commiter ces modifications.
