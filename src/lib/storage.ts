/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Product, DailyLogEntry, Sale } from '../types';
import { db, auth } from './firebase';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  query, 
  where,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';

const STORAGE_KEYS = {
  PRODUCTS: 'sharui_products',
  LOGS: 'sharui_logs',
  SALES: 'sharui_sales',
};

// Error handling helper as per skill instructions
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const StorageService = {
  // Syncing logic
  syncAll: async (userId: string) => {
    try {
      // Get current local items (could be offline creations that don't have ownerId yet)
      const localProducts = StorageService.getProducts();
      const localSales = StorageService.getSales();
      const localLogs = StorageService.getLogs();

      // Pull from Cloud
      const productSnap = await getDocs(query(collection(db, 'products'), where('ownerId', '==', userId)));
      const cloudProducts = productSnap.docs.map(d => ({ ...d.data(), id: d.id } as Product));

      const salesSnap = await getDocs(query(collection(db, 'sales'), where('ownerId', '==', userId)));
      const cloudSales = salesSnap.docs.map(d => ({ ...d.data(), id: d.id } as Sale));

      const logsSnap = await getDocs(query(collection(db, 'accounting'), where('ownerId', '==', userId)));
      const cloudLogs = logsSnap.docs.map(d => ({ ...d.data(), id: d.id } as DailyLogEntry));

      // MERGE PRODUCTS
      // 1. Any local product not in cloud, upload to cloud
      for (const p of localProducts) {
        if (!cloudProducts.some(cp => cp.id === p.id)) {
          const productToUpload = { ...p, ownerId: userId };
          try {
            await setDoc(doc(db, 'products', p.id), productToUpload);
            cloudProducts.push(productToUpload);
          } catch (err) {
            console.error('Error uploading offline product', p.id, err);
          }
        }
      }
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(cloudProducts));

      // MERGE SALES
      // 1. Any local sale not in cloud, upload to cloud
      for (const s of localSales) {
        if (!cloudSales.some(cs => cs.id === s.id)) {
          const saleToUpload = { ...s, ownerId: userId };
          try {
            await setDoc(doc(db, 'sales', s.id), saleToUpload);
            cloudSales.push(saleToUpload);
          } catch (err) {
            console.error('Error uploading offline sale', s.id, err);
          }
        }
      }
      localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(cloudSales));

      // MERGE LOGS
      // 1. Any local log not in cloud, upload to cloud
      for (const l of localLogs) {
        if (!cloudLogs.some(cl => cl.id === l.id)) {
          const logToUpload = { ...l, ownerId: userId };
          try {
            await setDoc(doc(db, 'accounting', l.id), logToUpload);
            cloudLogs.push(logToUpload);
          } catch (err) {
            console.error('Error uploading offline log', l.id, err);
          }
        }
      }
      localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(cloudLogs));

      return { products: cloudProducts, sales: cloudSales, logs: cloudLogs };
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'all');
      return null;
    }
  },

  // Products
  getProducts: (): Product[] => {
    const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (!data) return [];
    const products: any[] = JSON.parse(data);
    
    // Migration: Convert old {size, quantity} objects to flat string arrays
    return products.map(p => ({
      ...p,
      sizes: Array.isArray(p.sizes) 
        ? p.sizes.flatMap((s: any) => {
            if (typeof s === 'object' && s !== null && 'size' in s) {
              return Array(s.quantity || 1).fill(String(s.size));
            }
            return String(s);
          })
        : []
    }));
  },
  saveProduct: async (product: Product) => {
    // Save locally
    const products = StorageService.getProducts();
    const index = products.findIndex((p) => p.id === product.id);
    if (index >= 0) {
      products[index] = product;
    } else {
      products.push(product);
    }
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));

    // Save to Cloud if logged in
    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'products', product.id), {
          ...product,
          ownerId: auth.currentUser.uid,
          createdAt: product.createdAt || Date.now() // Use the product's created date preferably
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `products/${product.id}`);
      }
    }
  },
  deleteProduct: async (id: string) => {
    const products = StorageService.getProducts().filter((p) => p.id !== id);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'products', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `products/${id}`);
      }
    }
  },

  // Daily Logs
  getLogs: (): DailyLogEntry[] => {
    const data = localStorage.getItem(STORAGE_KEYS.LOGS);
    return data ? JSON.parse(data) : [];
  },
  saveLog: async (log: DailyLogEntry) => {
    const logs = StorageService.getLogs();
    const index = logs.findIndex((l) => l.id === log.id);
    if (index >= 0) {
      logs[index] = log;
    } else {
      logs.push(log);
    }
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));

    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'accounting', log.id), {
          ...log,
          ownerId: auth.currentUser.uid
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `accounting/${log.id}`);
      }
    }
  },
  deleteLog: async (id: string) => {
    const logs = StorageService.getLogs().filter((l) => l.id !== id);
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'accounting', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `accounting/${id}`);
      }
    }
  },

  // Sales
  getSales: (): Sale[] => {
    const data = localStorage.getItem(STORAGE_KEYS.SALES);
    if (!data) return [];
    const sales: any[] = JSON.parse(data);

    return sales.map(s => ({
      ...s,
      selectedSize: typeof s.selectedSize === 'object' && s.selectedSize !== null 
        ? String(s.selectedSize.size || '') 
        : String(s.selectedSize || '')
    }));
  },
  saveSale: async (sale: Sale) => {
    const sales = StorageService.getSales();
    const index = sales.findIndex((s) => s.id === sale.id);
    if (index >= 0) {
      sales[index] = sale;
    } else {
      sales.push(sale);
    }
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));

    if (auth.currentUser) {
      try {
        await setDoc(doc(db, 'sales', sale.id), {
          ...sale,
          ownerId: auth.currentUser.uid
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `sales/${sale.id}`);
      }
    }
  },
  deleteSale: async (id: string) => {
    const sales = StorageService.getSales().filter((s) => s.id !== id);
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'sales', id));
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `sales/${id}`);
      }
    }
  }
};
