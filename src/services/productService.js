              //3 a

//  Frontend - Service des Produits
// frontend/src/services/productService.js 

// Ici on fait du push et du pull , Cad on envoie les données vers le serveur et on reçoit les données
// venant du serveur
// client ---> push   : c'est ce qu'on appel la synchronisation montante 
// push ---> client   : c'est ce qu'on appel la synchronisation descendante 


import db from './database';
import { syncService } from './syncService';

// Générer un ID local unique
const generateLocalId = () => {
  return `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};



// Service des produits
export const productService = {
  // Créer un produit (local d'abord)
  createProduct: async (productData) => {
    try {
      const localId = generateLocalId();
      const product = {
        ...productData,
        localId,
        syncStatus: 'pending',
        lastModified: new Date().toISOString(),
        version: 1,
      };
      
      // Ajouter localement
      const id = await db.products.add(product);
      
      // Tenter la synchronisation immédiate
      const isOnline = await syncService.isOnline();
      if (isOnline) {
        await syncService.syncProducts();
      }
      
      return {
        success: true,
        data: { ...product, id },
        message: 'Produit créé localement',
        requiresSync: !isOnline,
      };
    } catch (error) {
      console.error('Erreur création produit:', error);
      return { success: false, message: error.message };
    }
  },

//_____________________________________________________________________________

  
  // Récupérer tous les produits (local d'abord)
  getProducts: async () => {
    try {
      const products = await db.products.toArray();
      return {
        success: true,
        data: products,
        count: products.length,
      };
    } catch (error) {
      console.error('Erreur récupération produits:', error);
      return { success: false, message: error.message };
    }
  },
  
//_____________________________________________________________________________



updateProduct: async (productId, updates) => {
  try {
    const product = await db.products.get(productId);
    
    if (!product) {
      return { success: false, message: 'Produit non trouvé' };
    }
    
    const updatedProduct = {
      ...product,
      ...updates,
      syncStatus: 'pending',
      lastModified: new Date().toISOString(),
      // ⭐⭐ CORRECTION : version reste inchangée !!
      version: product.version,  // Pas de +1 !
    };
    
    await db.products.update(productId, updatedProduct);
    
    const isOnline = await syncService.isOnline();
    if (isOnline) {
      await syncService.syncProducts();
    }
    
    return {
      success: true,
      data: updatedProduct,
      message: 'Produit mis à jour',
      requiresSync: !isOnline,
    };
  } catch (error) {
    console.error('Erreur mise à jour produit:', error);
    return { success: false, message: error.message };
  }
},
//______________________________________________________
  
  // Réduire le stock
  reduceStock: async (productId, quantity) => {
    try {
      const product = await db.products.get(productId);
      
      if (!product) {
        return { success: false, message: 'Produit non trouvé' };
      }
      
      if (product.quantity < quantity) {
        return { success: false, message: 'Stock insuffisant' };
      }
      
      return await productService.updateProduct(productId, {
        quantity: product.quantity - quantity,
      });
    } catch (error) {
      console.error('Erreur réduction stock:', error);
      return { success: false, message: error.message };
    }
  },
  
//_____________________________________________________________________________



  // Forcer la synchronisation depuis le serveur
  forceSyncFromServer: async () => {
    try {
      const result = await syncService.syncProducts();
      
      if (result.success) {
        const products = await db.products.toArray();
        return {
          success: true,
          data: products,
          message: result.message,
        };
      }
      
      return result;
    } catch (error) {
      console.error('Erreur synchronisation forcée:', error);
      return { success: false, message: error.message };
    }
  },
};



// 1. Premier démarrage de l'app :
//    → Télécharge TOUS les produits depuis le serveur
//    → Prépare l'app pour fonctionner offline

// 2. Après une longue période offline :
//    → Récupère les modifications manquées
//    → Met à jour les données locales

// 3. Réparation de données corrompues :
//    → Remplace IndexedDB par les données serveur

// Exemple concret :

// Tu voyages, pas d'internet pendant 1 semaine
// À ton retour :
/* forceSyncFromServer();
 */
// Résultat :
// - Nouveaux produits créés par tes collègues
// - Modifications de prix
// - Tout est téléchargé dans ton IndexedDB



/* Différence avec sync normal :
sync() : "Envoie MES modifications AU serveur"

forceSyncFromServer() : "Télécharge LES modifications DU serveur"

C'est comme Git :
git push = sync()
git pull = forceSyncFromServer() */