import { withTrackingAccess } from '@/lib/billing/tracking-page'
import RoutineSetupClient from './RoutineSetupClient'

export default withTrackingAccess('/log/setup', RoutineSetupClient)
