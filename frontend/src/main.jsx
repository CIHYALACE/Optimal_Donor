import { BrowserRouter } from "react-router-dom";
import { createRoot } from "react-dom/client";
import App from "./layout/App.jsx";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";
import store from "./store/index.js";
import { Provider } from "react-redux";
import { FeedbackProvider } from "./components/ui/FeedbackProvider.jsx";

createRoot(document.getElementById("root")).render(
  <Provider store={store}>
    <BrowserRouter>
      <FeedbackProvider>
        <App />
      </FeedbackProvider>
    </BrowserRouter>
  </Provider>
);
