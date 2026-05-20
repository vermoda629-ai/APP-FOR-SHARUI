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

// In-memory cache for ultra-speed pure cloud data reads
let cachedProducts: Product[] = [];
let cachedSales: Sale[] = [];
let cachedLogs: DailyLogEntry[] = [];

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
  // Pure Cloud Setters for real-time listeners inside App.tsx
  setProductsRaw: (products: Product[]) => {
    cachedProducts = products;
  },

  setSalesRaw: (sales: Sale[]) => {
    cachedSales = sales;
  },

  setLogsRaw: (logs: DailyLogEntry[]) => {
    cachedLogs = logs;
  },

  // Syncing logic: initially loads current snapshots from Firestore
  syncAll: async (userId: string) => {
    try {
      const productSnap = await getDocs(query(collection(db, 'products'), where('ownerId', '==', userId)));
      const cloudProducts = productSnap.docs.map(d => ({ ...d.data(), id: d.id } as Product));

      const salesSnap = await getDocs(query(collection(db, 'sales'), where('ownerId', '==', userId)));
      const cloudSales = salesSnap.docs.map(d => {
        const data = d.data();
        return {
          ...data,
          id: d.id,
          selectedSize: typeof data.selectedSize === 'object' && data.selectedSize !== null 
            ? String(data.selectedSize.size || '') 
            : String(data.selectedSize || '')
        } as Sale;
      });

      const logsSnap = await getDocs(query(collection(db, 'accounting'), where('ownerId', '==', userId)));
      const cloudLogs = logsSnap.docs.map(d => ({ ...d.data(), id: d.id } as DailyLogEntry));

      // Cache elements
      cachedProducts = cloudProducts;
      cachedSales = cloudSales;
      cachedLogs = cloudLogs;

      return { products: cloudProducts, sales: cloudSales, logs: cloudLogs };
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'all');
      return null;
    }
  },

  // Products
  getProducts: (): Product[] => {
    return cachedProducts;
  },
  saveProduct: async (product: Product) => {
    if (!auth.currentUser) {
      throw new Error("Inicie sesión obligatoriamente para guardar datos.");
    }
    
    // Update local cache optimistically
    const index = cachedProducts.findIndex((p) => p.id === product.id);
    if (index >= 0) {
      cachedProducts[index] = product;
    } else {
      cachedProducts.push(product);
    }

    try {
      await setDoc(doc(db, 'products', product.id), {
        ...product,
        ownerId: auth.currentUser.uid,
        createdAt: product.createdAt || Date.now()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `products/${product.id}`);
    }
  },
  deleteProduct: async (id: string) => {
    if (!auth.currentUser) {
      throw new Error("Inicie sesión obligatoriamente para borrar datos.");
    }

    // Update local cache optimistically
    cachedProducts = cachedProducts.filter((p) => p.id !== id);

    try {
      await deleteDoc(doc(db, 'products', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `products/${id}`);
    }
  },

  // Daily Logs
  getLogs: (): DailyLogEntry[] => {
    return cachedLogs;
  },
  saveLog: async (log: DailyLogEntry) => {
    if (!auth.currentUser) {
      throw new Error("Inicie sesión obligatoriamente para guardar datos.");
    }

    const index = cachedLogs.findIndex((l) => l.id === log.id);
    if (index >= 0) {
      cachedLogs[index] = log;
    } else {
      cachedLogs.push(log);
    }

    try {
      await setDoc(doc(db, 'accounting', log.id), {
        ...log,
        ownerId: auth.currentUser.uid,
        createdAt: log.createdAt || Date.now()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `accounting/${log.id}`);
    }
  },
  deleteLog: async (id: string) => {
    if (!auth.currentUser) {
      throw new Error("Inicie sesión obligatoriamente para borrar datos.");
    }

    cachedLogs = cachedLogs.filter((l) => l.id !== id);

    try {
      await deleteDoc(doc(db, 'accounting', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `accounting/${id}`);
    }
  },

  // Sales
  getSales: (): Sale[] => {
    return cachedSales;
  },
  saveSale: async (sale: Sale) => {
    if (!auth.currentUser) {
      throw new Error("Inicie sesión obligatoriamente para guardar datos.");
    }

    const index = cachedSales.findIndex((s) => s.id === sale.id);
    if (index >= 0) {
      cachedSales[index] = sale;
    } else {
      cachedSales.push(sale);
    }

    try {
      await setDoc(doc(db, 'sales', sale.id), {
        ...sale,
        ownerId: auth.currentUser.uid,
        createdAt: sale.createdAt || Date.now()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `sales/${sale.id}`);
    }
  },
  deleteSale: async (id: string) => {
    if (!auth.currentUser) {
      throw new Error("Inicie sesión obligatoriamente para borrar datos.");
    }

    cachedSales = cachedSales.filter((s) => s.id !== id);

    try {
      await deleteDoc(doc(db, 'sales', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `sales/${id}`);
    }
  }
};
