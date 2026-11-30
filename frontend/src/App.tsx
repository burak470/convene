import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ConferenceProvider } from "@/context/ConferenceContext";
import { AppRoutes } from "@/routes/AppRoutes";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ConferenceProvider>
          <AppRoutes />
        </ConferenceProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
