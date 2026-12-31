# Présentation de la CI

L'objectif de cette documentation est de présenter l'organisation de la CI/CD via github action sur ce repository.

## Lockfile des GitHub Actions

Les workflows référencent les actions par tag (`actions/checkout@v6.0.2`). Le commit réellement exécuté est enregistré dans [`.github/workflows/actions.lock`](./actions.lock), généré par `gh actions-lock`. Les actions composites (`.github/actions/*/action.yml`) restent pinnées par SHA : le lockfile ne les couvre pas encore, et le check `[ORGA] CI Security Checks` l'exige.

Installer l'extension une fois avec `gh extension install github/gh-actions-lock`. Après avoir ajouté, retiré ou modifié une référence `uses:`, lancer `gh actions-lock` et committer le lockfile avec les workflows.

Ne pas éditer `actions.lock` à la main. Dependabot met à jour le lockfile en même temps que les tags. Le workflow `ci_verify_lockfile.yml` vérifie que le lockfile est à jour sur chaque pull request.

## Description détaillée de cd_deploy_testing.yml, cd_deploy_hard_testing.yml et dev_on_push_workflow_main.yml

Les workflows d'entrée (`ci_check_pr.yml`, `cd_deploy_testing.yml`, `cd_deploy_hard_testing.yml`, `dev_on_push_workflow_main.yml`) installent les dépendances via l'action `setup-node-yarn`, puis appellent les subs `ci_sub_lint.yml` et `ci_sub_unit_tests.yml`. Un sub n'appelle pas un autre sub.

Au push sur `master`, `cd_deploy_testing.yml` (`1 [CD] Deploy testing`) relance lint et tests, puis déploie testing (soft deploy, web, proxy si `server/` a changé), Chromatic et la mise à jour Jira. Les déploiements attendent `yarn-tester`. Chromatic ne bloque pas les déploiements.

Au push d'un tag `testing/v*`, `cd_deploy_hard_testing.yml` (`1 [CD] Hard deploy testing`) relance lint et tests, puis lance le hard deploy Android et iOS en testing.

Au push d'un tag `v*`, `patch/v*`, `hotfix-staging-v*`, `hotfix-staging-patch/v*`, `hotfix-production-v*`, `hotfix-production-patch/v*`, `prod-hard-deploy-v*` ou `prod-hard-deploy-patch/v*`, `dev_on_push_workflow_main.yml` lance les mêmes checks puis les déploiements staging/integration/production selon le type de tag.

![schéma main](/doc/ci-cd/github_action_workflows/dev_on_push_workflow_main.drawio.svg)

## Description détaillée de dev_on_workflow_environment_deploy.yml

Ce workflow est celui lancé à chaque merge sur la branche master et en cas de pause de tag, il permet notamment le soft et le hard deploy de l'application sur Android/Ios AppStore

![schéma deploy](/doc/ci-cd/github_action_workflows/dev_on_workflow_environment_deploy.drawio.svg)

## Description détaillée de dev_on_workflow_web_deploy.yml et dev_on_workflow_web_proxy_deploy.yml

Ces workflows sont utilisés pour déployer le web sur les buckets GCP, et le proxy si il a été modifié

![schéma deploy_web](/doc/ci-cd/github_action_workflows/dev_on_workflow_web_deploy.drawio.svg)
![schéma deploy_proxy](/doc/ci-cd/github_action_workflows/dev_on_workflow_web_proxy_deploy.drawio.svg)

## Liste des fichiers

| Nom du fichier                             | Type     | Trigger       | Liens vers les runs                                                                                                      |
| :----------------------------------------- | :------- | :------------ | :----------------------------------------------------------------------------------------------------------------------- | --- |
| ci_check_pr.yml                            | Workflow | Pull request  |                                                                                                                          |
| ci_verify_lockfile.yml                     | Workflow | Pull request  |                                                                                                                          |
| cd_deploy_testing.yml                      | Workflow | Push master   | [runs](https://github.com/pass-culture/pass-culture-app-native/actions/workflows/cd_deploy_testing.yml)                 |
| cd_deploy_hard_testing.yml                 | Workflow | Push tags testing/v* | [runs](https://github.com/pass-culture/pass-culture-app-native/actions/workflows/cd_deploy_hard_testing.yml)      |
| ci_sub_lint.yml                            | Helper   | workflow_call |                                                                                                                          |
| ci_sub_unit_tests.yml                      | Helper   | workflow_call |                                                                                                                          |
| ci_sub_e2e_web.yml                         | Helper   | workflow_call |                                                                                                                          |
| ci_sub_chromatic.yml                       | Helper   | workflow_call |                                                                                                                          |
| ci_sub_check_folder_changes.yml            | Helper   | workflow_call |                                                                                                                          |
| ci_sub_maestro_lint.yml                    | Helper   | workflow_call |                                                                                                                          |
| dev_on_pull_request_title_checker.yml      | Helper   | Automatically |                                                                                                                          |
| dev_on_push_workflow_main.yml              | Workflow | Push tags staging/prod | [runs](https://github.com/pass-culture/pass-culture-app-native/actions/workflows/dev_on_push_workflow_main.yml) |     |
| dev_on_workflow_check_folder_change.yml    | Helper   | Automatically |                                                                                                                          |
| dev_on_workflow_environment_deploy.yml     | Helper   | Automatically |                                                                                                                          |
| dev_on_workflow_environment_ios_deploy.yml | Helper   | Automatically |                                                                                                                          |
| dev_on_workflow_update_jira_issues.yml     | Workflow | Automatically | [runs](https://github.com/pass-culture/pass-culture-app-native/actions/workflows/dev_on_workflow_update_jira_issues.yml) |
| dev_on_workflow_web_deploy.yml             | Helper   | Automatically |                                                                                                                          |
| dev_on_workflow_web_proxy_deploy.yml       | Helper   | Automatically |                                                                                                                          |
