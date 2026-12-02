import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { HashRouter } from "react-router";
import App from "./App.jsx";
import AuthProvider from "./context/AuthProvider.jsx";
import { initInstallPrompt } from "./services/install.js";
import { registerServiceWorker } from "./services/serviceWorker.js";
import { store } from "./store/index.js";

// fonts are bundled (no Google Fonts request) so the game looks the same offline;
// only the subsets we need: Latin + Cyrillic + Cyrillic Extended (Kazakh letters ә ғ қ ң ө ұ ү һ і)
import "@fontsource/unbounded/latin-600.css";
import "@fontsource/unbounded/cyrillic-600.css";
import "@fontsource/unbounded/cyrillic-ext-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/cyrillic-400.css";
import "@fontsource/inter/cyrillic-ext-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/cyrillic-600.css";
import "@fontsource/inter/cyrillic-ext-600.css";

import "./styles/base.css";
import "./styles/layout.css";
import "./styles/board.css";
import "./styles/game.css";
import "./styles/pages.css";

// TanStack Query: cache for server data (leaderboard, profiles, history)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: true },
  },
});

registerServiceWorker();
initInstallPrompt();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <HashRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </HashRouter>
      </QueryClientProvider>
    </Provider>
  </StrictMode>,
);
