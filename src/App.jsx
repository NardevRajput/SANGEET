import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { useAuth } from "./context/Auth";
import Home from "./pages/Home";
import Search from "./pages/Search";
import Library from "./pages/Library";
import Collection from "./pages/Collection";
import Detail from "./pages/Detail";
import TrackListPage from "./pages/TrackListPage";
import Profile from "./pages/Profile";
import { Login, Signup, ForgotPassword } from "./pages/Auth";
import NotFound from "./pages/NotFound";
import BrandLoader from "./components/BrandLoader";

function Guard({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <BrandLoader label="Getting your music ready..." />;
  }

  return user ? children : <Navigate to="/login" replace />;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <BrandLoader label="Getting your music ready..." />;
  }

  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Login />
          </PublicOnly>
        }
      />

      <Route
        path="/signup"
        element={
          <PublicOnly>
            <Signup />
          </PublicOnly>
        }
      />

      <Route
        path="/forgot-password"
        element={
          <PublicOnly>
            <ForgotPassword />
          </PublicOnly>
        }
      />

      <Route
        element={
          <Guard>
            <Layout />
          </Guard>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<Search />} />
        <Route path="/library" element={<Library />} />
        <Route path="/playlists" element={<Collection kind="playlists" />} />
        <Route path="/playlists/:id" element={<Detail kind="playlist" />} />
        <Route path="/artists" element={<Collection kind="artists" />} />
        <Route path="/artists/:id" element={<Detail kind="artist" />} />
        <Route path="/albums" element={<Collection kind="albums" />} />
        <Route path="/albums/:id" element={<Detail kind="album" />} />
        <Route path="/genres" element={<Collection kind="genres" />} />
        <Route path="/liked-songs" element={<TrackListPage kind="liked" />} />
        <Route path="/downloads" element={<TrackListPage kind="downloads" />} />
        <Route
          path="/recently-played"
          element={<TrackListPage kind="recent" />}
        />
        <Route path="/profile" element={<Profile />} />
        <Route path="/404" element={<NotFound />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
