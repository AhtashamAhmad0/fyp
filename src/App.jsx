import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Welcome from "./component/auth/authLayout";
import SignIn from "./component/auth/signIn";
import SignUp from "./component/auth/signUp";
import Home from "./pages/home";
import Dashboard from "./component/common/dashboard";
import DashboardLayout from "./component/common/dashboard";
import Notifications from "./pages/notifications";
import Account from "./pages/account";
import Files from "./pages/files";
import Devices from "./component/modal/devices";
import RecoveryPage from "./pages/recoverypage";
export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />

        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Home />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="files" element={<Files />} />

          <Route path="account" element={<Account />} />

          <Route path="devices" element={<Devices />} />
        <Route path="recovery" element={<RecoveryPage />} />

        </Route>

      </Routes>
    </Router>
  );
}
