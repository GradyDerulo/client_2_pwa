import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Service Worker pour Vite
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // En développement, désactive le SW
    if (import.meta.env.DEV) {
      console.log('🔧 Mode développement - Service Worker désactivé');
      return;
    }
    
    // En production, active le SW
    navigator.serviceWorker.register('/service-worker.js')
      .then((registration) => {
        console.log('✅ Service Worker enregistré:', registration);
        
        // Vérifie les mises à jour
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          console.log('🔄 Nouvelle version disponible');
          
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // Demande de rechargement
              if (confirm('Nouvelle version disponible ! Recharger ?')) {
                window.location.reload();
              }
            }
          });
        });
      })
      .catch((error) => {
        console.log('❌ Erreur Service Worker:', error);
      });
  });
}

// Gestion online/offline
window.addEventListener('online', () => {
  console.log('✅ Connexion rétablie');
  // Tu peux déclencher une sync ici
});

window.addEventListener('offline', () => {
  console.log('📴 Hors ligne - Mode offline activé');
  // Tu peux afficher un message
});



ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);






