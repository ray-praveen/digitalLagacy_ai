import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ClerkAuthProvider } from './context/ClerkAuthContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ClerkAuthProvider>
    <App />
  </ClerkAuthProvider>,
);
