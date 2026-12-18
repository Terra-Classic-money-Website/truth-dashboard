import { lazy, useState } from "react";
import Analytics from "./components/Analytics";
import PageMetadata from "./components/PageMetadata";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AppLayout from "./components/AppLayout";
const ActiveWallets = lazy(() => import("./pages/ActiveWallets"));
const CommunityPool = lazy(() => import("./pages/CommunityPool"));
const DexVolume = lazy(() => import("./pages/DexVolume"));
const GovernanceParticipation = lazy(() => import("./pages/GovernanceParticipation"));
const GovernanceProposals = lazy(() => import("./pages/GovernanceProposals"));
const GovernanceValidators = lazy(() => import("./pages/GovernanceValidators"));
const AgoraActivity = lazy(() => import("./pages/AgoraActivity"));
const Volume = lazy(() => import("./pages/Volume"));
const CmcMostViewedRank = lazy(() => import("./pages/CmcMostViewedRank"));
const CmcRanking = lazy(() => import("./pages/CmcRanking"));
const StakingApr = lazy(() => import("./pages/StakingApr"));

function App() {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const { search } = useLocation();
  return (
    <>
    <PageMetadata />
    {!import.meta.env.SSR && <Analytics open={privacyOpen} onClose={() => setPrivacyOpen(false)} />}
    <Routes>
      <Route element={<AppLayout onPrivacy={() => setPrivacyOpen(true)} />}>
        <Route path="/active-wallets" element={<ActiveWallets />} />
        <Route path="/volume" element={<Volume />} />
        <Route path="/dex-volume" element={<DexVolume />} />
        <Route path="/cmc-most-viewed-rank" element={<CmcMostViewedRank />} />
        <Route path="/cmc-ranking" element={<CmcRanking />} />
        <Route path="/staking-apr" element={<StakingApr />} />
        <Route path="/community-pool" element={<CommunityPool />} />
        <Route
          path="/governance/participation"
          element={<GovernanceParticipation />}
        />
        <Route path="/governance/validators" element={<GovernanceValidators />} />
        <Route path="/governance/proposals" element={<GovernanceProposals />} />
        <Route path="/governance/agora" element={<AgoraActivity />} />
        <Route path="*" element={<Navigate to={{ pathname: "/active-wallets/", search }} replace />} />
      </Route>
    </Routes>
    </>
  );
}

export default App;
