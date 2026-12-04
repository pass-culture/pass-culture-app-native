# [Adjust](https://dev.adjust.com/en/sdk/react-native/)

Adjust n'est actif que sur mobile : rien ne part sur le web (`src/libs/adjust/adjust.web.ts`).

## Quand les événements partent

Aucun événement n'est envoyé ni marqué comme envoyé avant qu'Adjust soit prêt, c'est-à-dire initialisé après l'acceptation de ses cookies (`isReady`, `src/libs/adjust/store/adjustStore.ts`) : le SDK jette les événements reçus avant son initialisation.

Les événements d'inscription (`REGISTRATION`, `REGISTRATION_15`...) partent à chaque inscription réussie, sans protection contre un second envoi. Si Adjust n'est pas encore prêt alors que ses cookies sont acceptés, ils attendent en mémoire qu'il le soit ; ils sont perdus si l'app est fermée entre-temps.

Les événements bénéficiaire (`COMPLETE_BENEFICIARY*`, `NEW_BENEFICIARY*`, `NEW_FREE_BENEFICIARY*`) ne partent qu'une fois par installation, quel que soit le compte connecté. L'app le retient dans la clé AsyncStorage `adjust_events` (`src/features/auth/helpers/useAdjustBeneficiaryEvent.ts`). Cette clé se vide :

- en supprimant l'application, ou en effaçant ses données dans les réglages Android ;
- en build testing, avec le cheatcode « Reset stockage local ». Celui-ci ne remet pas à zéro l'état interne du SDK Adjust.

La déconnexion ne vide pas `adjust_events`, et `yarn start --reset-cache` non plus : cette commande vide le cache de Metro sur l'ordinateur, pas le stockage de l'appareil.

Si Adjust n'est pas prêt au chargement du profil, les événements bénéficiaire partent dès qu'il le devient.

Deux familles d'événements ont une condition de plus, chacune indépendante de l'autre. Les drapeaux sont propres à l'installation, pas au compte :

- **`NEW_BENEFICIARY`, `NEW_BENEFICIARY_17`, `NEW_BENEFICIARY_18`, `NEW_FREE_BENEFICIARY`, `NEW_FREE_BENEFICIARY_15`, `NEW_FREE_BENEFICIARY_16`** : l'app doit avoir vu un utilisateur **non bénéficiaire**, Adjust prêt, sur la même installation, avant qu'il obtienne son crédit (drapeau `alreadySeenAsNotBeneficiary`). Sinon, elle le considère comme un bénéficiaire existant qui change de téléphone.
- **`NEW_BENEFICIARY_WITH_REGISTRATION`** : une inscription doit avoir été envoyée à Adjust depuis cette installation (drapeau `adjustRegistrationEventAlreadySent`).

## Rejouer les événements bénéficiaire

1. Se déconnecter. Le cheatcode vide le stockage local, dont le choix des cookies, mais pas le jeton de rafraîchissement, gardé dans le trousseau : sans déconnexion, l'app reste connectée au compte précédent, et accepter les cookies à l'étape 3 enverrait ses événements bénéficiaire et poserait le marqueur.
2. Vider `adjust_events` (voir plus haut), puis relancer l'app.
3. Accepter les cookies Adjust.
4. Se connecter avec un compte non bénéficiaire, ou en créer un pour obtenir aussi `NEW_BENEFICIARY_WITH_REGISTRATION`. Les événements par âge (`REGISTRATION_15`, `NEW_FREE_BENEFICIARY_16`...) demandent un compte de l'âge voulu, calculé à l'envoi.
5. Obtenir le crédit dans l'app. Le parcours recharge le profil, ce qui déclenche les événements.

Si le crédit est accordé hors de l'app, il faut recharger le profil. Il est conservé entre deux lancements et n'est rechargé que s'il a plus de 5 minutes (`src/features/auth/queries/useUserProfileInfoQuery.ts`), au lancement, et au retour au premier plan sauf en dev et en testing (`src/libs/react-query/queryClient.ts`). Pour le forcer, se déconnecter puis se reconnecter : la déconnexion retire le profil du cache.

## [Vérifier dans la console de test Adjust](https://help.adjust.com/fr/article/testing-console)

- Se connecter au compte dev Adjust.
- Récupérer l'identifiant publicitaire de l'appareil avec l'app Adjust Insights (App Store ou Play Store), ou l'[identifiant du simulateur](https://dev.adjust.com/en/sdk/react-native/features/device-info). Sur iOS, c'est l'IDFA ou l'IDFV ; sur Android, le Google Advertising ID.
- Le copier dans la console de test Adjust (App View -> Gestion des données -> Console de test).
- Hors production, le SDK s'initialise en environnement sandbox (`src/libs/adjust/adjust.ts`).
- Sur iOS, autoriser le suivi des activités pour que l'IDFA soit transmis. Le refuser n'empêche pas le SDK de démarrer.

## En développement (simulateur)

En mode `__DEV__`, le SDK n'est pas initialisé : Adjust n'est jamais prêt, rien n'est envoyé ni marqué comme envoyé. Pour tester Adjust en dev, faire les modifications ci-dessous.

Dans `src/libs/adjust/adjust.ts` :

- commenter les lignes `if (!process.env.JEST && __DEV__) return` ;
- décommenter `adjustConfig.setLogLevel(AdjustConfig.LogLevelVerbose)` pour obtenir les logs détaillés.

Puis, dans Xcode, ouvrir la console du run en cours et filtrer les logs sur « Adjust » pour voir les événements envoyés.

Ne pas commiter ces modifications.
