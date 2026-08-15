import { HashRouter, Routes, Route } from "react-router-dom";
import { IdentityProvider, useIdentity } from "./context/IdentityContext";
import RolePicker from "./components/RolePicker";
import Topbar from "./components/Topbar";
import Dashboard from "./pages/Dashboard";
import PostRide from "./pages/PostRide";
import RequestRide from "./pages/RequestRide";
import Matches from "./pages/Matches";
import MatchDetail from "./pages/MatchDetail";
import Requests from "./pages/Requests";
import MyRides from "./pages/MyRides";

function AppShell() {
  const { identity } = useIdentity();

  if (!identity) return <RolePicker />;

  return (
    <HashRouter>
      <div id="layout">
        <Topbar />
        <main id="main">
          <div id="main-inner">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/post-ride" element={<PostRide />} />
              <Route path="/request-ride" element={<RequestRide />} />
              <Route path="/matches" element={<Matches />} />
              <Route path="/matches/:matchId" element={<MatchDetail />} />
              <Route path="/requests" element={<Requests />} />
              <Route path="/my-rides" element={<MyRides />} />
            </Routes>
          </div>
        </main>
      </div>
    </HashRouter>
  );
}

export default function App() {
  return (
    <IdentityProvider>
      <AppShell />
    </IdentityProvider>
  );
}
