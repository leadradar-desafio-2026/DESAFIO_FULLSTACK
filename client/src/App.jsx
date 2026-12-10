import companies from './mocks/companies.json'; 
import CompanyCard from './components/CompanyCard'; 

export default function App() { 
  return ( 
    <main> 
      <h1>LeadRadar</h1> 
      <CompanyCard company={companies[0]} /> 
    </main> 
  ); 
}