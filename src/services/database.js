          // 1

//  Frontend - Base de Données IndexedDB    


import Dexie from 'dexie';

// Initialisation de la base de données IndexedDB
export const db = new Dexie('VentesOfflineDB');


db.version(2).stores({
  products: 'localId, _id, name, price, quantity, syncStatus, lastModified, version',
  sales: 'localId, _id, saleNumber, totalAmount, syncStatus, lastModified, version, createdAt',
  syncQueue: '++id, type, entity, action, data, status, createdAt',
  syncMetadata: 'key',
});
//============================================================================================



// Méthodes utilitaires
export const initDatabase = async () => {
  try {
    // Vérifier si la base de données existe
    await db.open();
    console.log('Base de données IndexedDB initialisée');
    
    // Initialiser les métadonnées de synchronisation
    await db.syncMetadata.put({ key: 'lastSync', value: new Date(0).toISOString() });
    await db.syncMetadata.put({ key: 'isOnline', value: navigator.onLine });
    
    return true;
  } catch (error) {
    console.error('Erreur initialisation IndexedDB:', error);
    return false;
  }
};

//============================================================================================


// Surveiller la connexion réseau
export const initNetworkListener = () => {
  const handleOnline = async () => {
    await db.syncMetadata.put({ key: 'isOnline', value: true });
    console.log('En ligne - Synchronisation possible');
  };
  
  const handleOffline = async () => {
    await db.syncMetadata.put({ key: 'isOnline', value: false });
    console.log('Hors ligne - Mode offline activé');
  };
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
};

export default db;













//=============================================================================================


/* db.version(1).stores({
  products: '++id, _id, localId, name, price, quantity, syncStatus, lastModified, version',
  sales: '++id, _id, localId, saleNumber, totalAmount, syncStatus, lastModified, version, createdAt',
  syncQueue: '++id, type, entity, action, data, status, createdAt',
  syncMetadata: '++id, key, value',
}); */





