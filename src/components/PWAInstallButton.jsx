import { useEffect, useState } from 'react';

const PWAInstallButton = () => {
  const [showInstall, setShowInstall] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {

     console.log('🔍 PWAInstallButton monté - En attente event...');


    const handleBeforeInstallPrompt = (e) => {
      console.log('🎯 Event reçu!', e);
      e.preventDefault();
      setInstallPrompt(e);
      setShowInstall(true);
      console.log('📱 PWA installable - Bouton affiché');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    
    installPrompt.prompt();
    
    const { outcome } = await installPrompt.userChoice;
    console.log(`Utilisateur a ${outcome === 'accepted' ? 'accepté' : 'refusé'} l'installation`);
    
    setShowInstall(false);
    setInstallPrompt(null);
  };

  if (!showInstall) return null;

  return (
    <div style={styles.container}>
      <div style={styles.content}>
        <span style={styles.icon}>📱</span>
        <div style={styles.text}>
          <div style={styles.title}>Installer l'application</div>
          <div style={styles.subtitle}>Pour une meilleure expérience offline</div>
        </div>
        <button onClick={handleInstall} style={styles.installButton}>
          Installer
        </button>
        <button onClick={() => setShowInstall(false)} style={styles.closeButton}>
          ×
        </button>
      </div>

    </div>
  );
};

const styles = {
  container: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: 9999,
    maxWidth: '400px',
  },
  content: {
    background: 'white',
    borderRadius: '12px',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)',
    padding: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    border: '1px solid #e0e0e0',
  },
  icon: {
    fontSize: '24px',
  },
  text: {
    flex: 1,
  },
  title: {
    fontWeight: 'bold',
    color: '#333',
    fontSize: '14px',
  },
  subtitle: {
    color: '#666',
    fontSize: '12px',
    marginTop: '2px',
  },
  installButton: {
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '20px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'transform 0.2s',
  },
  closeButton: {
    background: 'transparent',
    border: 'none',
    fontSize: '20px',
    color: '#999',
    cursor: 'pointer',
    padding: '0 8px',
  },
};

export default PWAInstallButton;