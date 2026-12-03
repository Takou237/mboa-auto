import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthModal } from './components/AuthModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { AppProvider } from './context/AppContext';

const HomePage = lazy(() => import('./pages/HomePage').then((m) => ({ default: m.HomePage })));
const SearchResultsPage = lazy(() => import('./pages/SearchResultsPage').then((m) => ({ default: m.SearchResultsPage })));
const DetailedSearchPage = lazy(() => import('./pages/DetailedSearchPage').then((m) => ({ default: m.DetailedSearchPage })));
const VehicleDetailPage = lazy(() => import('./pages/VehicleDetailPage').then((m) => ({ default: m.VehicleDetailPage })));
const SellVehiclePage = lazy(() => import('./pages/SellVehiclePage').then((m) => ({ default: m.SellVehiclePage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then((m) => ({ default: m.AccountPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const GaragesPage = lazy(() => import('./pages/GaragesPage').then((m) => ({ default: m.GaragesPage })));

function ClientLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Suspense fallback={<div className="py-16 text-center text-sm text-[#9CA3AF]">Chargement...</div>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/recherche" element={<SearchResultsPage />} />
            <Route path="/recherche-detaillee" element={<DetailedSearchPage />} />
            <Route path="/vehicule/:id" element={<VehicleDetailPage />} />
            <Route path="/vendre" element={<SellVehiclePage />} />
            <Route path="/garages" element={<GaragesPage />} />
            <Route path="/compte" element={<AccountPage />} />
            <Route path="/connexion" element={<LoginPage />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#0D0E12] text-sm text-[#9CA3AF]">Chargement...</div>}>
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
            <Route path="/*" element={<ClientLayout />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppProvider>
  );
}
