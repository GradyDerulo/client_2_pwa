// Frontend - Service de Synchronisation
// frontend/src/services/syncService.js

import axios from 'axios';
import db from './database';


//   put

// Configuration d'Axios
const API = axios.create({
 /*  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api', */
  baseURL: 'http://localhost:5000/api',
  timeout: 10000,
});

// Service de synchronisation
export const syncService = {
  // Vérifier la connexion
  isOnline: async () => {
    try {
      const metadata = await db.syncMetadata.get('isOnline');
      return metadata?.value || navigator.onLine;
    } catch (error) {
      return navigator.onLine;
    }
  },
  
  // Synchroniser les produits
  syncProducts: async () => {
    try {
      // Récupérer la date de dernière synchronisation
      const lastSyncMeta = await db.syncMetadata.get('lastSync');
      const lastSync = lastSyncMeta?.value || new Date(0).toISOString();
      
      // Récupérer les produits locaux non synchronisés
      const pendingProducts = await db.products
        .where('syncStatus')
        .notEqual('synced')
        .toArray();
      
      const response = await API.post('/products/sync', {
        products: pendingProducts,
        lastSync,
      });
      
      if (response.data.success) {
        // Mettre à jour les produits avec les changements du serveur
        for (const product of response.data.serverChanges) {
          await db.products.put(product);
        }
        
        // Mettre à jour les produits locaux synchronisés
        for (const created of response.data.clientResults.created) {
          await db.products.update(
            { localId: created.localId },
            { ...created, syncStatus: 'synced' }
          );
        }
        
        for (const updated of response.data.clientResults.updated) {
          await db.products.update(
            { _id: updated._id },
            { ...updated, syncStatus: 'synced' }
          );
        }
        
        // Gérer les conflits
        for (const conflict of response.data.clientResults.conflicts) {
          await db.products.update(
            { _id: conflict.client._id },
            { syncStatus: 'conflict', conflictData: conflict }
          );
        }
        
        // Mettre à jour la date de dernière synchronisation
        await db.syncMetadata.put({
          key: 'lastSync',
          value: response.data.timestamp,
        });
        
        return {
          success: true,
          message: 'Produits synchronisés',
          conflicts: response.data.clientResults.conflicts.length,
        };
      }
      
      return { success: false, message: 'Erreur de synchronisation' };
    } catch (error) {
      console.error('Erreur synchronisation produits:', error);
      return { 
        success: false, 
        message: 'Erreur réseau', 
        error: error.message 
      };
    }
  },
  

  
  // Synchroniser les ventes
  syncSales: async () => {
    try {
      const lastSyncMeta = await db.syncMetadata.get('lastSync');
      const lastSync = lastSyncMeta?.value || new Date(0).toISOString();
      
      const pendingSales = await db.sales
        .where('syncStatus')
        .notEqual('synced')
        .toArray();
      
      const response = await API.post('/sales/sync', {
        sales: pendingSales,
        lastSync,
      });
      
      if (response.data.success) {
        // Traiter les réponses du serveur
        for (const sale of response.data.serverChanges) {
          await db.sales.put(sale);
        }
        
        for (const created of response.data.clientResults.created) {
          await db.sales.update(
            { localId: created.localId },
            { ...created, syncStatus: 'synced' }
          );
        }
        
        for (const updated of response.data.clientResults.updated) {
          await db.sales.update(
            { _id: updated._id },
            { ...updated, syncStatus: 'synced' }
          );
        }
        
        await db.syncMetadata.put({
          key: 'lastSync',
          value: response.data.timestamp,
        });
        
        return {
          success: true,
          message: 'Ventes synchronisées',
          conflicts: response.data.clientResults.conflicts.length,
        };
      }
      
      return { success: false, message: 'Erreur de synchronisation' };
    } catch (error) {
      console.error('Erreur synchronisation ventes:', error);
      return { 
        success: false, 
        message: 'Erreur réseau', 
        error: error.message 
      };
    }
  },
  
  // Synchronisation complète
  syncAll: async () => {
    const isOnline = await syncService.isOnline();
    
    if (!isOnline) {
      return { success: false, message: 'Hors ligne' };
    }
    
    try {
      const productsResult = await syncService.syncProducts();
      const salesResult = await syncService.syncSales();
      
      return {
        success: productsResult.success && salesResult.success,
        products: productsResult,
        sales: salesResult,
        message: 'Synchronisation complète effectuée',
      };
    } catch (error) {
      console.error('Erreur synchronisation complète:', error);
      return { success: false, message: error.message };
    }
  },
  
  // Ajouter à la file d'attente de synchronisation
  addToSyncQueue: async (type, entity, action, data) => {
    try {
      await db.syncQueue.add({
        type,
        entity,
        action,
        data,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      
      // Tenter une synchronisation immédiate
      await syncService.processSyncQueue();
      
      return { success: true, message: 'Ajouté à la file d\'attente' };
    } catch (error) {
      console.error('Erreur ajout file d\'attente:', error);
      return { success: false, message: error.message };
    }
  },
  
  // Traiter la file d'attente
  processSyncQueue: async () => {
    const isOnline = await syncService.isOnline();
    
    if (!isOnline) {
      return { success: false, message: 'Hors ligne' };
    }
    
    try {
      const pendingItems = await db.syncQueue
        .where('status')
        .equals('pending')
        .toArray();
      
      for (const item of pendingItems) {
        try {
          let response;
          
          switch (item.entity) {
            case 'product':
              response = await API.post('/products', item.data);
              break;
            case 'sale':
              response = await API.post('/sales', item.data);
              break;
            default:
              continue;
          }
          
          if (response.data.success) {
            await db.syncQueue.update(item.id, { status: 'synced' });
          }
        } catch (error) {
          console.error(`Erreur traitement ${item.entity}:`, error);
          await db.syncQueue.update(item.id, { status: 'failed' });
        }
      }
      
      return { success: true, processed: pendingItems.length };
    } catch (error) {
      console.error('Erreur traitement file d\'attente:', error);
      return { success: false, message: error.message };
    }
  },
};