import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { readRuntimeConfig } from './lib/config';
import './styles.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('The page has no #root element.');
}

createRoot(container).render(
  <StrictMode>
    <App config={readRuntimeConfig()} />
  </StrictMode>,
);
