import { lazy } from "react";
import { Route, Routes } from "react-router";
import RequireAuth from "./components/RequireAuth.jsx";
import RootLayout from "./components/RootLayout.jsx";
import HomePage from "./pages/HomePage.jsx";

// The start page is in the main bundle; every other page is downloaded when first opened.
const PlayBotPage = lazy(() => import("./pages/PlayBotPage.jsx"));
const PlayLocalPage = lazy(() => import("./pages/PlayLocalPage.jsx"));
const OnlineLobbyPage = lazy(() => import("./pages/OnlineLobbyPage.jsx"));
const RoomPage = lazy(() => import("./pages/RoomPage.jsx"));
const RulesPage = lazy(() => import("./pages/RulesPage.jsx"));
const LeaderboardPage = lazy(() => import("./pages/LeaderboardPage.jsx"));
const ProfilePage = lazy(() => import("./pages/ProfilePage.jsx"));
const LoginPage = lazy(() => import("./pages/LoginPage.jsx"));
const SettingsPage = lazy(() => import("./pages/SettingsPage.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));

export default function App() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        <Route index element={<HomePage />} />
        <Route path="play">
          <Route path="bot" element={<PlayBotPage />} />
          <Route path="local" element={<PlayLocalPage />} />
        </Route>
        <Route path="rules" element={<RulesPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="login" element={<LoginPage />} />

        {/* online play and the profile need an account (RequireAuth sends guests to /login and back) */}
        <Route element={<RequireAuth />}>
          <Route path="online" element={<OnlineLobbyPage />} />
          <Route path="room/:code" element={<RoomPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
