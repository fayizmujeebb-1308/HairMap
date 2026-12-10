import ProFeatureGate from './ProFeatureGate'
export default function UpgradeGate({ feature, description }: { feature: string; description: string; children?: React.ReactNode }) {
  return <ProFeatureGate feature={feature} description={description} />
}
