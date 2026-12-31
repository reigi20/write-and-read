/**
 * FILE: App.tsx - the navigation map. The Navbar is outside <Routes>, so it shows on every page.
 * <Routes> picks ONE <Route> by matching the URL; `:workId` and `:number` are blanks the URL fills in
 * (read them with useParams()).
 */
import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import WorkDetail from './pages/WorkDetail';
import ChapterReader from './pages/ChapterReader';
import Dashboard from './pages/Dashboard';
import NewWork from './pages/NewWork';
import ManageWork from './pages/ManageWork';
import ChapterEditor from './pages/ChapterEditor';
import CheckoutSuccess from './pages/CheckoutSuccess';
import CheckoutCancel from './pages/CheckoutCancel';
import Library from './pages/Library';
import Profile from './pages/Profile';
import NotificationsPage from './pages/Notifications';  
import NotFound from './pages/NotFound';
import EditProfile from './pages/EditProfile';

// Route table = the navigation map.
export default function App() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/works/:workId" element={<WorkDetail />} />
          <Route path="/works/:workId/chapters/:number" element={<ChapterReader/>} />
          <Route path="/u/:username" element={< Profile />} />

          <Route element={<ProtectedRoute />}> 
            <Route path="/library" element={< Library />} />
            <Route path="/dashboard" element={<Dashboard/>} />
            <Route path="/dashboard/works/new" element={< NewWork />} />
            <Route path="/dashboard/works/:workId" element={< ManageWork/> } />
            <Route path="/dashboard/works/:workId/chapters/new" element={<ChapterEditor />} />
            <Route path="/dashboard/works/:workId/chapters/:number/edit" element={<ChapterEditor />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/checkout/success" element={<CheckoutSuccess />} />
            <Route path="/checkout/cancel" element={< CheckoutCancel />} />
            <Route path="/settings/profile" element={<EditProfile />} />
          </Route>
          
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}
