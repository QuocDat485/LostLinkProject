import { env } from '../../config/env'

export function selectDataSource<T>(mock: T, api: T): T {
  return env.useMock ? mock : api
}
