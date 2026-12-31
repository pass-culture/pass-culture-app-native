import React, { useState } from 'react'
import styled from 'styled-components/native'

import { CheatcodesTemplateScreen } from 'cheatcodes/components/CheatcodesTemplateScreen'
import { getCheatcodesHookConfig } from 'features/navigation/navigators/CheatcodesStackNavigator/getCheatcodesHookConfig'
import { useGoBack } from 'features/navigation/useGoBack'
import { env } from 'libs/environment/env'
import {
  getPreviewBackendEnvironment,
  switchPreviewBackendEnvironment,
} from 'libs/environment/previewBackendOverride/applyPreviewBackendOverride'
import {
  PREVIEW_BACKEND_ENVIRONMENTS,
  PreviewBackendEnvironment,
} from 'libs/environment/previewBackendOverride/types'
import { Button } from 'ui/designSystem/Button/Button'
import { RadioButtonGroup } from 'ui/designSystem/RadioButtonGroup/RadioButtonGroup'
import { showErrorSnackBar } from 'ui/designSystem/Snackbar/snackBar.store'
import { Typo } from 'ui/theme'

const TITLE = 'Environnement backend 🌍'

const options = PREVIEW_BACKEND_ENVIRONMENTS.map((environment) => ({
  key: environment,
  label: environment,
}))

export const CheatcodesScreenPreviewBackend = (): React.JSX.Element => {
  const { goBack } = useGoBack(...getCheatcodesHookConfig('CheatcodesMenu'))
  const currentBackend = getPreviewBackendEnvironment()
  const [selectedBackend, setSelectedBackend] = useState<PreviewBackendEnvironment>(currentBackend)
  const [isSwitching, setIsSwitching] = useState(false)

  const onSelectBackend = (value: string) => {
    const nextBackend = PREVIEW_BACKEND_ENVIRONMENTS.find((environment) => environment === value)
    if (!nextBackend) return
    setSelectedBackend(nextBackend)
  }

  const onApply = async () => {
    if (selectedBackend === currentBackend) return
    setIsSwitching(true)
    try {
      await switchPreviewBackendEnvironment(selectedBackend)
    } catch {
      setIsSwitching(false)
      showErrorSnackBar('Impossible de changer d’environnement')
    }
  }

  return (
    <CheatcodesTemplateScreen title={TITLE} onGoBack={goBack} flexDirection="column">
      <Typo.Body>Build&nbsp;:</Typo.Body>
      <Typo.Title3>{env.ENV}</Typo.Title3>
      <Typo.Body>Backend actuel&nbsp;:</Typo.Body>
      <Typo.Title3>{currentBackend}</Typo.Title3>
      <Typo.Body>API&nbsp;:</Typo.Body>
      <Typo.Body>{env.API_BASE_URL}</Typo.Body>
      <Spacer />
      <RadioButtonGroup
        label="Cibler le backend"
        options={options}
        value={selectedBackend}
        onChange={onSelectBackend}
      />
      <Spacer />
      <Button
        wording="Appliquer et redémarrer"
        onPress={onApply}
        disabled={selectedBackend === currentBackend || isSwitching}
        isLoading={isSwitching}
        fullWidth
      />
    </CheatcodesTemplateScreen>
  )
}

const Spacer = styled.View(({ theme }) => ({
  height: theme.designSystem.size.spacing.l,
}))
