/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ProductSize {
  size: string;
  quantity: number;
}

export interface Product {
  id: string;
  image: string;
  code: string;
  category: string;
  name: string;
  sizes: string[]; // Changed from complex object to simple string array (individual entries)
  description: string;
  createdAt: number;
}

export interface DailyLogEntry {
  id: string;
  date: string;
  amount: number;
  concept: string;
  category: 'Ingresos' | 'Comunicaciones' | 'Transporte' | 'Administrativo' | 'Marketing y Publicidad' | 'Inversiones';
  isLocked?: boolean; // New field for printed/locked state
  createdAt: number;
}

export interface Sale {
  id: string;
  date: string;
  status: 'Compra' | 'Reserva';
  productCode: string;
  selectedSize: string; // New field for specific size sold
  price: number;
  clientName: string;
  whatsapp: string;
  city: string;
  logistics: 'Envío a domicilio' | 'Entrega en punto estratégico' | 'Envío interdepartamental';
  createdAt: number;
}

export type Section = 'PANEL' | 'INVENTARIO' | 'LIBRO' | 'VENTAS' | 'CLIENTES';
