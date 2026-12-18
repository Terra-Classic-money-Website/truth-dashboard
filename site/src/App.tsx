import { useState } from "react";
import Analytics from "./components/Analytics";
import PageMetadata from "./components/PageMetadata";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import ActiveWallets from "./pages/ActiveWallets";
import CommunityPool from "./pages/CommunityPool";
import DexVolume from "./pages/DexVolume";
import GovernanceParticipation from "./pages/GovernanceParticipation";
import GovernanceProposals from "./pages/GovernanceProposals";
import GovernanceValidators from "./pages/GovernanceValidators";
import AgoraActivity from "./pages/AgoraActivity";
import Volume from "./pages/Volume";
import CmcMostViewedRank from "./pages/CmcMostViewedRank";
import CmcRanking from "./pages/CmcRanking";
import StakingApr from "./pages/StakingApr";

function App() {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const { search } = useLocation();
  return (
    <>
    <PageMetadata />
    <Analytics open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    <Routes>
      <Route element={<AppLayout onPrivacy={() => setPrivacyOpen(true)} />}>
        <Route index element={<Navigate to={{ pathname: "/active-wallets/", search }} replace />} />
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
