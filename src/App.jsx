import React, { useState, useEffect } from 'react';
import { initDatabase, initNetworkListener } from './services/database';
import { syncService } from './services/syncService';
import { productService } from './services/productService';
import { saleService } from './services/saleService';
import 'bootstrap/dist/css/bootstrap.min.css';
/* import PWAInstallButton from './components/PWAInstallButton'; */

//  reduceStock

function App() {
   const [showButton, setShowButton] = useState(true);

   const [inutile, setInutile] = useState(true);



  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [isOnline, setIsOnline] = useState(true);
  const [stats, setStats] = useState(null);
  const [newProduct, setNewProduct] = useState({
    name: '',
    price: '',
    quantity: '',
    /*  sku: '',   En attendant on desactive sku*/
  });


  const [newSale, setNewSale] = useState({
    items: [],
    customerName: '',
    customerPhone: '',
    paymentMethod: 'cash',
  });


  //   1️⃣ Ajouter l’état pour le produit en édition et le modal
  const [editingProduct, setEditingProduct] = useState(null); // produit en cours de modification
  const [editForm, setEditForm] = useState({
    name: '',
    price: '',
    quantity: '',
  });


//--------------------------------- PWA add -------------------------------

  // Ajoute en haut du composant App
const [deferredPrompt, setDeferredPrompt] = useState(null);
const [isInstallable, setIsInstallable] = useState(false);

// Ajoute cet effet après les autres useEffect
useEffect(() => {
  // Écouter l'événement beforeinstallprompt
  const handleBeforeInstallPrompt = (e) => {
    // Empêcher l'affichage automatique
    e.preventDefault();
    // Stocker l'événement pour l'utiliser plus tard
    setDeferredPrompt(e);
    // Afficher le bouton d'installation
    setIsInstallable(true);
    
    console.log('✅ PWA installable - Afficher le bouton d\'installation');
  };

  // Vérifier si l'app est déjà installée
  const checkIfInstalled = () => {
    if (window.matchMedia('(display-mode: standalone)').matches) {
      console.log('📱 App déjà installée');
      setIsInstallable(false);
    }
  };

  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  checkIfInstalled();

  return () => {
    window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  };
}, []);


const handleInstallClick = async () => {
  if (!deferredPrompt) return;
  
  // Afficher la boîte de dialogue d'installation
  deferredPrompt.prompt();
  
  // Attendre que l'utilisateur réponde
  const { outcome } = await deferredPrompt.userChoice;
  
  console.log(`Résultat installation: ${outcome}`);
  
  // Réinitialiser
  setDeferredPrompt(null);
  setIsInstallable(false);
};
//--------------------------------- FIN PWA add -------------------------------











  /* 2️⃣ Fonction pour ouvrir le modal d’édition */
  function openEditModal(product) {
    setEditingProduct(product);
    setEditForm({
      name: product.name,
      price: product.price,
      quantity: product.quantity,
    });
  };

  /* 3️⃣ Fonction pour sauvegarder les modifications */
  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    const updates = {
      name: editForm.name,
      price: parseFloat(editForm.price),
      quantity: parseInt(editForm.quantity),
    };

    /* const result = await productService.updateProduct(editingProduct.id, updates); */
    const result = await productService.updateProduct(editingProduct.localId, updates);

    if (result.success) {
      /*  console.log('RESULTAT update: ', result.data ); */
      alert('Produit mis à jour');
      setEditingProduct(null); // fermer modal
      await loadData(); // recharger la liste
    } else {
      alert(`Erreur: ${result.message}`);
    }
  };






  // Initialisation
  useEffect(() => {
    const initializeApp = async () => {
      try {
        await initDatabase();
        initNetworkListener();

        // Charger les données initiales
        await loadData();

        // Vérifier l'état réseau
        const online = await syncService.isOnline();
        setIsOnline(online);

        // Synchroniser si en ligne
        if (online) {
          await syncService.syncAll();
          await loadData();
        }

        // Surveiller les changements réseau
        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
      } catch (error) {
        console.error('Erreur initialisation:', error);
      }
    };

    initializeApp();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  //-----------------------------------------------------------------------------------

  const handleOnline = async () => {
    setIsOnline(true);
    await syncService.syncAll();
    await loadData();
  };
  //-----------------------------------------------------------------------------------

  const handleOffline = () => {
    setIsOnline(false);
  };
  //-----------------------------------------------------------------------------------


  const loadData = async () => {
    const productsResult = await productService.getProducts();
    const salesResult = await saleService.getSales();
    const statsResult = await saleService.getStatistics();

    if (productsResult.success) setProducts(productsResult.data);
    if (salesResult.success) setSales(salesResult.data);
    if (statsResult.success) setStats(statsResult.data);
  };

  //-----------------------------------------------------------------------------------


  const handleCreateProduct = async (e) => {
    e.preventDefault();

    const productData = {
      name: newProduct.name,
      price: parseFloat(newProduct.price),
      quantity: parseInt(newProduct.quantity),
      /*   sku: newProduct.sku, */
    };

    const result = await productService.createProduct(productData);

    if (result.success) {
      alert(`Produit créé: ${result.message}`);
      /* console.log(result.data); */
      /*  setNewProduct({ name: '', price: '', quantity: '', sku: '' }); */
      setNewProduct({ name: '', price: '', quantity: '' });
      /* console.log("result : ", result);
      console.log("productData : ", productData); */
      await loadData();
    } else {
      alert(`Erreur: ${result.message}`);
    }
  };

  //-----------------------------------------------------------------------------------
  // key

  const handleCreateSale = async () => {
    if (newSale.items.length === 0) {
      alert('Ajoutez des produits à la vente');
      return;
    }

    // ✅ ICI (OBLIGATOIRE)
    //on le crée ici vu que le backend ne le calcule pas
    //alors le frontend doit le faire
    const totalAmount = newSale.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const saleData = {
      items: newSale.items,
      customerName: newSale.customerName || null,
      customerPhone: newSale.customerPhone || null,
      paymentMethod: newSale.paymentMethod,
      totalAmount,                 // 🔥 indispensable
      createdAt: new Date().toISOString(), // 🔥 indispensable
    };


    //on lance cette fonction pour creer la vente
    /*  const result = await saleService.createSale(newSale); */
    const result = await saleService.createSale(saleData);

    if (result.success) {
      alert(`Vente créée: ${result.message}`);
      setNewSale({
        items: [],
        customerName: '',
        customerPhone: '',
        paymentMethod: 'cash',
      });
      await loadData();
    } else {
      alert(`Erreur: ${result.message}`);
    }
  };

  //______________________________________________________________________________________


  //______________________________________________________________________________________
  const handleSync = async () => {
    const result = await syncService.syncAll();
    alert(result.message);
    await loadData();
  };
  //______________________________________________________________________________________

  const addToSale = (product) => {
    const existingItem = newSale.items.find(item => item.productId === product.id);

    if (existingItem) {
      setNewSale(prev => ({
        ...prev,
        items: prev.items.map(item =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ),
      }));
    } else {
      setNewSale(prev => ({
        ...prev,
        items: [
          ...prev.items,
          {
            productId: product.id,
            productLocalId: product.localId,
            name: product.name,
            price: product.price,
            quantity: 1,
            total: product.price,
          },
        ],
      }));
    }
  };


  //______________________________________________________________________________________
  //______________________________________________________________________________________
  //______________________________________________________________________________________
  //______________________________________________________________________________________
                            /* BOUTON INSTALLATION */

const handleInstall = () => {
    alert("📱 Pour installer l'app :\n\nChrome → Menu ⋮ → 'Installer Gestion de Ventes'");
    setShowButton(false);
  };

  //______________________________________________________________________________________
  //______________________________________________________________________________________
  //______________________________________________________________________________________
  //______________________________________________________________________________________

const styles = {
  installButton: {
    position: 'fixed', bottom: '20px', right: '20px',
    background: '#667eea', color: 'white', padding: '12px 24px',
    borderRadius: '25px', cursor: 'pointer', zIndex: 9999,
    display: 'flex', alignItems: 'center', gap: '10px'
  }
};

  return (
    <div className="container mt-4">

      {/* HEADER */}

    
          {isInstallable && (
            <div className="row mb-3">
              <div className="col-12">
                <div className="alert alert-info d-flex justify-content-between align-items-center">
                  <div>
                    <strong>📱 Installer l'application</strong>
                    <p className="mb-0">Pour une meilleure expérience, installez l'application</p>
                  </div>
                  <button 
                    className="btn btn-primary"
                    onClick={handleInstallClick}
                  >
                    <i className="bi bi-download me-2"></i>
                    Installer l'App
                  </button>
                </div>
              </div>
            </div>
          )}

      
      <button>BTN + </button>


      <div className="row">
        <div className="col-12">
          <div className={`alert ${isOnline ? 'alert-success' : 'alert-warning'}`}>
            <h4 className="alert-heading">
              {isOnline ? '🟢 En ligne' : '🔴 Hors ligne'}
            </h4>
            <p>
              {isOnline
                ? 'Synchronisation automatique activée'
                : 'Mode hors ligne - Les données seront synchronisées lors du retour en ligne'}
            </p>
          </div>
        </div>
      </div>




      {/*   TABLEAU STATISTIQUE   */}
      <div className="row mb-4" >
        <div className="col-12">
          <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h3>📊 Statistiques</h3>
              <button
                className="btn btn-primary"
                onClick={handleSync}
                disabled={!isOnline}
              >
                🔄 Synchroniser
              </button>
            </div>
            <div className="card-body">
              {stats && (
                <div className="row">
                  <div className="col-md-3">
                    <div className="card text-white bg-info mb-3">
                      <div className="card-body">
                        <h5 className="card-title">Produits</h5>
                        <p className="card-text display-6">{stats.totalProducts}</p>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="card text-white bg-success mb-3">
                      <div className="card-body">
                        <h5 className="card-title">Ventes totales</h5>
                        <p className="card-text display-6">{stats.totalSales}</p>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="card text-white bg-warning mb-3">
                      <div className="card-body">
                        <h5 className="card-title">À synchroniser</h5>
                        <p className="card-text display-6">{stats.pendingSync}</p>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="card text-white bg-secondary mb-3">
                      <div className="card-body">
                        <h5 className="card-title">Chiffre d'affaires</h5>
                        <p className="card-text display-6">{stats.totalRevenue.toFixed(2)} €</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/*   INTERFACE CREATION PRODUIT & VENTE   */}
      <div className="row" >
        <div className="col-md-4">
          <div className="card mb-4">
            <div className="card-header">
              <h4>➕ Nouveau Produit</h4>
            </div>
            <div className="card-body">
              <form onSubmit={handleCreateProduct}>
                <div className="mb-3">
                  <label className="form-label">Nom</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                    required
                  />
                </div>
                <div className="row mb-3">
                  <div className="col">
                    <label className="form-label">Prix (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={newProduct.price}
                      onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col">
                    <label className="form-label">Quantité</label>
                    <input
                      type="number"
                      className="form-control"
                      value={newProduct.quantity}
                      onChange={(e) => setNewProduct({ ...newProduct, quantity: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/*  <div className="mb-3">
                  <label className="form-label">SKU (optionnel)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newProduct.sku}
                    onChange={(e) => setNewProduct({...newProduct, sku: e.target.value})}
                  />
                </div> */}


                <button type="submit" className="btn btn-success w-100">
                  Créer Produit
                </button>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h4>📦 Produits ({products.length})</h4>
            </div>
            <div className="card-body" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {products.map(product => (
                <div key={product.localId} className="card mb-2">
                  <div className="card-body">
                    <h6 className="card-title">{product.name}</h6>
                    <p className="card-text mb-1">
                      Prix: {product.price} € | Stock: {product.quantity}
                    </p>
                    <small className={`badge ${product.syncStatus === 'synced' ? 'bg-success' : 'bg-warning'}`}>
                      {product.syncStatus === 'synced' ? 'Synchronisé' : 'À synchroniser'}
                    </small>
                    <button
                      className="btn btn-sm btn-primary mt-2"
                      onClick={() => addToSale(product)}
                      disabled={product.quantity === 0}
                    >
                      Ajouter à la vente
                    </button>

                    <button
                      className="btn btn-sm btn-warning mt-2 ms-2"
                      onClick={() => openEditModal(product)}
                    >
                      Modifier
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>


        <div className="col-md-8">
          <div className="card mb-4">
            <div className="card-header">
              <h4>🛒 Nouvelle Vente</h4>
            </div>
            <div className="card-body">
              <div className="row mb-3">
                <div className="col">
                  <label className="form-label">Nom du client</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newSale.customerName}
                    onChange={(e) => setNewSale({ ...newSale, customerName: e.target.value })}
                  />
                </div>
                <div className="col">
                  <label className="form-label">Téléphone</label>
                  <input
                    type="text"
                    className="form-control"
                    value={newSale.customerPhone}
                    onChange={(e) => setNewSale({ ...newSale, customerPhone: e.target.value })}
                  />
                </div>
                <div className="col">
                  <label className="form-label">Moyen de paiement</label>
                  <select
                    className="form-select"
                    value={newSale.paymentMethod}
                    onChange={(e) => setNewSale({ ...newSale, paymentMethod: e.target.value })}
                  >
                    <option value="cash">Espèces</option>
                    <option value="card">Carte</option>
                    <option value="mobile">Mobile</option>
                  </select>
                </div>
              </div>

              <h5>Produits dans la vente:</h5>
              {newSale.items.length === 0 ? (
                <p className="text-muted">Aucun produit ajouté</p>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th>Prix unitaire</th>
                      <th>Quantité</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>

                    {newSale.items.map((item, index) => {
                      /*  console.log('Selection product :', item); */
                      return (
                        <tr key={index}>
                          <td>{item.name}</td>
                          <td>{item.price} €</td>
                          <td>{item.quantity}</td>
                          <td>{(item.price * item.quantity).toFixed(2)} €</td>
                        </tr>
                      );
                    })}

                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan="3" className="text-end"><strong>Total:</strong></td>
                      <td>
                        <strong>
                          {newSale.items.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)} €
                        </strong>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              )}

              <button
                className="btn btn-success w-100"
                onClick={handleCreateSale}
                disabled={newSale.items.length === 0}
              >
                Enregistrer la vente
              </button>
            </div>
          </div>




          <div className="card">
            <div className="card-header">
              <h4>📋 Historique des Ventes ({sales.length})</h4>
            </div>
            <div className="card-body" style={{ maxHeight: '400px', overflowY: 'auto' }}>

              {sales.map(sale => {
                /*   console.log('SALE:', sale);  */// 👈 ICI

                return (
                  <div key={sale.localId} className="card mb-2">
                    <div className="card-body">
                      <div className="d-flex justify-content-between">
                        <h6 className="card-title">Vente {sale.saleNumber}</h6>
                        <span className={`badge ${sale.syncStatus === 'synced' ? 'bg-success' : 'bg-warning'}`}>
                          {sale.syncStatus === 'synced' ? 'Synchronisé' : 'À synchroniser'}
                        </span>
                      </div>

                      <p className="card-text mb-1">
                        Client: {sale.customerName || 'Non spécifié'} |
                        Total: {sale.totalAmount} € |
                        Paiement: {sale.paymentMethod}
                      </p>

                      <small className="text-muted">
                        {new Date(sale.createdAt).toLocaleString()}
                      </small>
                    </div>
                  </div>
                );
              })}



            </div>
          </div>
        </div>
      </div>




      {/*  Footer  */}
      <footer className="mt-4 text-center text-muted">
        <p>
          Architecture Offline-First avec Double Synchronisation -
          {isOnline ? ' Mode en ligne' : ' Mode hors ligne'}
        </p>
      </footer>



      {editingProduct && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <form onSubmit={handleUpdateProduct}>
                <div className="modal-header">
                  <h5 className="modal-title">Modifier Produit</h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setEditingProduct(null)}
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Nom</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Prix (€)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      value={editForm.price}
                      onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Quantité</label>
                    <input
                      type="number"
                      className="form-control"
                      value={editForm.quantity}
                      onChange={(e) => setEditForm({ ...editForm, quantity: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditingProduct(null)}
                  >
                    Annuler
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Enregistrer
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}




    </div>






  );
}

export default App;











/* saleData = les données complètes de la vente
Il est envoyé au service

Le service :

l’enregistre dans IndexedDB
le met en syncStatus: pending
l’envoie au backend lors de la synchro
👉 Tu ne l’utilises nulle part ailleurs.
Il sert juste de payload propre et complet pour créer la vente. */