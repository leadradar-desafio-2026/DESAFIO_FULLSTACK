import { createRoot } from 'react-dom/client';
import './styles/global.css';
import App from './App.jsx';
import ErrorBoundary from './components/errorBoundary.jsx';

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);