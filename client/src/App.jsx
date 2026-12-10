import companies from './mocks/companies.json';
import CompanyCard from './components/CompanyCard';
import MapPage from './pages/MapPage';

export default function App() {
  return (
    <main>
      <h1>LeadRadar</h1>
      <CompanyCard company={companies[0]} />
      <MapPage />
    </main>
  );
}