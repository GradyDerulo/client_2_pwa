          //2

// frontend/src/services/syncService.js  

import axios from 'axios';
import db from './database';

// ===============================
// CONFIG AXIOS
// ===============================
const API = axios.create({
  /* baseURL: 'http://localhost:5000/api', */
  baseURL:"https://backend-pwa-1-i1wf.onrender.com/api",
  timeout: 60000,             // timeout: 10000  // → 30000 ou 60000
});

// ===============================
// HELPERS (CLÉ PRIMAIRE DEXIE)
// ===============================
const normalizeProduct = (product) => {
  if (!product) return null;

  return {
    ...product,
    // 🔑 GARANTIE DE CLÉ PRIMAIRE
    localId: product.localId || product._id,
  };
};

const normalizeSale = (sale) => {
  if (!sale) return null;

  return {
    ...sale,
    localId: sale.localId || sale._id,
  };
};

// ===============================
// SERVICE DE SYNCHRONISATION
// ===============================
export const syncService = {

  // ===============================
  // ÉTAT CONNEXION
  // ===============================
  //Ici on dedecte la connexion de mon navigateur en permanence
  isOnline: async () => {
    try {
      const metadata = await db.syncMetadata.get('isOnline');
      return metadata?.value ?? navigator.onLine;
    } catch {
      return navigator.onLine;
    }
  },

 

// ===============================
// SYNC PRODUITS (VERSION DEXIE localId)
// ===============================
syncProducts: async () => {
  try {
    // 1️⃣ Dernier sync
    const lastSyncMeta = await db.syncMetadata.get('lastSync');
    const lastSync = lastSyncMeta?.value || new Date(0).toISOString();

    // 2️⃣ Produits en attente
    //Ici on recupere les produits depuis la bd indexedDB
    const pendingProducts = await db.products
      .where('syncStatus')
      .equals('pending')
      .toArray();


    // 3️⃣ Envoi serveur
    const response = await API.post('/products/sync', {
      products: pendingProducts,
      lastSync,
    });

    if (!response.data.success) {
      return { success: false, message: 'Erreur de synchronisation' };
    }

    
    // =====================================================
    // 4️⃣ CHANGEMENTS SERVEUR → ÉCRASEMENT PAR localId
    // =====================================================
    for (const product of response.data.serverChanges) {
      await db.products.put({
        ...product,
        localId: product.localId || product._id,
        syncStatus: 'synced',
      });
    }

    // =====================================================
    // 5️⃣ PRODUITS CRÉÉS
    // =====================================================
    for (const created of response.data.clientResults.created) {
      await db.products.put({
        ...created,
        localId: created.localId,
        syncStatus: 'synced',
      });
    }

    // =====================================================
    // 6️⃣ PRODUITS MODIFIÉS
    // =====================================================
    for (const updated of response.data.clientResults.updated) {
      await db.products.put({
        ...updated,
        localId: updated.localId || updated._id,
        syncStatus: 'synced',
      });
    }

    // =====================================================
    // 7️⃣ CONFLITS
    // =====================================================
    for (const conflict of response.data.clientResults.conflicts) {
      await db.products.update(conflict.client.localId, {
        syncStatus: 'conflict',
        conflictData: conflict,
      });
    }

    // 8️⃣ Mise à jour lastSync
    await db.syncMetadata.put({
      key: 'lastSync',
      value: response.data.timestamp,
    });

    return {
      success: true,
      message: 'Produits synchronisés',
      conflicts: response.data.clientResults.conflicts.length,
    };

  } catch (error) {
    console.error('Erreur synchronisation produits:', error);
    return { success: false, message: error.message };
  }
},


//================================================================



syncSales: async () => {
  try {
    // 1️⃣ Dernière synchro
    const lastSyncMeta = await db.syncMetadata.get('lastSync');
    const lastSync = lastSyncMeta?.value || new Date(0).toISOString();

    // 2️⃣ Ventes en attente (offline-first)
    // Donc Ici on recupere nos ventes persitées depuis indexedDB
    const pendingSales = await db.sales
      .where('syncStatus')
      .notEqual('synced')
      .toArray();

    // 3️⃣ Envoi au backend
    // Puis on les envoie vers le serveur
    const response = await API.post('/sales/sync', {
      sales: pendingSales,
      lastSync,
    });

    if (!response.data?.success) {
      return { success: false, message: 'Erreur de synchronisation ventes' };
    }

    // =====================================================
    // 4️⃣ CHANGEMENTS SERVEUR → CLIENT
    // =====================================================
    for (const sale of response.data.serverChanges) {
      if (!sale.localId) continue;

      await db.sales.put({
        ...sale,
        syncStatus: 'synced',
      });
    }

    // =====================================================
    // 5️⃣ VENTES CRÉÉES (ANTI-DUPLICATION ✅)
    // =====================================================
    for (const created of response.data.clientResults.created) {
      await db.sales.put({
        ...created,
        syncStatus: 'synced',
      });
    }

    // =====================================================
    // 6️⃣ VENTES MODIFIÉES
    // =====================================================
    for (const updated of response.data.clientResults.updated) {
      await db.sales.put({
        ...updated,
        syncStatus: 'synced',
      });
    }

    // =====================================================
    // 7️⃣ CONFLITS
    // =====================================================
    for (const conflict of response.data.clientResults.conflicts) {
      if (!conflict.localId) continue;

      await db.sales.update(conflict.localId, {
        syncStatus: 'conflict',
        conflictData: conflict,
      });
    }

    // =====================================================
    // 8️⃣ MAJ lastSync
    // =====================================================
    await db.syncMetadata.put({
      key: 'lastSync',
      value: response.data.timestamp,
    });

    return {
      success: true,
      message: 'Ventes synchronisées avec succès',
      conflicts: response.data.clientResults.conflicts.length,
    };

  } catch (error) {
    console.error('Erreur synchronisation ventes:', error);
    return { success: false, message: error.message };
  }
},

/*

🧠 Pourquoi cette version marche (en 3 points)
 ✔️ localId = clé primaire Dexie
 ✔️ put() = upsert (anti-duplication garanti)
 ✔️ même logique que syncProducts (cohérence totale) 
 
 */

//================================================================


  // ===============================
  // SYNC COMPLET
  // ===============================
  syncAll: async () => {
    if (!(await syncService.isOnline())) {
      return { success: false, message: 'Hors ligne' };
    }

    const products = await syncService.syncProducts();
    const sales = await syncService.syncSales();

    return {
      success: products.success && sales.success,
      products,
      sales,
    };
  },
};
