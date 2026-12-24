import { getSettings } from '../../lib/settings'

export default defineEventHandler(() => getSettings(useDb()))
