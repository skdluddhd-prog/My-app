import { lazy, Suspense } from "react";
import { FeatureBoundary } from "./FeatureBoundary";

const HomeFeature = lazy(() => import("./features/HomeFeature"));

export default function App() {
  return (
    <FeatureBoundary featureName="Universal Creation Studio">
      <Suspense fallback={<div className="ucs-app-loading" role="status">Opening your workspace…</div>}>
        <HomeFeature />
      </Suspense>
    </FeatureBoundary>
  );
}
