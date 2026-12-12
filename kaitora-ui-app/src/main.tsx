import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/kaitora.css';

const TitleUiLab = React.lazy(() => import('./dev/TitleUiLab'));
const showTitleLab = new URLSearchParams(window.location.search).get('lab') === 'title-ui';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {showTitleLab ? (
      <React.Suspense fallback={null}><TitleUiLab /></React.Suspense>
    ) : <App />}
  </React.StrictMode>
);
