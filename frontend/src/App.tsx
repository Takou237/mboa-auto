import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthModal } from './components/AuthModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { AppProvider } from './context/AppContext';
import { AccountPage } from './pages/AccountPage';
import { DetailedSearchPage } from './pages/DetailedSearchPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { SearchResultsPage } from './pages/SearchResultsPage';
import { SellVehiclePage } from './pages/SellVehiclePage';
import { VehicleDetailPage } from './pages/VehicleDetailPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col">
          <Header />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/recherche" element={<SearchResultsPage />} />
              <Route path="/recherche-detaillee" element={<DetailedSearchPage />} />
              <Route path="/vehicule/:id" element={<VehicleDetailPage />} />
              <Route path="/vendre" element={<SellVehiclePage />} />
              <Route path="/compte" element={<AccountPage />} />
              <Route path="/connexion" element={<LoginPage />} />
            </Routes>
          </main>
          <Footer />
          <AuthModal />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
