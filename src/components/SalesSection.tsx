/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Tag, 
  ShoppingCart, 
  User, 
  MessageSquare, 
  MapPin, 
  Truck, 
  CheckCircle2, 
  Trash2,
  Clock,
  ExternalLink,
  Plus,
  Edit3
} from 'lucide-react';
import { Sale, Product } from '../types';
import { StorageService } from '../lib/storage';
import { cn } from '../lib/utils';

interface SalesSectionProps {
  sales: Sale[];
  setSales: (sales: Sale[]) => void;
  products: Product[];
}

const LOGISTICS_OPTIONS = [
  'Envío a domicilio',
  'Entrega en punto estratégico',
  'Envío interdepartamental'
] as const;

export default function SalesSection({ sales, setSales, products }: SalesSectionProps) {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);
  const [saleToDelete, setSaleToDelete] = useState<Sale | null>(null);
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState<'Compra' | 'Reserva'>('Compra');
  const [productCode, setProductCode] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [price, setPrice] = useState('');
  const [clientName, setClientName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [logistics, setLogistics] = useState<Sale['logistics']>('Envío a domicilio');

  // Logic for image preview and AVAILABLE sizes
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);
  const [availableSizes, setAvailableSizes] = useState<string[]>([]);
  const [reservedSizes, setReservedSizes] = useState<string[]>([]);

  useEffect(() => {
    const found = products.find(p => p.code.toLowerCase() === productCode.toLowerCase());
    setPreviewProduct(found || null);
    
    if (found) {
      // Get all sales for this product code (excluding current editing sale)
      const salesForThisProduct = sales.filter(s => 
        s.productCode.toLowerCase() === productCode.toLowerCase() && 
        s.id !== editingSale?.id
      );

      const soldSizes = salesForThisProduct
        .filter(s => s.status === 'Compra')
        .map(s => s.selectedSize);

      const resSizes = salesForThisProduct
        .filter(s => s.status === 'Reserva')
        .map(s => s.selectedSize);
      
      const currentAvailable = [...found.sizes];
      
      // Remove SOLD sizes COMPLETELY
      soldSizes.forEach(s => {
        const idx = currentAvailable.indexOf(s);
        if (idx > -1) currentAvailable.splice(idx, 1);
      });

      // From remaining, identify RESERVED
      const finalAvailable: string[] = [];
      const finalReserved: string[] = [];

      currentAvailable.forEach(size => {
        if (resSizes.includes(size)) {
          finalReserved.push(size);
        } else {
          finalAvailable.push(size);
        }
      });
      
      setAvailableSizes(finalAvailable);
      setReservedSizes(finalReserved);

      if (finalAvailable.length > 0 && !selectedSize) {
        setSelectedSize(finalAvailable[0]);
      }
    } else {
      setAvailableSizes([]);
      setReservedSizes([]);
      setSelectedSize('');
    }
  }, [productCode, products, sales, editingSale]);

  const resetForm = () => {
    setEditingSale(null);
    setProductCode('');
    setSelectedSize('');
    setPrice('');
    setClientName('');
    setWhatsapp('');
    setCity('');
    setIsFormVisible(false);
  };

  const handleEdit = (sale: Sale) => {
    setEditingSale(sale);
    setDate(sale.date);
    setStatus(sale.status);
    setProductCode(sale.productCode);
    setSelectedSize(sale.selectedSize);
    setPrice(sale.price.toString());
    setClientName(sale.clientName);
    setWhatsapp(sale.whatsapp);
    setCity(sale.city);
    setLogistics(sale.logistics);
    setIsFormVisible(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmReservation = async (sale: Sale) => {
    if (confirm('¿CONFIRMAR VENTA DE ESTA RESERVA? El estado pasará a COMPRA FINAL.')) {
      const updatedSale: Sale = { ...sale, status: 'Compra' };
      await StorageService.saveSale(updatedSale);
      setSales(StorageService.getSales());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSize) {
      alert('Debe seleccionar una talla disponible');
      return;
    }

    const newSale: Sale = {
      id: editingSale ? editingSale.id : crypto.randomUUID(),
      date,
      status,
      productCode,
      selectedSize,
      price: parseFloat(price),
      clientName,
      whatsapp,
      city,
      logistics,
      createdAt: editingSale ? editingSale.createdAt : Date.now(),
    };

    await StorageService.saveSale(newSale);
    setSales(StorageService.getSales());
    resetForm();
  };

  const deleteSale = async (id: string) => {
    await StorageService.deleteSale(id);
    setSales(StorageService.getSales());
  };

  return (
    <div className="space-y-12 pb-24">
      <section className="space-y-4">
        <button 
          onClick={() => isFormVisible ? resetForm() : setIsFormVisible(true)}
          className={cn(
            "w-full py-5 rounded-3xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all",
            isFormVisible ? "bg-white/5 border border-white/10" : "bg-amber-500 text-white shadow-lg"
          )}
        >
          {isFormVisible ? <Plus className="w-5 h-5 rotate-45" /> : <Plus className="w-5 h-5" />}
          {isFormVisible ? 'CERRAR PANEL' : 'NUEVA VENTA'}
        </button>

        <AnimatePresence>
          {isFormVisible && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }} 
              animate={{ height: 'auto', opacity: 1 }} 
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-brand-card rounded-3xl border border-white/5 p-6 shadow-2xl relative">
                <div className="absolute top-0 left-0 w-1 h-full bg-amber-500"></div>
                
                {/* Product Image Preview - Floating Badge */}
                <AnimatePresence>
                  {previewProduct && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.8, x: 20 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.8, x: 20 }}
                      className="absolute -top-4 -right-2 sm:top-6 sm:right-6 z-20"
                    >
                      <div className="w-20 h-20 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-4 border-amber-500 shadow-2xl ring-4 ring-black/20 bg-brand-card">
                        <img src={previewProduct.image} alt="Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                        <div className="absolute bottom-1.5 left-0 right-0 text-center px-1">
                          <p className="text-[7px] sm:text-[9px] font-black text-white uppercase truncate">{previewProduct.name}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <h2 className="text-xl font-black text-white mb-8 flex items-center gap-3">
                  <ShoppingCart className="text-amber-500" />
                  {editingSale ? 'EDITAR VENTA' : 'REGISTRO DE VENTA'}
                </h2>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">Fecha</label>
                    <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 outline-none font-bold text-sm" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">Código</label>
                    <input type="text" required value={productCode} onChange={(e) => setProductCode(e.target.value)} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 font-bold text-sm outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">Talla</label>
                    <select value={selectedSize} onChange={(e) => setSelectedSize(e.target.value)} required disabled={!previewProduct} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 text-sm font-bold outline-none">
                      <option value="">{previewProduct ? 'Elegir Talla' : 'Ingresar código...'}</option>
                      
                      {/* Available Sizes */}
                      {availableSizes.map((s, i) => <option key={`avail-${i}`} value={s}>Talla {s} (STOCK)</option>)}
                      
                      {/* Reserved Sizes (Disabled) */}
                      {reservedSizes.map((s, i) => (
                        <option key={`res-${i}`} value={s} disabled className="text-amber-500 italic">
                          Talla {s} [RESERVADO]
                        </option>
                      ))}

                      {editingSale && <option value={editingSale.selectedSize}>Talla {editingSale.selectedSize} (Actual)</option>}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">Estado</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 text-sm font-bold outline-none">
                      <option value="Compra">COMPRA FINAL</option>
                      <option value="Reserva">RESERVA</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">Importe</label>
                    <input type="number" required value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 font-bold text-sm outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">Cliente</label>
                    <input type="text" required value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 font-bold text-sm outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">WhatsApp</label>
                    <input type="tel" required value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 font-bold text-sm outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">Ciudad</label>
                    <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 font-bold text-sm outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-brand-text-dim uppercase tracking-widest px-1">Logística</label>
                    <select value={logistics} onChange={(e) => setLogistics(e.target.value as any)} className="w-full px-5 py-4 rounded-2xl bg-white/5 border border-white/5 text-sm font-bold outline-none">
                      {LOGISTICS_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                    </select>
                  </div>
                  <div className="lg:col-span-3 pt-4">
                    <button type="submit" disabled={!selectedSize} className="w-full bg-amber-500 py-5 rounded-2xl font-black text-xs text-white uppercase tracking-widest disabled:opacity-30 shadow-lg">
                      {editingSale ? 'GUARDAR MODIFICACIÓN' : 'REGISTRAR OPERACIÓN'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <section className="space-y-6">
        <h3 className="text-lg font-black text-white flex items-center gap-3 uppercase tracking-tighter">
          <Clock className="text-brand-accent w-5 h-5" /> Movimientos
        </h3>

        <div className="bg-brand-card rounded-[32px] border border-white/5 overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-white/5 border-b border-white/5 text-[8px] font-black text-brand-text-dim uppercase tracking-widest">
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Item/Talla</th>
                  <th className="px-5 py-4">Cliente</th>
                  <th className="px-5 py-4 text-right">Monto</th>
                  <th className="px-5 py-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.02]">
                {sales.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-20 text-center text-brand-text-dim italic font-medium">
                      Aún no hay transacciones registradas.
                    </td>
                  </tr>
                )}
                {sales.sort((a,b) => b.createdAt - a.createdAt).map((sale) => (
                  <tr key={sale.id} className="hover:bg-white/[0.01] transition-colors group">
                    <td className="px-5 py-4">
                      <span className={cn(
                        "text-[8px] font-black px-3 py-1 rounded-full ring-1 ring-inset uppercase",
                        sale.status === 'Compra' ? "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20" : "bg-blue-500/10 text-blue-400 ring-blue-500/20"
                      )}>{sale.status}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center font-black text-[9px] text-brand-accent">T{sale.selectedSize}</div>
                        <div className="text-[10px] font-black text-white uppercase">{sale.productCode}</div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-[10px] font-black text-white uppercase truncate max-w-[100px]">{sale.clientName}</div>
                      <div className="text-[8px] text-brand-text-dim/60 font-bold">{sale.city}</div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="text-xs font-black text-white">{sale.price.toFixed(0)} Bs</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        {sale.status === 'Reserva' && (
                          <button onClick={() => confirmReservation(sale)} className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg" title="Confirmar Venta">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <a href={`https://wa.me/591${sale.whatsapp}`} target="_blank" className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg" rel="noreferrer"><ExternalLink className="w-3.5 h-3.5" /></a>
                        <button onClick={() => handleEdit(sale)} className="p-2 bg-blue-500/10 text-blue-400 rounded-lg"><Edit3 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => setSaleToDelete(sale)} className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all rounded-lg" title="Eliminar registro"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Custom Confirmation Modal for Sales */}
      <AnimatePresence>
        {saleToDelete && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-brand-card border border-white/5 p-6 rounded-3xl max-w-sm w-full shadow-2xl space-y-6 relative"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-red-500 rounded-t-3xl"></div>
              
              <div className="text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
                  <Trash2 className="w-6 h-6 animate-bounce" />
                </div>
                <h3 className="text-lg font-black text-white uppercase tracking-tight">¿Eliminar Movimiento?</h3>
                <p className="text-xs text-brand-text-dim/80 font-semibold leading-relaxed">
                  Esta acción eliminará permanentemente la venta/reserva del código <span className="text-white font-black">"{saleToDelete.productCode}"</span> (Talla {saleToDelete.selectedSize}) por un valor de {saleToDelete.price} Bs.
                </p>
                {saleToDelete.status === 'Compra' && (
                  <p className="text-[10px] text-emerald-400 font-bold bg-emerald-500/5 p-2 rounded-xl border border-emerald-500/10">
                    ✨ ¡La talla y unidad volverán automáticamente al STOCK del calzado!
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => setSaleToDelete(null)}
                  className="flex-1 py-3.5 bg-white/5 hover:bg-white/10 rounded-2xl text-[10px] font-black text-brand-text-dim uppercase tracking-widest transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={async () => {
                    await deleteSale(saleToDelete.id);
                    setSaleToDelete(null);
                  }}
                  className="flex-1 py-3.5 bg-red-500 hover:bg-red-600 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest transition-all shadow-lg shadow-red-500/10"
                >
                  Sí, Eliminar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
