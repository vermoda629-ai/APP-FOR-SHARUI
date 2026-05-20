/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  DollarSign, 
  AlignLeft, 
  ListFilter, 
  CheckCircle2, 
  Trash2, 
  Edit3, 
  BookOpen, 
  FileSpreadsheet, 
  FileText, 
  Image as ImageIcon,
  Printer,
  ChevronRight
} from 'lucide-react';
import { DailyLogEntry } from '../types';
import { StorageService } from '../lib/storage';
import { cn } from '../lib/utils';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';

interface AccountingSectionProps {
  logs: DailyLogEntry[];
  setLogs: (logs: DailyLogEntry[]) => void;
}

const CATEGORIES = [
  'Ingresos',
  'Comunicaciones',
  'Transporte',
  'Administrativo',
  'Marketing y Publicidad',
  'Inversiones'
] as const;

export default function AccountingSection({ logs, setLogs }: AccountingSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [logToDelete, setLogToDelete] = useState<DailyLogEntry | null>(null);
  const [exportFormat, setExportFormat] = useState<'excel' | 'image' | null>(null);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState('');
  const [concept, setConcept] = useState('');
  const [category, setCategory] = useState<DailyLogEntry['category']>('Ingresos');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry: DailyLogEntry = {
      id: editingId || crypto.randomUUID(),
      date,
      amount: parseFloat(amount),
      concept,
      category,
      createdAt: Date.now(),
    };

    await StorageService.saveLog(newEntry);
    setLogs(StorageService.getLogs());
    
    // Reset Form
    setEditingId(null);
    setAmount('');
    setConcept('');
    setCategory('Ingresos');
  };

  const deleteLog = async (id: string) => {
    await StorageService.deleteLog(id);
    setLogs(StorageService.getLogs());
  };

  const handleEdit = (log: DailyLogEntry) => {
    setEditingId(log.id);
    setDate(log.date);
    setAmount(log.amount.toString());
    setConcept(log.concept);
    setCategory(log.category);
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmExport = async () => {
    if (!exportFormat) return;

    if (exportFormat === 'excel') {
      const ws = XLSX.utils.json_to_sheet(logs.map(l => ({
        Fecha: l.date,
        Concepto: l.concept,
        Categoría: l.category,
        'Monto (Bs.)': l.amount
      })));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Libro Diario SHARUI");
      XLSX.writeFile(wb, `SHARUI_Libro_Diario_${new Date().toLocaleDateString()}.xlsx`);
    } else if (exportFormat === 'image') {
      const input = document.getElementById('accounting-table');
      if (input) {
        const canvas = await html2canvas(input, { backgroundColor: '#0a0f1e', scale: 2 });
        const link = document.createElement('a');
        link.download = `SHARUI_Contable_${new Date().toLocaleDateString()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
    }
    
    // Clear Active active inactive active logs securely after downloading
    for (const l of logs) {
      await StorageService.deleteLog(l.id);
    }
    setLogs([]);
    setExportFormat(null);
  };

  const exportToExcel = () => {
    setExportFormat('excel');
  };

  const exportToImage = () => {
    setExportFormat('image');
  };

  return (
    <div className="space-y-12 pb-20">
      <section className="bg-brand-card rounded-2xl border border-white/5 p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
        <h2 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
          <DollarSign className="text-emerald-500" />
          {editingId ? 'Editar Movimiento' : 'Nueva Operación Contable'}
        </h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-end">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-brand-text-dim uppercase flex items-center gap-2 tracking-widest leading-none">
              <Calendar className="w-3 h-3 text-emerald-500" /> Fecha Operativa
            </label>
            <input 
              type="date" 
              required
              value={date} 
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-4 rounded-2xl outline-none text-sm font-bold bg-white/5 border border-white/5" 
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-brand-text-dim uppercase flex items-center gap-2 tracking-widest leading-none">
              <DollarSign className="w-3 h-3 text-emerald-500" /> Importe (Bs.)
            </label>
            <input 
              type="number" 
              step="0.01"
              required
              value={amount} 
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-4 rounded-2xl outline-none text-sm font-bold bg-white/5 border border-white/5" 
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-brand-text-dim uppercase flex items-center gap-2 tracking-widest leading-none">
              <ListFilter className="w-3 h-3 text-emerald-500" /> Categoría
            </label>
            <select 
              value={category} 
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full px-4 py-4 rounded-2xl outline-none cursor-pointer text-sm font-bold bg-white/5 border border-white/5"
            >
              {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
          </div>

          <div className="space-y-2 lg:col-span-1">
            <label className="text-[10px] font-black text-brand-text-dim uppercase flex items-center gap-2 tracking-widest leading-none">
              <AlignLeft className="w-3 h-3 text-emerald-500" /> Referencia
            </label>
            <input 
              type="text" 
              required
              value={concept} 
              onChange={(e) => setConcept(e.target.value)}
              className="w-full px-4 py-4 rounded-2xl outline-none text-sm font-bold bg-white/5 border border-white/5" 
              placeholder="¿Qué se pagó/ingresó?"
            />
          </div>

          <div className="lg:col-span-4 mt-2">
             <button 
              type="submit"
              className="w-full bg-emerald-500 py-5 rounded-2xl font-black text-sm flex items-center justify-center gap-3 hover:bg-emerald-600 transition-all text-white shadow-lg shadow-emerald-500/20 tracking-widest"
            >
              <CheckCircle2 className="w-5 h-5" />
              {editingId ? 'ACTUALIZAR REGISTRO' : 'CONFIRMAR OPERACIÓN'}
            </button>
            {editingId && (
              <button 
                type="button"
                onClick={() => setEditingId(null)}
                className="w-full mt-3 text-brand-text-dim hover:text-white text-[10px] font-black uppercase tracking-widest"
              >
                Cancelar Edición
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-xl font-bold text-white flex items-center gap-3">
            <BookOpen className="text-emerald-500" />
            Movimientos Activos
          </h3>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={exportToImage}
              disabled={logs.length === 0}
              className="px-4 py-3 bg-white/5 rounded-2xl text-brand-text-dim hover:bg-brand-accent/10 hover:text-brand-accent transition-all ring-1 ring-white/5 flex items-center gap-2 disabled:opacity-30"
            >
              <ImageIcon className="w-4 h-4" />
              <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Imagen</span>
            </button>
            <button 
              onClick={exportToExcel}
              disabled={logs.length === 0}
              className="px-4 py-3 bg-white/5 rounded-2xl text-brand-text-dim hover:bg-emerald-500/10 hover:text-emerald-500 transition-all ring-1 ring-white/5 flex items-center gap-2 disabled:opacity-30"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Excel</span>
            </button>
          </div>
        </div>

        <div className="bg-brand-card rounded-2xl border border-white/5 overflow-hidden shadow-2xl" id="accounting-table">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/5 border-b border-white/10 uppercase tracking-widest text-[10px] font-bold text-brand-text-dim">
                  <th className="px-6 py-4">Fecha</th>
                  <th className="px-6 py-4">Descripción</th>
                  <th className="px-6 py-4">Categoría</th>
                  <th className="px-6 py-4">Estado</th>
                  <th className="px-6 py-4 text-right">Monto (Bs.)</th>
                  <th className="px-6 py-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-20 text-center text-brand-text-dim italic font-medium">
                      Sin movimientos contables registrados.
                    </td>
                  </tr>
                )}
                {logs.sort((a,b) => b.createdAt - a.createdAt).map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-4 text-sm font-medium text-brand-text-dim whitespace-nowrap">
                      {new Date(log.date).toLocaleDateString('es-BO')}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-white capitalize">
                      {log.concept}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white/5 text-brand-text-dim uppercase">
                        {log.category}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${log.category === 'Ingresos' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                        <span className="text-xs font-semibold text-brand-text-dim">
                          {log.isLocked ? 'Cerrado/Impreso' : 'Abierto'}
                        </span>
                      </div>
                    </td>
                    <td className={cn(
                      "px-6 py-4 text-right font-mono font-bold text-lg",
                      log.category === 'Ingresos' ? 'text-emerald-400' : 'text-red-400'
                    )}>
                      {log.category === 'Ingresos' ? `+` : `-`} {log.amount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      {!log.isLocked ? (
                        <div className="flex items-center justify-center gap-2 opacity-80 md:opacity-0 md:group-hover:opacity-100 transition-all">
                          <button 
                            onClick={() => handleEdit(log)}
                            className="p-2 bg-blue-500/10 text-blue-500 rounded-lg hover:bg-blue-500 hover:text-white transition-all"
                            title="Editar registro"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setLogToDelete(log)}
                            className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all"
                            title="Eliminar registro"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-center text-brand-text-dim/30">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Custom Confirmation Modals */}
      <AnimatePresence>
        {/* Delete Single Log Modal */}
        {logToDelete && (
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
                <h3 className="text-lg font-black text-white uppercase tracking-tight">¿Eliminar Registro?</h3>
                <p className="text-xs text-brand-text-dim/80 font-semibold leading-relaxed">
                  ¿Está seguro de eliminar de forma permanente el movimiento de <span className="text-white font-black">"{logToDelete.concept}"</span> con valor de <span className="text-white font-black">{logToDelete.amount} Bs</span>?
                </p>
              </div>

              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => setLogToDelete(null)}
                  className="flex-1 py-3.5 bg-white/5 hover:bg-white/10 rounded-2xl text-[10px] font-black text-brand-text-dim uppercase tracking-widest transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={async () => {
                    await deleteLog(logToDelete.id);
                    setLogToDelete(null);
                  }}
                  className="flex-1 py-3.5 bg-red-500 hover:bg-red-600 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest transition-all shadow-lg shadow-red-500/10"
                >
                  Sí, Eliminar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Clear on Active Excel/Image Export Modal */}
        {exportFormat && (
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
              <div className="absolute top-0 left-0 w-full h-1 bg-brand-accent rounded-t-3xl text-center"></div>
              
              <div className="text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-brand-accent/10 text-brand-accent flex items-center justify-center mx-auto">
                  {exportFormat === 'excel' ? <FileSpreadsheet className="w-6 h-6 animate-pulse" /> : <Printer className="w-6 h-6 animate-pulse" />}
                </div>
                <h3 className="text-lg font-black text-white uppercase tracking-tight">Exportar y Cerrar Libro</h3>
                <p className="text-xs text-brand-text-dim/80 font-semibold leading-relaxed">
                  Al exportar el Libro Diario, todos los registros activos se descargarán en formato <span className="text-white font-black">{exportFormat === 'excel' ? 'Excel (.xlsx)' : 'Imagen (.png)'}</span> y se archivarán/limpiarán del panel activo por seguridad contable. ¿Deseas proceder?
                </p>
              </div>

              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => setExportFormat(null)}
                  className="flex-1 py-3.5 bg-white/5 hover:bg-white/10 rounded-2xl text-[10px] font-black text-brand-text-dim uppercase tracking-widest transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="button"
                  onClick={handleConfirmExport}
                  className="flex-1 bg-brand-accent hover:opacity-90 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest transition-all shadow-lg"
                >
                  Confirmar y Descargar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
