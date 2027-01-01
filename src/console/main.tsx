import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { consoleI18nReady } from '../shared/i18n/consoleI18n';
import { leaveStaleEntries } from '../ui/hooks/leaveStaleEntries';
import { markAppStarted } from '../ui/lazy/loadChunk';
import { ConsoleApp } from './ConsoleApp';
import '../index.css';

function render() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <ConsoleApp />
      </BrowserRouter>
    </StrictMode>
  );
  markAppStarted();
}
// Quem usa inglês ou francês espera o idioma chegar; se não chegar, o console abre em português.
void Promise.allSettled([consoleI18nReady, leaveStaleEntries()]).then(render);
