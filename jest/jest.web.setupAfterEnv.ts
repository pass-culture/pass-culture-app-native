import '@testing-library/jest-dom'
import { toHaveNoViolations } from 'jest-axe'
import 'jest-styled-components'

expect.extend(toHaveNoViolations)
