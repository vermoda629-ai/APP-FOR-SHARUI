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
import { auth, db, signInWithGoogle, logout } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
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
  const [authLoading, setAuthLoading] = useState(true);
  const [loginError, setLoginError] = useState<string | null>(null);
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
    let unsubProducts: (() => void) | null = null;
    let unsubSales: (() => void) | null = null;
    let unsubLogs: (() => void) | null = null;

    // Auth Listener with Real-Time cloud synchronizers
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthLoading(false);
      
      if (u) {
        setIsSyncing(true);
        setLoginError(null);

        // Subscribing to Products
        const productsQuery = query(collection(db, 'products'), where('ownerId', '==', u.uid));
        unsubProducts = onSnapshot(productsQuery, (snapshot) => {
          const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Product));
          StorageService.setProductsRaw(list);
          setProducts(list);
          setIsSyncing(false);
        }, (err) => {
          console.error("Error con lector de productos:", err);
          setIsSyncing(false);
        });

        // Subscribing to Sales
        const salesQuery = query(collection(db, 'sales'), where('ownerId', '==', u.uid));
        unsubSales = onSnapshot(salesQuery, (snapshot) => {
          const list = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              ...data,
              id: doc.id,
              selectedSize: typeof data.selectedSize === 'object' && data.selectedSize !== null 
                ? String(data.selectedSize.size || '') 
                : String(data.selectedSize || '')
            } as Sale;
          });
          StorageService.setSalesRaw(list);
          setSales(list);
        }, (err) => {
          console.error("Error con lector de ventas:", err);
        });

        // Subscribing to Accounting Logs
        const logsQuery = query(collection(db, 'accounting'), where('ownerId', '==', u.uid));
        unsubLogs = onSnapshot(logsQuery, (snapshot) => {
          const list = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as DailyLogEntry));
          StorageService.setLogsRaw(list);
          setLogs(list);
        }, (err) => {
          console.error("Error con lector del libro diario:", err);
        });

      } else {
        // Clear elements on unauthenticated states
        setProducts([]);
        setSales([]);
        setLogs([]);
        StorageService.setProductsRaw([]);
        StorageService.setSalesRaw([]);
        StorageService.setLogsRaw([]);
        
        if (unsubProducts) unsubProducts();
        if (unsubSales) unsubSales();
        if (unsubLogs) unsubLogs();
      }
    });

    // Clock
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => {
      clearInterval(timer);
      unsubscribe();
      if (unsubProducts) unsubProducts();
      if (unsubSales) unsubSales();
      if (unsubLogs) unsubLogs();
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-brand-accent/10 border border-brand-accent/20 rounded-3xl flex items-center justify-center mx-auto animate-pulse">
            <RefreshCw className="w-8 h-8 text-brand-accent animate-spin" />
          </div>
          <p className="text-xs font-black tracking-[0.2em] uppercase text-brand-text-dim">Cargando Consola SHARUI...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-bg relative overflow-hidden flex items-center justify-center p-4">
        {/* Ambient background neon glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-accent/10 rounded-full blur-[120px] pointer-events-none -z-10" />

        <div className="max-w-md w-full bg-brand-card p-8 rounded-[40px] border border-white/5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] text-center space-y-8 relative overflow-hidden">
          {/* Subtle accent border on top */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-brand-accent to-blue-600"></div>

          <div className="space-y-3">
            <div className="w-16 h-16 bg-brand-accent rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-brand-accent/20">
              <BarChart3 className="text-white w-9 h-9" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight text-white leading-none text-center">SHARUI</h1>
              <p className="text-[10px] text-brand-accent font-black uppercase tracking-[0.3em] mt-2 text-center">Business Intelligence</p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-base font-black text-white uppercase tracking-wider text-center">CONSOLA MULTI-DISPOSITIVO</h2>
            <p className="text-xs text-brand-text-dim/80 leading-relaxed font-semibold text-center">
              Inicia sesión con tu cuenta de Google El almacenamiento local ha sido removido; toda tu información de stock, ventas y registros contables se sincronizará en tiempo real en todos tus dispositivos.
            </p>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="p-4 bg-white/5 border border-white/[0.03] rounded-2xl">
              <div className="w-6 h-6 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 mb-2">
                <Cloud className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-[10px] font-black text-white uppercase tracking-wider">Nube Real-Time</h3>
              <p className="text-[8px] text-brand-text-dim/60 font-bold mt-1">Toda tu información sincronizada al segundo.</p>
            </div>
            <div className="p-4 bg-white/5 border border-white/[0.03] rounded-2xl">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-2">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-[10px] font-black text-white uppercase tracking-wider">Acceso Seguro</h3>
              <p className="text-[8px] text-brand-text-dim/60 font-bold mt-1">Conexión blindada y encriptada por Google Auth.</p>
            </div>
          </div>

          {loginError && (
            <p className="text-[10px] font-black text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20 uppercase tracking-wider text-center">
              ⚠️ {loginError}
            </p>
          )}

          <button 
            type="button"
            onClick={async () => {
              try {
                await signInWithGoogle();
              } catch (err: any) {
                console.error("Error signing in with Google:", err);
                setLoginError("No se pudo iniciar sesión. Vuelve a intentarlo.");
              }
            }}
            className="w-full py-4.5 bg-brand-accent hover:opacity-90 rounded-2xl text-[11px] font-black text-white uppercase tracking-[0.15em] flex items-center justify-center gap-3 transition-all shadow-[0_15px_30px_rgba(59,130,246,0.3)] hover:scale-[1.02] cursor-pointer"
          >
            <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24">
              <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.18 1.15 14.73.5 12 .5 7.4.5 3.51 3.12 1.63 6.94l3.96 3.07C6.54 6.93 9.04 5.04 12 5.04z" />
              <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.51h6.44c-.28 1.48-1.12 2.73-2.38 3.58l3.69 2.87c2.16-1.99 3.74-4.92 3.74-8.61z" />
              <path fill="#FBBC05" d="M5.59 10.01c-.24-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29L1.63 4.65C.59 6.74 0 9.08 0 11.5s.59 4.76 1.63 6.85l3.96-3.07c-.24-.72-.38-1.49-.38-2.29z" />
              <path fill="#34A853" d="M12 23.5c3.24 0 5.97-1.08 7.96-2.92l-3.69-2.87c-1.02.68-2.33 1.11-4.27 1.11-2.96 0-5.46-1.89-6.36-4.48L1.68 17.4c1.88 3.82 5.77 6.1 10.32 6.1z" />
            </svg>
            Acceder con Google
          </button>
        </div>
      </div>
    );
  }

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


