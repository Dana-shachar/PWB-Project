import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../design.css';
import './demo.css';
import { DemoPage } from './DemoMenu';

// The demo page (demo.html): the whole app with the act menu over it, saving off. The main app never loads this.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DemoPage />
  </StrictMode>,
);
