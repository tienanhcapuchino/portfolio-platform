import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { readRuntimeConfig } from './lib/config';
import './styles.css';
import '@portfolio/flow-sim/flow.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('The page has no #root element.');
}

createRoot(container).render(
  <StrictMode>
    <BrowserRouter>
      <App config={readRuntimeConfig()} />
    </BrowserRouter>
  </StrictMode>,
);
