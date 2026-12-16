import "bootstrap/dist/css/bootstrap.min.css";
import { BrowserRouter } from "react-router-dom";
import { createRoot } from "react-dom/client";
import App from "./layout/App.jsx";
import store from "./store/index.js";
import { Provider } from "react-redux";
import { FeedbackProvider } from "./components/ui/FeedbackProvider.jsx";
import { ThemeProvider } from "./components/ui/ThemeProvider.jsx";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <BrowserRouter>
      <ThemeProvider>
        <FeedbackProvider>
          <App />
        </FeedbackProvider>
      </ThemeProvider>
    </BrowserRouter>
  </Provider>
);
