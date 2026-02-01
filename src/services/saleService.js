            // 3 b

/* 10. Frontend - Service des Ventes
frontend/src/services/saleService.js */   

// Ici on fait que du push, donc on envoie les data vers le serveur lors de la synchronisation
// client ---> push   : c'est ce qu'on appel la synchronisation montante (ON NE FAIT QUE CA)


import db from './database';
import { syncService } from './syncService';
import { productService } from './productService';

// Générer un ID local unique
const generateLocalId = () => {
  return `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

//===================================================================================

// Service des ventes
export const saleService = {
  // Créer une vente (offline-first)
  createSale: async (saleData) => {
    try {
      // Vérifier les stocks localement d'abord
      for (const item of saleData.items) {
       /*  const product = await db.products.get(item.productId); */
        const product = await db.products.get(item.productLocalId);
        
        if (!product) {
          return { 
            success: false, 
            message: `Produit ${item.productId} non trouvé` 
          };
        }
        
        if (product.quantity < item.quantity) {
          return { 
            success: false, 
            message: `Stock insuffisant pour ${product.name}` 
          };
        }
      }
      
      // Réduire les stocks localement
      for (const item of saleData.items) {
        await productService.reduceStock(item.productLocalId, item.quantity);
        /*  await productService.reduceStock(item.productId, item.quantity); */

      }
      
      const localId = generateLocalId();
      const sale = {
        ...saleData,
        localId,
        saleNumber: `LOCAL-${Date.now()}`,
        syncStatus: 'pending',
        lastModified: new Date().toISOString(),
        version: 1,
        createdAt: new Date().toISOString(),
      };
      
      // Ajouter localement
      const id = await db.sales.add(sale);
      
      // Tenter la synchronisation
      const isOnline = await syncService.isOnline();
      if (isOnline) {
        await syncService.syncSales();
      }
      
      return {
        success: true,
        data: { ...sale, id },
        message: 'Vente enregistrée localement',
        requiresSync: !isOnline,
      };
    } catch (error) {
      console.error('Erreur création vente:', error);
      return { success: false, message: error.message };
    }
  },

  // ---------------------------------------------------------------
  
  // Récupérer toutes les ventes
  getSales: async () => {
    try {
      const sales = await db.sales.toArray();
      return {
        success: true,
        data: sales,
        count: sales.length,
      };
    } catch (error) {
      console.error('Erreur récupération ventes:', error);
      return { success: false, message: error.message };
    }
  },
  
  // ---------------------------------------------------------------


  // Synchroniser les ventes
  syncSales: async () => {
    try {
      const result = await syncService.syncSales();
      
      if (result.success) {
        const sales = await db.sales.toArray();
        return {
          success: true,
          data: sales,
          message: result.message,
        };
      }
      
      return result;
    } catch (error) {
      console.error('Erreur synchronisation ventes:', error);
      return { success: false, message: error.message };
    }
  },
  
  // ---------------------------------------------------------------

  // Obtenir les statistiques depuis indexedDB
  getStatistics: async () => {
    try {
      const sales = await db.sales.toArray();
      const products = await db.products.toArray();
      
      const totalSales = sales.length;
      const totalRevenue = sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
      const pendingSync = sales.filter(s => s.syncStatus !== 'synced').length;
      const totalProducts = products.length;
      
      return {
        success: true,
        data: {
          totalSales,
          totalRevenue,
          pendingSync,
          totalProducts,
          online: await syncService.isOnline(),
        },
      };
    } catch (error) {
      console.error('Erreur statistiques:', error);
      return { success: false, message: error.message };
    }
  },
};