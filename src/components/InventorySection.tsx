/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, Plus, Trash2, Tag, Layers, Type, FileText, CheckCircle2, Package, Edit3 } from 'lucide-react';
import { Product, ProductSize, Sale } from '../types';
import { StorageService } from '../lib/storage';
import { cn } from '../lib/utils';

interface InventorySectionProps {
  products: Product[];
  setProducts: (products: Product[]) => void;
  sales: Sale[];
}

export default function InventorySection({ products, setProducts, sales }: InventorySectionProps) {
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [image, setImage] = useState<string>('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState('');
  const [name, setName] = useState('');
  const [sizes, setSizes] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [currentSize, setCurrentSize] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setEditingProduct(null);
    setImage('');
    setCode('');
    setCategory('');
    setName('');
    setSizes([]);
    setDescription('');
    setIsFormVisible(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          // Canvas for Square Cropping
          const canvas = document.createElement('canvas');
          const size = Math.min(img.width, img.height);
          canvas.width = 500; // Standardize resolution
          canvas.height = 500;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const offsetX = (img.width - size) / 2;
            const offsetY = (img.height - size) / 2;
            ctx.drawImage(img, offsetX, offsetY, size, size, 0, 0, 500, 500);
            setImage(canvas.toDataURL('image/jpeg', 0.8));
          }
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const addSize = () => {
    if (currentSize.trim()) {
      setSizes([...sizes, currentSize.trim()]);
      setCurrentSize('');
    }
  };

  const removeSize = (index: number) => {
    setSizes(sizes.filter((_, i) => i !== index));
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setImage(product.image);
    setCode(product.code);
    setCategory(product.category);
    setName(product.name);
    setSizes(product.sizes);
    setDescription(product.description);
    setIsFormVisible(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image) {
      alert('La fotografía es obligatoria');
      return;
    }

    const updatedProduct: Product = {
      id: editingProduct ? editingProduct.id : crypto.randomUUID(),
      image,
      code,
      category,
      name,
      sizes,
      description,
      createdAt: editingProduct ? editingProduct.createdAt : Date.now(),
    };

    setIsSaving(true);
    await StorageService.saveProduct(updatedProduct);
    setProducts(StorageService.getProducts());
    setIsSaving(false);
    resetForm();
  };

  const deleteProduct = async (id: string) => {
    await StorageService.deleteProduct(id);
    setProducts(StorageService.getProducts());
  };

  return (
    <div className="space-y-12 pb-20">
      <section className="space-y-4">
        <button 
          onClick={() => isFormVisible ? resetForm() : setIsFormVisible(true)}
          className={cn(
            "w-full py-5 rounded-3xl font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all",
            isFormVisible 
              ? "bg-white/5 text-brand-text-dim border border-white/10" 
              : "bg-brand-accent text-white shadow-[0_15px_30px_rgba(59,130,246,0.3)]"
          )}
        >
          {isFormVisible ? <Plus className="w-5 h-5 rotate-45" /> : <Plus className="w-5 h-5" />}
          {isFormVisible ? 'CERRAR PANEL' : 'REGISTRO DE PRODUCTO'}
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
                <div className="absolute top-0 left-0 w-1 h-full bg-brand-accent"></div>
                <h2 className="text-xl font-black text-white mb-8 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Package className="text-brand-accent" />
                    {editingProduct ? 'EDITANDO PRODUCTO' : 'NUEVO INGRESO'}
                  </div>
                </h2>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className={`aspect-square rounded-2xl border-4 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all ${
                        image ? 'border-brand-accent bg-brand-accent/5' : 'border-white/10 hover:border-white/20 bg-white/5'
                      }`}
                    >
                      {image ? (
                        <img src={image} alt="Preview" className="w-full h-full object-cover rounded-xl" />
                      ) : (
                        <>
                          <Camera className="w-10 h-10 text-brand-text-dim mb-2" />
                          <p className="text-brand-text-dim text-[10px] font-black uppercase tracking-widest text-center">Tocar acá para <br/> Tomar foto</p>
                        </>
                      )}
                      <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-brand-text-dim uppercase tracking-widest">Código</label>
                        <input 
                          type="text" required value={code} 
                          onChange={(e) => setCode(e.target.value)}
                          className="w-full px-4 py-4 rounded-2xl bg-white/5 border border-white/5 focus:border-brand-accent outline-none text-sm font-bold" 
                          placeholder="SH-001"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-brand-text-dim uppercase tracking-widest">Gama</label>
                        <input 
                          type="text" required value={category} 
                          onChange={(e) => setCategory(e.target.value)}
                          className="w-full px-4 py-4 rounded-2xl bg-white/5 border border-white/5 focus:border-brand-accent outline-none text-sm font-bold" 
                          placeholder="Premium"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-brand-text-dim uppercase tracking-widest">Nombre Comercial</label>
                      <input 
                        type="text" required value={name} 
                        onChange={(e) => setName(e.target.value)}
                        className="w-full px-4 py-4 rounded-2xl bg-white/5 border border-white/5 focus:border-brand-accent outline-none text-sm font-bold" 
                        placeholder="Calzado Urbano"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-brand-text-dim uppercase tracking-widest">Gestión de Stock</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" value={currentSize}
                          onChange={(e) => setCurrentSize(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSize())}
                          className="flex-1 px-4 py-4 rounded-2xl bg-white/5 border border-white/5 outline-none text-sm font-bold" 
                          placeholder="Talla..."
                        />
                        <button type="button" onClick={addSize} className="bg-brand-accent px-8 rounded-2xl font-black text-xs text-white">OK</button>
                      </div>

                      <div className="flex flex-wrap gap-2 mt-4 min-h-[60px] max-h-40 overflow-y-auto p-4 border border-white/10 rounded-2xl bg-white/[0.02]">
                        {sizes.map((s, i) => (
                          <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} key={i} className="bg-white/10 text-white px-3 py-2 rounded-xl flex items-center gap-2 text-[10px] font-black">
                            T{s}
                            <button type="button" onClick={() => removeSize(i)} className="text-red-400"><Trash2 className="w-3 h-3" /></button>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-brand-accent py-5 rounded-2xl font-black text-sm flex items-center justify-center gap-3 text-white uppercase tracking-widest"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      {editingProduct ? 'ACTUALIZAR STOCK' : 'GUARDAR PRODUCTO'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <section className="space-y-6">
        <h3 className="text-xl font-bold text-white flex items-center gap-3">
          <Layers className="text-brand-accent" />
          Stock en Vitrina
        </h3>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((product) => {
            const hasReservations = sales.some(sale => 
              sale.productCode.toLowerCase() === product.code.toLowerCase() && 
              sale.status === 'Reserva'
            );
            
            return (
              <div key={product.id} className={cn(
                "bg-brand-card rounded-3xl border overflow-hidden card-hover flex flex-col group relative shadow-2xl transition-all",
                hasReservations ? "border-amber-500/50 ring-1 ring-amber-500/20" : "border-white/5"
              )}>
                {hasReservations && <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500 z-20" />}
                <div className="aspect-square relative overflow-hidden bg-white/[0.02]">
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <div className="absolute top-3 left-3">
                    <span className="bg-black/40 backdrop-blur-md text-white text-[9px] font-black px-3 py-1.5 rounded-full uppercase tracking-[0.1em] border border-white/10">
                      {product.code}
                    </span>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent">
                     <p className="text-[10px] font-black text-brand-accent uppercase">{product.category}</p>
                  </div>
                </div>

                <div className="absolute top-3 right-3 flex flex-col gap-2 z-30 animate-fade-in">
                  <button 
                    onClick={() => handleEdit(product)}
                    className="p-3 bg-blue-500/20 text-blue-400 rounded-2xl hover:bg-blue-500 hover:text-white transition-all backdrop-blur-md border border-blue-500/30 shadow-lg"
                    title="Editar producto"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button 
                    type="button"
                    onClick={() => setProductToDelete(product)}
                    className="p-3 bg-red-500/20 text-red-400 rounded-2xl hover:bg-red-500 hover:text-white transition-all backdrop-blur-md border border-red-500/30 shadow-lg"
                    title="Eliminar producto"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

              <div className="p-4 flex-1 flex flex-col">
                <h4 className="text-sm font-black text-white mb-3 line-clamp-1 truncate">{product.name}</h4>
                
                <div className="flex flex-wrap gap-1 mb-4 h-14 overflow-y-auto content-start">
                  {(() => {
                    const soldSizesForThisProduct = sales
                      .filter(s => s.productCode.toLowerCase() === product.code.toLowerCase() && s.status === 'Compra')
                      .map(s => s.selectedSize);

                    const availableSizes = [...product.sizes];
                    soldSizesForThisProduct.forEach(s => {
                      const idx = availableSizes.indexOf(s);
                      if (idx > -1) {
                        availableSizes.splice(idx, 1);
                      }
                    });

                    if (availableSizes.length === 0) {
                      return <span className="text-[10px] font-black text-red-400 italic uppercase">Sin Stock</span>;
                    }

                    return availableSizes.map((s, i) => {
                      const isReserved = sales.some(sale => 
                        sale.productCode.toLowerCase() === product.code.toLowerCase() && 
                        sale.selectedSize === s && 
                        sale.status === 'Reserva'
                      );
                      
                      return (
                        <span 
                          key={i} 
                          className={cn(
                            "text-[9px] font-black px-2 py-1 rounded-md uppercase border",
                            isReserved 
                              ? "bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.2)]" 
                              : "bg-white/5 text-brand-text-dim border-white/10"
                          )}
                        >
                          T{s} {isReserved && '•'}
                        </span>
                      );
                    });
                  })()}
                </div>

                <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[10px] font-black text-brand-text-dim uppercase tracking-widest">Saldo</span>
                  {(() => {
                    const soldSizesForThisProduct = sales
                      .filter(s => s.productCode.toLowerCase() === product.code.toLowerCase() && s.status === 'Compra')
                      .map(s => s.selectedSize);

                    const availableSizes = [...product.sizes];
                    soldSizesForThisProduct.forEach(s => {
                      const idx = availableSizes.indexOf(s);
                      if (idx > -1) {
                        availableSizes.splice(idx, 1);
                      }
                    });

                    return (
                      <span className={cn(
                        "text-xs font-black px-2 py-1 rounded-lg",
                        availableSizes.length > 0 ? "text-emerald-400 bg-emerald-500/5" : "text-red-400 bg-red-500/5"
                      )}>
                        {availableSizes.length} Uds.
                      </span>
                    );
                  })()}
                </div>
              </div>
            </div>
          );
        })}
          {products.length === 0 && (
            <div className="col-span-full py-20 text-center glass rounded-2xl border border-white/5">
              <Package className="w-12 h-12 text-brand-text-dim mx-auto mb-4 opacity-20" />
              <p className="text-brand-text-dim font-medium italic">No hay productos registrados aún.</p>
            </div>
          )}
        </div>
      </section>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {productToDelete && (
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
                <h3 className="text-lg font-black text-white uppercase tracking-tight">¿Eliminar Producto?</h3>
                <p className="text-xs text-brand-text-dim/80 font-semibold leading-relaxed">
                  Esta acción eliminará de forma permanente el calzado <span className="text-white font-black">"{productToDelete.name}"</span> de tu vitrina. No se podrá revertir.
                </p>
              </div>

              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => setProductToDelete(null)}
                  className="flex-1 py-3.5 bg-white/5 hover:bg-white/10 rounded-2xl text-[10px] font-black text-brand-text-dim uppercase tracking-widest transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={async () => {
                    await deleteProduct(productToDelete.id);
                    setProductToDelete(null);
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
