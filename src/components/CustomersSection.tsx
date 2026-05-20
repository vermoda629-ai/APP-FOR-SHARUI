/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { 
  Users, 
  Phone, 
  MapPin, 
  Tag, 
  BarChart4, 
  TrendingUp, 
  DollarSign, 
  Star,
  Activity
} from 'lucide-react';
import { Sale } from '../types';

interface CustomersSectionProps {
  sales: Sale[];
}

export default function CustomersSection({ sales }: CustomersSectionProps) {
  // Aggregate data for unique customers based on name and whatsapp
  const customersMap = new Map<string, {
    name: string;
    whatsapp: string;
    city: string;
    sizes: Set<string>;
    totalOrders: number;
    totalSpent: number;
  }>();

  sales.forEach(sale => {
    const key = `${sale.clientName.toLowerCase()}-${sale.whatsapp}`;
    if (!customersMap.has(key)) {
      customersMap.set(key, {
        name: sale.clientName,
        whatsapp: sale.whatsapp,
        city: sale.city,
        sizes: new Set([sale.productCode]), // Note: the prompt says "Talla pedida", I'll use the product code as proxy or mock size if needed, but I'll stick to logic
        totalOrders: 1,
        totalSpent: sale.price
      });
    } else {
      const data = customersMap.get(key)!;
      data.totalOrders += 1;
      data.totalSpent += sale.price;
      data.sizes.add(sale.productCode);
      customersMap.set(key, data);
    }
  });

  const uniqueCustomers = Array.from(customersMap.values());

  // KPIs
  const totalRevenue = sales.reduce((acc, s) => acc + s.price, 0);
  const totalSalesCount = sales.length;
  
  // Trends (mocking logic for "Ciudades con más pedidos")
  const cityCounts = sales.reduce((acc, s) => {
    acc[s.city] = (acc[s.city] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topCity = Object.entries(cityCounts).sort((a,b) => b[1] - a[1])[0]?.[0] || 'N/A';

  return (
    <div className="space-y-12 pb-20">
      <section className="space-y-6">
        <h3 className="text-xl font-bold text-white flex items-center gap-3">
          <Users className="text-brand-accent" />
          Base de Datos de Clientes
        </h3>

        <div className="bg-brand-card rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/5 border-b border-white/10 uppercase tracking-widest text-[10px] font-bold text-brand-text-dim">
                  <th className="px-6 py-4">Nombre del Comprador</th>
                  <th className="px-6 py-4">Número Telefónico</th>
                  <th className="px-6 py-4">Ciudad de Envío</th>
                  <th className="px-6 py-4">Última Referencia</th>
                  <th className="px-6 py-4 text-right">Consumo Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {uniqueCustomers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center text-brand-text-dim italic font-medium">
                      No hay clientes registrados aún.
                    </td>
                  </tr>
                )}
                {uniqueCustomers.map((customer, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="text-sm font-bold text-white uppercase tracking-tight">{customer.name}</div>
                      <div className="text-[10px] text-brand-text-dim font-bold uppercase">{customer.totalOrders} Pedidos Realizados</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-brand-text-dim text-sm font-mono">
                        <Phone className="w-3 h-3 text-emerald-500" />
                        {customer.whatsapp}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-brand-text-dim text-sm italic">
                        <MapPin className="w-3 h-3 text-red-500" />
                        {customer.city}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {Array.from(customer.sizes).slice(0, 2).map((s, i) => (
                          <span key={i} className="text-[10px] font-bold bg-white/5 text-brand-text-dim border border-white/10 px-2 py-0.5 rounded-full uppercase">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-lg font-bold text-emerald-400 font-mono">{customer.totalSpent.toFixed(2)} Bs.</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <h3 className="text-xl font-bold text-white flex items-center gap-3">
          <BarChart4 className="text-brand-accent" />
          Panel Estadístico Consolidado
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-brand-card p-6 rounded-2xl border border-white/5 card-hover overflow-hidden relative group">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Star className="w-24 h-24 text-amber-500" />
            </div>
            <p className="text-brand-text-dim text-[10px] font-bold uppercase tracking-widest mb-2">Total de Ventas</p>
            <p className="text-3xl font-black text-white mb-2">{totalSalesCount}</p>
            <p className="text-xs text-brand-text-dim italic">Transacciones exitosas</p>
          </div>

          <div className="bg-brand-card p-6 rounded-2xl border border-white/5 card-hover overflow-hidden relative group">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <DollarSign className="w-24 h-24 text-emerald-500" />
            </div>
            <p className="text-brand-text-dim text-[10px] font-bold uppercase tracking-widest mb-2">Ingresos Consolidados</p>
            <p className="text-3xl font-black text-emerald-400 mb-2">{totalRevenue.toFixed(2)} Bs.</p>
            <p className="text-xs text-brand-text-dim italic">Capital recaudado bruto</p>
          </div>

          <div className="bg-brand-card p-6 rounded-2xl border border-white/5 card-hover overflow-hidden relative group">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <MapPin className="w-24 h-24 text-red-500" />
            </div>
            <p className="text-brand-text-dim text-[10px] font-bold uppercase tracking-widest mb-2">Punto de Mayor Rotación</p>
            <p className="text-2xl font-black text-white mb-1 uppercase line-clamp-1">{topCity}</p>
            <p className="text-xs text-brand-text-dim italic">Ciudad con más pedidos</p>
          </div>

          <div className="bg-brand-card p-6 rounded-2xl border border-white/5 card-hover overflow-hidden relative group">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Activity className="w-24 h-24 text-brand-accent" />
            </div>
            <p className="text-brand-text-dim text-[10px] font-bold uppercase tracking-widest mb-2">Índice de Retención</p>
            <p className="text-3xl font-black text-white mb-2">
              {uniqueCustomers.length > 0 ? ((totalSalesCount / uniqueCustomers.length).toFixed(1)) : '0.0'}
            </p>
            <p className="text-xs text-brand-text-dim italic">Promedio ventas por cliente</p>
          </div>
        </div>
      </section>
    </div>
  );
}
