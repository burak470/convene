import { BrowserRouter } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ConferenceProvider } from "@/context/ConferenceContext";
import { AppRoutes } from "@/routes/AppRoutes";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SessionRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

function SessionRoutes() {
  const { currentUser, sponsorId } = useAuth();
  return (
    <ConferenceProvider key={currentUser?.user_id ?? "sponsor-" + (sponsorId ?? "guest")}>
      <AppRoutes />
    </ConferenceProvider>
  );
}
