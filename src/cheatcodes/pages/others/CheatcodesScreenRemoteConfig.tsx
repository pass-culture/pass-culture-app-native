import { isPlainObject } from 'lodash'
import React from 'react'
import { FlatList } from 'react-native'
import styled, { useTheme } from 'styled-components/native'

import { CheatcodesTemplateScreen } from 'cheatcodes/components/CheatcodesTemplateScreen'
import { AccessibilityRole } from 'libs/accessibilityRole/accessibilityRole'
import { env } from 'libs/environment/env'
import { useRemoteConfigQuery } from 'libs/firebase/remoteConfig/queries/useRemoteConfigQuery'
import { GenericRemoteConfig } from 'libs/firebase/remoteConfig/remoteConfig.types'
import { ExternalTouchableLink } from 'ui/components/touchableLink/ExternalTouchableLink'
import { Link } from 'ui/designSystem/Link/Link'
import { Separator } from 'ui/designSystem/Separator/Separator'
import { Typo } from 'ui/theme'

const ConfigItem = ({ label, value }: { label: string; value: GenericRemoteConfig }) => (
  <React.Fragment>
    <Typo.Title4>{label}:</Typo.Title4>
    <Typo.Body>{JSON.stringify(value, null, 2)}</Typo.Body>
  </React.Fragment>
)

export const CheatcodesScreenRemoteConfig = () => {
  const { data: remoteConfig } = useRemoteConfigQuery()
  const { designSystem } = useTheme()
  const sortedRemoteConfigEntries = Object.entries(remoteConfig).sort(([keyA], [keyB]) =>
    keyA.localeCompare(keyB)
  ) as unknown as [string, GenericRemoteConfig][]

  const renderConfigItem = ({ item }: { item: [string, GenericRemoteConfig] }) => {
    const [label, value] = item

    if (Array.isArray(value)) {
      return (
        <React.Fragment>
          <ConfigItem label={label} value={value} />
          <FlatList
            data={value}
            keyExtractor={(_, index) => index.toString()}
            renderItem={({ item }) => <Typo.Body>{JSON.stringify(item)}</Typo.Body>}
          />
        </React.Fragment>
      )
    } else if (isPlainObject(value)) {
      return <ConfigItem label={label} value={value} />
    } else {
      return <ConfigItem label={label} value={value} />
    }
  }

  const title = `Remote config ${env.ENV} 📊`
  const showTestingFeatureFlags = env.ENV !== 'testing'
  const showStagingFeatureFlags = env.ENV !== 'staging'
  const showProductionFeatureFlags = env.ENV !== 'production'

  return (
    <CheatcodesTemplateScreen title={title} flexDirection="column">
      {showTestingFeatureFlags ? (
        <ExternalTouchableLink
          as={Link}
          isInsideText
          color="neutral"
          buttonHeight="extraSmall"
          wording="Voir les feature flags testing"
          externalNav={{
            url: 'https://app.testing.passculture.team/cheatcodes/other/remote-config',
          }}
          accessibilityRole={AccessibilityRole.LINK}
        />
      ) : null}
      {showStagingFeatureFlags ? (
        <ExternalTouchableLink
          as={Link}
          isInsideText
          color="neutral"
          buttonHeight="extraSmall"
          wording="Voir les feature flags staging"
          externalNav={{
            url: 'https://app.staging.passculture.team/cheatcodes/other/remote-config',
          }}
          accessibilityRole={AccessibilityRole.LINK}
        />
      ) : null}
      {showProductionFeatureFlags ? (
        <ExternalTouchableLink
          as={Link}
          isInsideText
          color="neutral"
          buttonHeight="extraSmall"
          wording="Voir les feature flags production"
          externalNav={{ url: 'https://passculture.app/cheatcodes/other/remote-config' }}
          accessibilityRole={AccessibilityRole.LINK}
        />
      ) : null}

      <FlatList
        data={sortedRemoteConfigEntries}
        keyExtractor={([label]) => label}
        renderItem={renderConfigItem}
        ItemSeparatorComponent={SeparatorWithMarginVertical}
        contentContainerStyle={{ marginTop: designSystem.size.spacing.xl }}
      />
    </CheatcodesTemplateScreen>
  )
}

const SeparatorContainer = styled.View(({ theme }) => ({
  marginVertical: theme.designSystem.size.spacing.s,
}))

const SeparatorWithMarginVertical = () => (
  <SeparatorContainer>
    <Separator />
  </SeparatorContainer>
)
