/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'motion/react';
import { 
  BarChart3, 
  Package, 
  BookOpen, 
  ShoppingCart, 
  Users, 
  Plus, 
  TrendingUp, 
  Database, 
  Cpu, 
  MapPin, 
  Clock,
  LogOut,
  ChevronRight
} from 'lucide-react';
import { Section, Product, DailyLogEntry, Sale } from './types';
import { StorageService } from './lib/storage';
import { auth, signInWithGoogle, logout } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { cn } from './lib/utils';
import { 
  Cloud,
  CloudOff,
  RefreshCw,
  LayoutDashboard,
  ShieldCheck,
  LogIn,
  Maximize,
  Minimize
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Section Components
import InventorySection from './components/InventorySection';
import AccountingSection from './components/AccountingSection';
import SalesSection from './components/SalesSection';
import CustomersSection from './components/CustomersSection';

// Separate components for sections will be imported or defined here
// For brevity in one large edit, I'll define them in subsequent steps or here if possible
// Let's start with the Core App Layout

import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>('PANEL');
  const [isNavVisible, setIsNavVisible] = useState(true);
  const { scrollY } = useScroll();
  const lastScrollY = useRef(0);

  // Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [logs, setLogs] = useState<DailyLogEntry[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Auth State
  const [user, setUser] = useState<User | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error("Error al activar pantalla completa:", err);
      });
    } else {
      document.exitFullscreen().catch((err) => {
        console.error("Error al salir de pantalla completa:", err);
      });
    }
  };

  useEffect(() => {
    // Initial Load (Local)
    setProducts(StorageService.getProducts());
    setLogs(StorageService.getLogs());
    setSales(StorageService.getSales());

    // Auth Listener
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        setIsSyncing(true);
        const data = await StorageService.syncAll(u.uid);
        if (data) {
          setProducts(data.products);
          setSales(data.sales);
          setLogs(data.logs);
        }
        setIsSyncing(false);
      }
    });

    // Clock
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, []);

  // Handle Scroll to hide/show nav
  useMotionValueEvent(scrollY, "change", (latest) => {
    const diff = latest - lastScrollY.current;
    if (Math.abs(diff) > 5) {
      if (diff > 0 && latest > 50) {
        setIsNavVisible(false);
      } else {
        setIsNavVisible(true);
      }
    }
    lastScrollY.current = latest;
  });

  const renderSection = () => {
    switch(activeSection) {
      case 'PANEL': return (
        <PanelSection 
          products={products} 
          logs={logs} 
          sales={sales} 
          currentTime={currentTime} 
          user={user} 
          isSyncing={isSyncing}
          isFullscreen={isFullscreen}
          toggleFullscreen={toggleFullscreen}
        />
      );
      case 'INVENTARIO': return <InventorySection products={products} setProducts={(p) => { setProducts(p); }} sales={sales} />;
      case 'LIBRO': return <AccountingSection logs={logs} setLogs={(l) => { setLogs(l); }} />;
      case 'VENTAS': return <SalesSection sales={sales} setSales={(s) => { setSales(s); }} products={products} />;
      case 'CLIENTES': return <CustomersSection sales={sales} />;
      default: return <PanelSection products={products} logs={logs} sales={sales} currentTime={currentTime} user={user} isSyncing={isSyncing} isFullscreen={isFullscreen} toggleFullscreen={toggleFullscreen} />;
    }
  };

  return (
    <div className="min-h-screen pb-40 bg-brand-bg text-brand-text selection:bg-brand-accent selection:text-white overflow-x-hidden">
      <div className="fixed top-0 left-0 w-full h-[500px] bg-gradient-to-b from-brand-accent/10 to-transparent pointer-events-none -z-10" />

      <main className="max-w-full lg:max-w-7xl mx-auto px-4 pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {renderSection()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Floating Navigation - Optimized for Redmi Note (Tall Screen) */}
      <AnimatePresence>
        {isNavVisible && (
          <motion.nav
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 glass rounded-3xl p-1.5 flex items-center gap-1 shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 border border-white/5 w-[92%] max-w-[400px]"
          >
            <NavItem active={activeSection === 'PANEL'} icon={<BarChart3 className="w-5 h-5" />} label="PANEL" onClick={() => setActiveSection('PANEL')} />
            <NavItem active={activeSection === 'INVENTARIO'} icon={<Package className="w-5 h-5" />} label="STOCK" onClick={() => setActiveSection('INVENTARIO')} />
            <NavItem active={activeSection === 'LIBRO'} icon={<BookOpen className="w-5 h-5" />} label="LIBRO" onClick={() => setActiveSection('LIBRO')} />
            <NavItem active={activeSection === 'VENTAS'} icon={<ShoppingCart className="w-5 h-5" />} label="VENTAS" onClick={() => setActiveSection('VENTAS')} />
            <NavItem active={activeSection === 'CLIENTES'} icon={<Users className="w-5 h-5" />} label="INFO" onClick={() => setActiveSection('CLIENTES')} />
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavItem({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex-1 flex flex-col items-center justify-center gap-0.5 py-3 rounded-[20px] transition-all duration-500",
        active 
          ? "bg-brand-accent text-white shadow-[0_5px_15px_rgba(59,130,246,0.4)] scale-100" 
          : "text-brand-text-dim hover:text-white scale-90 opacity-60"
      )}
    >
      {icon}
      <span className="text-[9px] font-black tracking-tighter leading-none">{label}</span>
      {active && <motion.div layoutId="nav-dot" className="w-1 h-1 bg-white rounded-full mt-0.5" />}
    </button>
  );
}

// --- PANEL SECTION WITH CHARTS ---
function PanelSection({ 
  products, 
  logs, 
  sales, 
  currentTime,
  user,
  isSyncing,
  isFullscreen,
  toggleFullscreen
}: { 
  products: Product[], 
  logs: DailyLogEntry[], 
  sales: Sale[], 
  currentTime: Date,
  user: User | null,
  isSyncing: boolean,
  isFullscreen: boolean,
  toggleFullscreen: () => void
}) {
  const totalProductSizes = products.reduce((acc, p) => acc + p.sizes.length, 0);
  const totalSold = sales.filter(s => s.status === 'Compra').length;
  const totalUnits = Math.max(0, totalProductSizes - totalSold);
  const totalIncome = logs.filter(l => l.category === 'Ingresos').reduce((acc, l) => acc + l.amount, 0);
  const totalExpense = logs.filter(l => l.category !== 'Ingresos').reduce((acc, l) => acc + l.amount, 0);
  const balance = totalIncome - totalExpense;
  const uniqueClients = new Set(sales.map(s => `${s.clientName}-${s.whatsapp}`)).size;

  // Chart Data: Sales by City
  const cityData = Object.entries(
    sales.reduce((acc, s) => {
      acc[s.city] = (acc[s.city] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }));

  // Chart Data: Sales Trend (by Date)
  const salesTrend = Object.entries(
    sales.reduce((acc, s) => {
      acc[s.date] = (acc[s.date] || 0) + s.price;
      return acc;
    }, {} as Record<string, number>)
  ).map(([date, amount]) => ({ date, amount })).sort((a,b) => a.date.localeCompare(b.date));

  const COLORS = ['#3b82f6', '#ec4899', '#f59e0b', '#10b981', '#8b5cf6'];

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-accent rounded-2xl flex items-center justify-center shadow-lg shadow-brand-accent/20">
            <BarChart3 className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white leading-none">SHARUI</h1>
            <p className="text-[10px] text-brand-text-dim/60 font-bold uppercase tracking-[0.2em] mt-1 italic">Business intelligence</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
           <button 
             onClick={toggleFullscreen}
             className="flex items-center gap-2 bg-white/5 hover:bg-white/10 px-3 py-2 rounded-xl text-[10px] font-black text-brand-text-dim transition-colors"
             title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
           >
             {isFullscreen ? (
               <>
                 <span className="hidden sm:inline">VENTANA</span>
                 <Minimize className="w-3.5 h-3.5 text-brand-accent animate-pulse" />
               </>
             ) : (
               <>
                 <span className="hidden sm:inline">PANTALLA COMPLETA</span>
                 <Maximize className="w-3.5 h-3.5 text-brand-accent hover:scale-110 transition-transform" />
               </>
             )}
           </button>
           {user ? (
             <button 
               onClick={logout}
               className="flex items-center gap-2 bg-white/5 px-3 py-2 rounded-xl text-[10px] font-black text-brand-text-dim hover:text-red-400 transition-colors"
             >
               <img src={user.photoURL || ''} alt="" className="w-4 h-4 rounded-full" />
               <span className="hidden sm:inline">SALIR</span>
               <LogOut className="w-3 h-3" />
             </button>
           ) : (
             <button 
               onClick={signInWithGoogle}
               className="flex items-center gap-2 bg-brand-accent px-4 py-2 rounded-xl text-[10px] font-black text-white shadow-lg"
             >
               <LogIn className="w-3 h-3" />
               ACCEDER / SYNC
             </button>
           )}
        </div>
      </header>

      {/* Sync Status Bar */}
      <AnimatePresence>
        {user && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            className="overflow-hidden"
          >
            <div className={cn(
              "p-4 rounded-2xl border flex items-center justify-between mb-4 transition-all",
              isSyncing ? "bg-amber-500/10 border-amber-500/20" : "bg-emerald-500/10 border-emerald-500/20"
            )}>
              <div className="flex items-center gap-3">
                {isSyncing ? (
                  <RefreshCw className="w-4 h-4 text-amber-500 animate-spin" />
                ) : (
                  <Cloud className="w-4 h-4 text-emerald-500" />
                )}
                <div>
                  <p className="text-[10px] font-black text-white uppercase tracking-widest">
                    {isSyncing ? 'Sincronizando con la nube...' : 'Sincronizado con éxito'}
                  </p>
                  <p className="text-[9px] text-brand-text-dim font-bold">
                    Tus datos están seguros y accesibles en todos tus dispositivos.
                  </p>
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-500 opacity-50" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Stock Total" value={`${totalUnits} ud.`} icon={<Package className="text-blue-400 w-4 h-4" />} />
        <StatCard label="Caja Gral." value={`${balance.toFixed(0)} Bs.`} icon={<BookOpen className="text-emerald-400 w-4 h-4" />} />
        <StatCard label="Ventas" value={`${sales.length} tr.`} icon={<ShoppingCart className="text-amber-400 w-4 h-4" />} />
        <StatCard label="Clientes" value={`${uniqueClients} act.` } icon={<Users className="text-purple-400 w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sales Trend Chart */}
        <div className="bg-brand-card p-5 rounded-3xl border border-white/5 relative overflow-hidden">
          <h3 className="text-xs font-black text-brand-text-dim uppercase tracking-widest mb-6 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-brand-accent" /> Histórico de Ingresos
          </h3>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesTrend}>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#151b2d', border: 'none', borderRadius: '12px', fontSize: '10px' }}
                  itemStyle={{ color: '#3b82f6' }}
                />
                <Line type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* City Distribution Chart */}
        <div className="bg-brand-card p-5 rounded-3xl border border-white/5 relative overflow-hidden">
          <h3 className="text-xs font-black text-brand-text-dim uppercase tracking-widest mb-6 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-brand-accent" /> Destinos de Venta
          </h3>
          <div className="h-[200px] w-full flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={cityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {cityData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ backgroundColor: '#151b2d', border: 'none', borderRadius: '12px', fontSize: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-1/3 space-y-1">
               {cityData.slice(0, 3).map((d, i) => (
                 <div key={i} className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                   <p className="text-[10px] font-bold text-white truncate">{d.name}</p>
                 </div>
               ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="pt-4 flex flex-col gap-4 text-[9px] font-black text-brand-text-dim/40 tracking-wider">
        <div className="flex justify-between items-center border-b border-white/5 pb-2">
          <span>{currentTime.toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          <span className="text-brand-accent italic">SHARUI V2.5 MOBILE-OPTIMIZED</span>
        </div>
      </footer>
    </div>
  );
}

function StatCard({ label, value, icon, trend }: { label: string, value: string, icon: React.ReactNode, trend?: 'up' | 'down' }) {
  return (
    <div className="bg-brand-card p-6 rounded-2xl border border-white/5 card-hover shadow-xl">
      <div className="flex justify-between items-start mb-4">
        <div className="p-3 bg-white/5 rounded-xl">{icon}</div>
        {trend && (
          <span className={cn(
            "text-xs font-bold px-2 py-1 rounded-lg",
            trend === 'up' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
          )}>
            {value}
          </span>
        )}
      </div>
      <div>
        <p className="text-brand-text-dim text-sm font-medium mb-1">{label}</p>
        <p className="text-2xl font-bold text-white tracking-tight">{trend ? 'Crecimiento' : value}</p>
      </div>
    </div>
  );
}


