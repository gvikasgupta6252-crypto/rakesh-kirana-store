
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  ShoppingCart, 
  Search, 
  Menu, 
  X, 
  ChevronRight, 
  Phone, 
  MessageCircle, 
  Truck, 
  User as UserIcon,
  LayoutDashboard,
  LogOut,
  Plus, 
  Trash2,
  Edit,
  ArrowUpDown,
  CheckCircle2,
  Image as ImageIcon,
  Upload,
  Settings,
  MapPin,
  Tag,
  Check,
  Star,
  Lock,
  Smartphone,
  Save,
  Info,
  Type
} from 'lucide-react';
import { INITIAL_PRODUCTS, CATEGORIES, WHATSAPP_NUMBER, STORE_PHONE, DELIVERY_FEE, MIN_FREE_DELIVERY, STORE_ADDRESS, VALID_COUPONS } from './constants';
import { Category, Product, CartItem, Order, OrderStatus } from './types';
import { getSmartProductRecommendations } from './services/gemini';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function App() {
  // --- Refs for Smooth Scrolling ---
  const categoriesRef = useRef<HTMLDivElement>(null);
  const aboutRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // --- LocalStorage Helpers ---
  const getSavedData = (key: string, defaultValue: any) => {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultValue;
  };

  // --- State Initialization ---
  const [products, setProducts] = useState<Product[]>(() => getSavedData('rakesh_products', INITIAL_PRODUCTS));
  const [orders, setOrders] = useState<Order[]>(() => getSavedData('rakesh_orders', []));
  const [storeLogo, setStoreLogo] = useState<string | null>(() => localStorage.getItem('rakesh_logo'));
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => getSavedData('rakesh_isLoggedIn', false));
  const [userPhone, setUserPhone] = useState<string>(() => localStorage.getItem('rakesh_userPhone') || '');
  
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'Home' | 'Admin' | 'Cart' | 'Checkout' | 'Orders'>('Home');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'price_asc' | 'price_desc' | 'discount' | 'none'>('none');
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<{code: string, discount: number} | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const WELCOME_MESSAGE = "नमस्ते 😊 Rakesh Kirana Store में आपका स्वागत है। मैं अभी ऑनलाइन हूँ, आप अपना ऑर्डर बता सकते हैं।";

  // --- Persistence Sync ---
  useEffect(() => { localStorage.setItem('rakesh_products', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('rakesh_orders', JSON.stringify(orders)); }, [orders]);
  useEffect(() => { if (storeLogo) localStorage.setItem('rakesh_logo', storeLogo); }, [storeLogo]);
  useEffect(() => { localStorage.setItem('rakesh_isLoggedIn', JSON.stringify(isLoggedIn)); }, [isLoggedIn]);
  useEffect(() => { localStorage.setItem('rakesh_userPhone', userPhone); }, [userPhone]);
  
  const scrollTo = (ref: React.RefObject<HTMLDivElement>) => {
    setActiveTab('Home');
    setIsAdmin(false);
    setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const filteredProducts = useMemo(() => {
    let result = [...products];
    if (selectedCategory !== 'All') {
      result = result.filter(p => p.category === selectedCategory);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.brand.toLowerCase().includes(q) ||
        aiSuggestions.includes(p.id)
      );
    }
    if (sortBy === 'price_asc') result.sort((a, b) => a.price - b.price);
    if (sortBy === 'price_desc') result.sort((a, b) => b.price - a.price);
    if (sortBy === 'discount') result.sort((a, b) => (b.mrp - b.price) - (a.mrp - a.price));
    return result;
  }, [products, selectedCategory, searchQuery, sortBy, aiSuggestions]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length > 3) {
        const suggestions = await getSmartProductRecommendations(searchQuery, products);
        setAiSuggestions(suggestions);
      } else {
        setAiSuggestions([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const handleCheckoutClick = () => {
    if (!isLoggedIn) setShowLoginModal(true);
    else { setActiveTab('Checkout'); setIsCartOpen(false); }
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(0, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const discountAmount = appliedCoupon ? (subtotal * appliedCoupon.discount) / 100 : 0;
  const deliveryCharge = (subtotal - discountAmount) >= MIN_FREE_DELIVERY || (subtotal - discountAmount) === 0 ? 0 : DELIVERY_FEE;
  const total = subtotal - discountAmount + deliveryCharge;

  const handleApplyCoupon = (code: string) => {
    const cleanCode = code.toUpperCase().trim();
    if (VALID_COUPONS[cleanCode]) {
      setAppliedCoupon({ code: cleanCode, discount: VALID_COUPONS[cleanCode] });
      return true;
    }
    return false;
  };

  const placeOrder = (customerData: any) => {
    const newOrder: Order = {
      id: `ORD-${Date.now()}`,
      ...customerData,
      items: cart,
      totalAmount: total,
      status: OrderStatus.Pending,
      createdAt: Date.now()
    };
    setOrders([newOrder, ...orders]);
    setCart([]);
    setAppliedCoupon(null);
    setActiveTab('Orders');
    
    const message = `*Order Confirmation*\n${WELCOME_MESSAGE}\n\n*Order ID: ${newOrder.id}*\nCustomer: ${newOrder.customerName}\nMobile: ${newOrder.mobile}\nTotal: ₹${total.toFixed(0)}\n\n*Items:*\n${newOrder.items.map(i => `- ${i.name} x ${i.quantity}`).join('\n')}\n\n*Address:* ${newOrder.address}`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const Navbar = () => (
    <nav className="sticky top-0 z-50 bg-white shadow-sm border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setActiveTab('Home'); setIsAdmin(false); window.scrollTo({top: 0, behavior: 'smooth'}); }}>
              {storeLogo ? (
                <img src={storeLogo} className="w-10 h-10 rounded-lg object-cover" alt="Store Logo" />
              ) : (
                <div className="bg-green-600 p-2 rounded-lg"><ShoppingCart className="w-6 h-6 text-white" /></div>
              )}
              <span className="text-xl font-bold bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent hidden sm:block">Rakesh Kirana Store</span>
            </div>
            <div className="hidden lg:flex items-center gap-6 border-l pl-6 border-gray-100">
              <button onClick={() => { setActiveTab('Home'); setIsAdmin(false); window.scrollTo({top: 0, behavior: 'smooth'}); }} className="text-sm font-semibold text-gray-600 hover:text-green-600 transition-colors">Home</button>
              <button onClick={() => scrollTo(categoriesRef)} className="text-sm font-semibold text-gray-600 hover:text-green-600 transition-colors">Categories</button>
              <button onClick={() => scrollTo(aboutRef)} className="text-sm font-semibold text-gray-600 hover:text-green-600 transition-colors">About Us</button>
            </div>
          </div>
          <div className="flex-1 max-w-xs mx-4 hidden md:block">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-green-600" />
              <input type="text" placeholder="Search items..." className="w-full pl-9 pr-4 py-1.5 bg-gray-100 border-none rounded-full text-sm focus:ring-2 focus:ring-green-500 transition-all outline-none" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            {isLoggedIn ? (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-green-50 text-green-700">
                <UserIcon className="w-3.5 h-3.5" />
                <span>{userPhone}</span>
                <button onClick={() => { setIsLoggedIn(false); setUserPhone(''); localStorage.removeItem('rakesh_isLoggedIn'); localStorage.removeItem('rakesh_userPhone'); }}><LogOut className="w-3.5 h-3.5 ml-1 cursor-pointer hover:text-red-500" /></button>
              </div>
            ) : (
              <button onClick={() => setShowLoginModal(true)} className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200"><UserIcon className="w-3.5 h-3.5" /> Login</button>
            )}
            <button onClick={() => setIsAdmin(!isAdmin)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${isAdmin ? 'bg-orange-100 text-orange-700 shadow-sm border border-orange-200' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
              {isAdmin ? <LayoutDashboard className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isAdmin ? 'Admin Panel' : 'Admin'}</span>
            </button>
            <button onClick={() => setIsCartOpen(true)} className="relative p-2 text-gray-600 hover:text-green-600 transition-colors">
              <ShoppingCart className="w-5 h-5" />
              {cart.length > 0 && <span className="absolute -top-1 -right-1 bg-green-600 text-white text-[9px] font-bold w-4 h-4 flex items-center justify-center rounded-full">{cart.length}</span>}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );

  const AdminDashboard = () => {
    const [view, setView] = useState<'stats' | 'products' | 'orders' | 'settings'>('stats');
    const [isEditing, setIsEditing] = useState<Product | null>(null);

    const handleUpdateProduct = (p: Product) => {
      setProducts(prev => {
        const exists = prev.find(item => item.id === p.id);
        if (exists) return prev.map(item => item.id === p.id ? p : item);
        return [p, ...prev];
      });
      setIsEditing(null);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file && isEditing) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setIsEditing({ ...isEditing, image: reader.result as string });
        };
        reader.readAsDataURL(file);
      }
    };

    return (
      <div className="max-w-7xl mx-auto px-4 py-10 flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-64 space-y-2">
          <button onClick={() => setView('stats')} className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${view === 'stats' ? 'bg-green-600 text-white shadow-lg' : 'hover:bg-gray-100'}`}><BarChart className="w-5 h-5" /> Analytics</button>
          <button onClick={() => setView('products')} className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${view === 'products' ? 'bg-green-600 text-white shadow-lg' : 'hover:bg-gray-100'}`}><ShoppingCart className="w-5 h-5" /> All Inventory</button>
          <button onClick={() => setView('orders')} className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${view === 'orders' ? 'bg-green-600 text-white shadow-lg' : 'hover:bg-gray-100'}`}><Truck className="w-5 h-5" /> Customer Orders</button>
          <button onClick={() => setView('settings')} className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 transition-all ${view === 'settings' ? 'bg-green-600 text-white shadow-lg' : 'hover:bg-gray-100'}`}><Settings className="w-5 h-5" /> Brand Settings</button>
          <div className="pt-8 border-t"><button onClick={() => setIsAdmin(false)} className="w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 text-red-600 hover:bg-red-50"><LogOut className="w-5 h-5" /> Exit Admin View</button></div>
        </div>

        <div className="flex-1">
          {view === 'products' && (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
               <div className="p-6 border-b flex justify-between items-center">
                 <h3 className="text-xl font-bold">Catalog Management</h3>
                 <button 
                  onClick={() => setIsEditing({ id: Date.now().toString(), name: '', brand: '', category: Category.Grocery, mrp: 0, price: 0, image: 'https://placehold.co/400x400?text=New+Item', stock: 10, weight: '1kg', description: '' })}
                  className="bg-green-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg hover:bg-green-700 transition-all flex items-center gap-2"
                 >
                   <Plus className="w-4 h-4" /> Add New Item
                 </button>
               </div>
               <div className="overflow-x-auto">
                 <table className="w-full text-left text-sm">
                   <thead className="bg-gray-50 text-[10px] uppercase font-bold text-gray-400">
                     <tr>
                       <th className="px-6 py-4">Image</th>
                       <th className="px-6 py-4">Item Name</th>
                       <th className="px-6 py-4">Category</th>
                       <th className="px-6 py-4">Unit</th>
                       <th className="px-6 py-4">Price/MRP</th>
                       <th className="px-6 py-4">Stock</th>
                       <th className="px-6 py-4">Actions</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-50">
                     {products.map(p => (
                       <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                         <td className="px-6 py-4"><img src={p.image} className="w-10 h-10 rounded-lg object-cover border shadow-sm" alt={p.name} /></td>
                         <td className="px-6 py-4"><p className="font-bold text-gray-800">{p.name}</p><p className="text-[10px] text-gray-400 font-bold uppercase">{p.brand}</p></td>
                         <td className="px-6 py-4"><span className="text-xs font-medium text-gray-500">{p.category}</span></td>
                         <td className="px-6 py-4"><span className="text-xs font-bold text-gray-400">{p.weight}</span></td>
                         <td className="px-6 py-4">
                           <div className="flex flex-col">
                             <span className="font-bold text-green-700">₹{p.price}</span>
                             <span className="text-[10px] text-gray-300 line-through">₹{p.mrp}</span>
                           </div>
                         </td>
                         <td className="px-6 py-4 font-bold">{p.stock}</td>
                         <td className="px-6 py-4">
                           <div className="flex gap-2">
                             <button onClick={() => setIsEditing(p)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="Edit"><Edit className="w-4 h-4" /></button>
                             <button onClick={() => { if(confirm(`Delete ${p.name}?`)) setProducts(products.filter(i => i.id !== p.id)) }} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all" title="Delete"><Trash2 className="w-4 h-4" /></button>
                           </div>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
            </div>
          )}

          {view === 'stats' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm"><p className="text-gray-400 text-xs font-bold uppercase mb-1">Total Sales</p><p className="text-3xl font-bold text-green-600">₹{orders.reduce((a,b)=>a+b.totalAmount,0).toFixed(0)}</p></div>
              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm"><p className="text-gray-400 text-xs font-bold uppercase mb-1">Total Orders</p><p className="text-3xl font-bold text-blue-600">{orders.length}</p></div>
              <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm"><p className="text-gray-400 text-xs font-bold uppercase mb-1">Catalog Size</p><p className="text-3xl font-bold text-orange-500">{products.length}</p></div>
            </div>
          )}

          {view === 'settings' && (
             <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6">
                <h3 className="text-xl font-bold">Store Branding</h3>
                <div className="flex flex-col md:flex-row gap-8 items-center">
                  <div className="w-48 h-48 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200 flex items-center justify-center relative group overflow-hidden">
                    {storeLogo ? <img src={storeLogo} className="w-full h-full object-cover" /> : <ImageIcon className="w-12 h-12 text-gray-200" />}
                    <button onClick={() => logoInputRef.current?.click()} className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-all"><Upload className="w-6 h-6 mb-1" /><span className="text-[10px] font-bold uppercase">Change Logo</span></button>
                  </div>
                  <input type="file" ref={logoInputRef} className="hidden" accept="image/*" onChange={(e) => {
                    const f = e.target.files?.[0];
                    if(f){ const r = new FileReader(); r.onloadend = () => setStoreLogo(r.result as string); r.readAsDataURL(f); }
                  }} />
                  <div className="flex-1 space-y-4">
                     <div className="bg-green-50 p-4 rounded-2xl border border-green-100 text-green-700 text-sm font-medium flex gap-3"><Save className="w-5 h-5 shrink-0" /> All branding and inventory changes are automatically saved to your browser and will persist even if you close the tab.</div>
                  </div>
                </div>
             </div>
          )}
        </div>

        {isEditing && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsEditing(null)} />
            <div className="relative bg-white w-full max-w-2xl rounded-3xl p-8 max-h-[90vh] overflow-y-auto shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Edit Product</h2>
                <button onClick={() => setIsEditing(null)} className="p-2 hover:bg-gray-100 rounded-full transition-all"><X className="w-6 h-6 text-gray-400" /></button>
              </div>

              <div className="space-y-8">
                {/* Image Editor */}
                <div className="flex flex-col sm:flex-row gap-6 items-center bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <div className="w-32 h-32 bg-white rounded-2xl border-2 border-gray-200 overflow-hidden relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                    <img src={isEditing.image} className="w-full h-full object-cover" alt="Preview" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all"><Upload className="text-white w-6 h-6" /></div>
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1">Product Photo</p>
                    <p className="text-sm text-gray-500 mb-3">Click on the image to upload a new photo from your device.</p>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageChange} />
                    <button onClick={() => fileInputRef.current?.click()} className="text-xs font-bold text-green-600 border border-green-200 px-4 py-2 rounded-lg hover:bg-green-50 transition-all">Change Image</button>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Full Item Name</label>
                    <input className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl font-bold focus:ring-2 focus:ring-green-500 outline-none transition-all" value={isEditing.name} onChange={e => setIsEditing({...isEditing, name: e.target.value})} placeholder="e.g. Basmati Rice 1kg" />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Brand Name</label>
                    <input className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-all" value={isEditing.brand} onChange={e => setIsEditing({...isEditing, brand: e.target.value})} placeholder="e.g. India Gate" />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Category</label>
                    <select className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-green-500 outline-none transition-all" value={isEditing.category} onChange={(e: any) => setIsEditing({...isEditing, category: e.target.value})}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Unit / Weight (e.g. 1kg, 500ml, 1pcs)</label>
                    <input className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-all" value={isEditing.weight} onChange={e => setIsEditing({...isEditing, weight: e.target.value})} placeholder="1kg / 500ml / 1pcs" />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Stock Quantity</label>
                    <input type="number" className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-all" value={isEditing.stock} onChange={e => setIsEditing({...isEditing, stock: Number(e.target.value)})} />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">MRP (Maximum Retail Price ₹)</label>
                    <input type="number" className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-green-500 outline-none transition-all" value={isEditing.mrp} onChange={e => setIsEditing({...isEditing, mrp: Number(e.target.value)})} />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Your Selling Price (₹)</label>
                    <input type="number" className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl font-bold text-green-700 focus:ring-2 focus:ring-green-500 outline-none transition-all" value={isEditing.price} onChange={e => setIsEditing({...isEditing, price: Number(e.target.value)})} />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Description (Optional)</label>
                    <textarea className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl h-24 focus:ring-2 focus:ring-green-500 outline-none transition-all" value={isEditing.description} onChange={e => setIsEditing({...isEditing, description: e.target.value})} placeholder="Describe the item..." />
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button onClick={() => setIsEditing(null)} className="flex-1 py-4 bg-gray-100 text-gray-600 font-bold rounded-2xl hover:bg-gray-200 transition-all">Cancel</button>
                  <button onClick={() => handleUpdateProduct(isEditing)} className="flex-[2] py-4 bg-green-600 text-white font-bold rounded-2xl shadow-lg shadow-green-100 hover:bg-green-700 transition-all flex items-center justify-center gap-2"><Check className="w-5 h-5" /> Save Product Details</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const OrderHistory = () => {
    const myOrders = orders.filter(o => o.mobile === userPhone);
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
        <h2 className="text-3xl font-bold text-gray-800">My Orders</h2>
        {!isLoggedIn ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300 shadow-sm"><Lock className="w-16 h-16 text-gray-300 mx-auto mb-4" /><p className="text-gray-500 text-lg">Please login to view order history.</p><button onClick={() => setShowLoginModal(true)} className="mt-4 px-8 py-2.5 bg-green-600 text-white rounded-full font-bold shadow-lg shadow-green-100">Login Now</button></div>
        ) : myOrders.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300 shadow-sm"><Truck className="w-16 h-16 text-gray-300 mx-auto mb-4" /><p className="text-gray-500 text-lg">No orders yet.</p><button onClick={() => setActiveTab('Home')} className="mt-4 px-8 py-2.5 bg-green-600 text-white rounded-full font-bold shadow-md">Shop Now</button></div>
        ) : (
          myOrders.map(order => (
            <div key={order.id} className="bg-white p-6 rounded-3xl border shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div><p className="font-bold text-gray-800">Order #{order.id}</p><p className="text-xs text-gray-400 font-medium">{new Date(order.createdAt).toLocaleString()}</p></div>
              <div className="flex gap-3 overflow-x-auto max-w-[200px] py-1">{order.items.slice(0, 3).map(i => <img key={i.id} src={i.image} className="w-8 h-8 rounded-lg border shrink-0" />)}{order.items.length > 3 && <span className="text-[10px] text-gray-400 self-center">+{order.items.length-3}</span>}</div>
              <div className="text-left sm:text-right w-full sm:w-auto"><p className="font-bold text-green-700">₹{order.totalAmount.toFixed(0)}</p><p className="inline-block text-[10px] font-bold bg-blue-50 text-blue-600 px-3 py-1 rounded-full uppercase tracking-widest border border-blue-100 mt-1">{order.status}</p></div>
            </div>
          ))
        )}
      </div>
    );
  };

  const Footer = () => (
    <footer className="bg-gray-900 text-white pt-16 pb-32 md:pb-16 mt-20">
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-12">
        <div className="space-y-4">
          <div className="flex items-center gap-2">{storeLogo ? <img src={storeLogo} className="w-10 h-10 rounded-lg object-cover border border-white/20" /> : <div className="bg-green-600 p-2 rounded-lg"><ShoppingCart className="w-6 h-6 text-white" /></div>}<span className="text-xl font-bold">Rakesh Kirana Store</span></div>
          <p className="text-gray-400 text-sm leading-relaxed">🏪 Sab Kuch Milega Yahan! आपके घर की हर ज़रूरत के लिए बेहतरीन किराना स्टोर। अच्छी क्वालिटी, कम दाम!</p>
          <div className="flex gap-4"><a href={`tel:${STORE_PHONE}`} className="p-3 bg-gray-800 rounded-xl hover:bg-green-600 transition-all shadow-lg shadow-black/40"><Phone className="w-5 h-5" /></a><a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WELCOME_MESSAGE)}`} className="p-3 bg-gray-800 rounded-xl hover:bg-green-500 transition-all shadow-lg shadow-black/40"><MessageCircle className="w-5 h-5" /></a></div>
        </div>
        <div><h4 className="font-bold mb-6 text-lg uppercase tracking-widest text-green-500">Shop Address</h4><p className="text-gray-400 text-sm flex gap-3"><MapPin className="w-6 h-6 text-green-600 shrink-0" /> {STORE_ADDRESS}</p></div>
        <div><h4 className="font-bold mb-6 text-lg uppercase tracking-widest text-green-500">Business Hours</h4><p className="text-gray-400 font-bold">Open Daily: 07:00 AM - 11:00 PM</p></div>
      </div>
      <div className="max-w-7xl mx-auto px-4 mt-16 pt-8 border-t border-gray-800 text-center text-gray-500 text-[10px] font-bold uppercase tracking-widest">© {new Date().getFullYear()} Rakesh Kirana Store. Bhiwandi Area.</div>
    </footer>
  );

  // --- Fix: Component definition for ProductGrid ---
  const ProductGrid = () => (
    <div ref={categoriesRef} className="max-w-7xl mx-auto px-4 pb-20 scroll-mt-20">
      <div className="flex gap-3 overflow-x-auto pb-6 no-scrollbar">
        <button
          onClick={() => setSelectedCategory('All')}
          className={`px-6 py-2 rounded-xl text-xs font-bold transition-all shrink-0 border ${selectedCategory === 'All' ? 'bg-green-600 text-white border-green-600 shadow-lg' : 'bg-white text-gray-500 border-gray-100 hover:border-green-200'}`}
        >
          All Items
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-6 py-2 rounded-xl text-xs font-bold transition-all shrink-0 border ${selectedCategory === cat ? 'bg-green-600 text-white border-green-600 shadow-lg' : 'bg-white text-gray-500 border-gray-100 hover:border-green-200'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="flex justify-between items-center mb-6">
        <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">{filteredProducts.length} Items found</p>
        <select 
          className="bg-white border border-gray-100 rounded-lg px-3 py-1.5 text-xs font-bold text-gray-600 outline-none focus:ring-1 focus:ring-green-500"
          value={sortBy}
          onChange={(e: any) => setSortBy(e.target.value)}
        >
          <option value="none">Default Sort</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="discount">Biggest Savings</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredProducts.map(product => (
          <div key={product.id} className="bg-white rounded-3xl border border-gray-100 overflow-hidden hover:shadow-xl hover:shadow-green-50/50 transition-all group flex flex-col">
            <div className="relative aspect-square overflow-hidden bg-gray-50">
              <img src={product.image} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={product.name} />
              {product.mrp > product.price && (
                <div className="absolute top-4 left-4 bg-orange-500 text-white text-[9px] font-bold px-3 py-1 rounded-full uppercase tracking-tighter shadow-lg">
                  Save ₹{product.mrp - product.price}
                </div>
              )}
              {product.stock < 5 && (
                <div className="absolute top-4 right-4 bg-red-100 text-red-600 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">Only {product.stock} Left</div>
              )}
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{product.brand}</p>
              <h3 className="font-bold text-gray-800 mb-1 leading-snug">{product.name}</h3>
              <p className="text-xs text-gray-500 mb-4 line-clamp-2">{product.description}</p>
              <div className="mt-auto">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xl font-bold text-green-700">₹{product.price}</span>
                  {product.mrp > product.price && <span className="text-sm text-gray-300 line-through font-medium">₹{product.mrp}</span>}
                  <span className="ml-auto text-[10px] font-bold text-gray-400 border border-gray-100 px-2 py-0.5 rounded uppercase">{product.weight}</span>
                </div>
                <button 
                  onClick={() => addToCart(product)}
                  className="w-full bg-gray-50 text-gray-800 font-bold py-3 rounded-2xl hover:bg-green-600 hover:text-white transition-all flex items-center justify-center gap-2 border border-gray-100 hover:border-green-600"
                >
                  <Plus className="w-4 h-4" /> Add to Cart
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {filteredProducts.length === 0 && (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
          <Search className="w-12 h-12 text-gray-200 mx-auto mb-4" />
          <p className="text-gray-400 font-bold">No items found for "{searchQuery}"</p>
          <button onClick={() => setSearchQuery('')} className="mt-4 text-green-600 text-sm font-bold underline underline-offset-4">Clear Search</button>
        </div>
      )}
    </div>
  );

  // --- Fix: Component definition for CartSidebar ---
  const CartSidebar = () => {
    const [couponCode, setCouponCode] = useState('');
    return (
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
        <div className={`absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl transition-transform duration-300 flex flex-col ${isCartOpen ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="p-6 border-b flex justify-between items-center bg-gray-50">
            <h2 className="text-xl font-bold flex items-center gap-2"><ShoppingCart className="w-5 h-5 text-green-600" /> Your Cart ({cart.length})</h2>
            <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-white rounded-full transition-colors"><X className="w-6 h-6 text-gray-400" /></button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {cart.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-200"><ShoppingCart className="w-12 h-12" /></div>
                <p className="text-gray-500 font-bold text-lg mb-2">Cart is empty</p>
                <p className="text-gray-400 text-sm mb-8">Add items to get started!</p>
                <button onClick={() => setIsCartOpen(false)} className="bg-green-600 text-white px-8 py-3 rounded-2xl font-bold shadow-lg shadow-green-100">Browse Items</button>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="flex gap-4 items-center">
                  <img src={item.image} className="w-16 h-16 rounded-xl object-cover border shadow-sm" alt={item.name} />
                  <div className="flex-1">
                    <h4 className="text-sm font-bold text-gray-800 mb-0.5">{item.name}</h4>
                    <p className="text-[10px] text-gray-400 font-bold uppercase mb-2 tracking-tight">{item.weight} • ₹{item.price}/unit</p>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center bg-gray-100 rounded-lg p-1">
                        <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-white rounded-md transition-colors"><Trash2 className="w-3.5 h-3.5 text-red-500" /></button>
                        <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-white rounded-md transition-colors"><Plus className="w-3.5 h-3.5 text-green-600" /></button>
                      </div>
                      <span className="ml-auto font-bold text-sm text-gray-700">₹{(item.price * item.quantity).toFixed(0)}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="p-6 bg-gray-50 border-t space-y-6">
              <div className="space-y-4">
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder="Apply Coupon (e.g. RAKESH15)" 
                    className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold outline-none focus:ring-1 focus:ring-green-500 uppercase"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                  />
                  <button onClick={() => { if(handleApplyCoupon(couponCode)) setCouponCode('') }} className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-green-600 hover:text-green-700 px-2">Apply</button>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold text-gray-500 uppercase tracking-widest"><span>Subtotal</span><span>₹{subtotal.toFixed(0)}</span></div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-xs font-bold text-orange-600 uppercase tracking-widest"><span>Discount ({appliedCoupon.code})</span><span>- ₹{discountAmount.toFixed(0)}</span></div>
                  )}
                  <div className="flex justify-between text-xs font-bold text-gray-500 uppercase tracking-widest">
                    <span>Delivery Fee</span>
                    <span>{deliveryCharge === 0 ? <span className="text-green-600">FREE</span> : `₹${deliveryCharge}`}</span>
                  </div>
                  {deliveryCharge > 0 && (
                    <p className="text-[9px] text-gray-400 text-center bg-white py-1 rounded-lg border border-dashed">Shop for ₹{MIN_FREE_DELIVERY - subtotal} more for FREE Delivery!</p>
                  )}
                  <div className="flex justify-between text-lg font-bold text-green-800 pt-2 border-t mt-2"><span>Total</span><span>₹{total.toFixed(0)}</span></div>
                </div>
              </div>
              <button onClick={handleCheckoutClick} className="w-full bg-green-600 text-white font-bold py-4 rounded-2xl shadow-xl shadow-green-100 hover:bg-green-700 transition-all flex items-center justify-center gap-2">Proceed to Checkout <ChevronRight className="w-5 h-5" /></button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // --- Fix: Component definition for LoginModal ---
  const LoginModal = () => {
    const [phoneInput, setPhoneInput] = useState('');
    const handleLogin = (e: React.FormEvent) => {
      e.preventDefault();
      if (phoneInput.length === 10) {
        setIsLoggedIn(true);
        setUserPhone(phoneInput);
        setShowLoginModal(false);
      }
    };

    return (
      <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setShowLoginModal(false)} />
        <div className="relative bg-white w-full max-w-sm rounded-[2.5rem] p-10 shadow-2xl overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full -mr-16 -mt-16" />
          <div className="relative z-10 text-center">
            <div className="w-16 h-16 bg-green-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-green-100 rotate-12">
              <Smartphone className="w-8 h-8 text-white -rotate-12" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Welcome Back</h2>
            <p className="text-gray-400 text-sm mb-8 font-medium">Please enter your 10-digit mobile number to continue.</p>
            
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400 text-sm">+91</span>
                <input 
                  type="tel" 
                  maxLength={10}
                  className="w-full pl-14 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl text-lg font-bold tracking-[0.2em] outline-none focus:ring-2 focus:ring-green-500 transition-all" 
                  placeholder="0000000000"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ''))}
                  autoFocus
                />
              </div>
              <button 
                type="submit"
                disabled={phoneInput.length !== 10}
                className={`w-full py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${phoneInput.length === 10 ? 'bg-green-600 text-white shadow-xl shadow-green-100 hover:bg-green-700' : 'bg-gray-100 text-gray-300 cursor-not-allowed'}`}
              >
                Continue <ChevronRight className="w-5 h-5" />
              </button>
            </form>
            <p className="mt-8 text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-relaxed">By continuing, you agree to receive order updates on WhatsApp.</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50" ref={topRef}>
      <Navbar />
      <main className="flex-1">
        {isAdmin ? (
          <AdminDashboard />
        ) : (
          <>
            {activeTab === 'Home' && (
              <>
                <div className="max-w-7xl mx-auto px-4 pt-6">
                  <div className="bg-gradient-to-br from-green-600 to-green-800 rounded-3xl p-8 md:p-12 text-white relative overflow-hidden shadow-2xl shadow-green-100">
                    <div className="relative z-10 max-w-lg">
                      <span className="inline-block bg-white/20 backdrop-blur-md px-4 py-1 rounded-full text-[10px] font-bold mb-4 uppercase tracking-widest">📍 Bhiwandi Service Area</span>
                      <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">Sab Kuch Milega Yahan!</h1>
                      <p className="text-white/80 mb-8 font-medium italic">Use Code: <span className="font-bold bg-white text-green-800 px-3 py-1 rounded-lg">RAKESH15</span> to get 15% OFF!</p>
                      <button onClick={() => scrollTo(categoriesRef)} className="bg-white text-green-700 px-10 py-4 rounded-2xl font-bold hover:scale-105 transition-all shadow-xl flex items-center gap-2">Start Shopping <ChevronRight className="w-5 h-5" /></button>
                    </div>
                    <Tag className="absolute -right-12 -bottom-12 w-64 h-64 text-white/5 -rotate-12 pointer-events-none" />
                  </div>
                </div>

                <div ref={aboutRef} className="max-w-7xl mx-auto px-4 py-12 scroll-mt-20">
                   <div className="bg-white p-8 rounded-3xl border border-gray-100 flex flex-col md:flex-row items-center gap-10 shadow-sm hover:shadow-md transition-shadow">
                     <div className="w-full md:w-1/3 bg-gray-50 rounded-2xl overflow-hidden aspect-video flex items-center justify-center relative border shadow-inner">
                        {storeLogo ? <img src={storeLogo} className="w-full h-full object-cover" /> : <div className="text-center p-10 opacity-10"><ShoppingCart className="w-16 h-16 text-green-600 mx-auto" /><p className="text-[10px] font-bold uppercase mt-2">Rakesh Kirana Store</p></div>}
                        <div className="absolute top-4 right-4 bg-green-600 text-white p-2 rounded-full shadow-lg"><Star className="w-4 h-4 fill-current" /></div>
                     </div>
                     <div className="flex-1 space-y-5">
                        <div className="flex items-center gap-2 text-green-600 font-bold uppercase text-[10px] tracking-widest"><Info className="w-4 h-4" /> About Our Store</div>
                        <h2 className="text-3xl font-bold text-gray-800 leading-tight">🏪 Rakesh Kirana Store – 📍 सब कुछ मिलेगा यहाँ!</h2>
                        <p className="text-gray-600 leading-relaxed text-sm font-medium">यहाँ आपको मिलता है ताज़ा और शुद्ध किराना सामान, घर की ज़रूरतें, और बहुत कुछ। 🛒 हम क्वालिटी और भरोसे का वादा करते हैं। ✅ लोकल डिलीवरी सुविधा और बेस्ट ऑफर्स के लिए अभी ऑर्डर करें!</p>
                        <div className="flex flex-wrap gap-3 pt-2">
                           <span className="px-4 py-2 bg-green-50 text-green-700 text-[10px] font-bold rounded-xl border border-green-100 flex items-center gap-2 shadow-sm"><CheckCircle2 className="w-4 h-4" /> Fresh Stock Only</span>
                           <span className="px-4 py-2 bg-orange-50 text-orange-700 text-[10px] font-bold rounded-xl border border-orange-100 flex items-center gap-2 shadow-sm"><Tag className="w-4 h-4" /> Best Price Guarantee</span>
                        </div>
                     </div>
                   </div>
                </div>

                <div className="max-w-7xl mx-auto px-4 mb-6"><h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2"><ArrowUpDown className="w-6 h-6 text-green-600" /> Item Categories</h2></div>
                <ProductGrid />
              </>
            )}
            {activeTab === 'Checkout' && (
               <div className="max-w-4xl mx-auto px-4 py-10">
                  <h2 className="text-3xl font-bold mb-8 text-gray-800">Final Order Details</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm space-y-5">
                        <label className="block space-y-1"><span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Your Full Name</span><input className="w-full p-3 bg-gray-50 border rounded-2xl outline-none focus:ring-1 focus:ring-green-500" placeholder="Full Name" /></label>
                        <label className="block space-y-1"><span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Mobile</span><input className="w-full p-3 bg-gray-200 border rounded-2xl" value={userPhone} readOnly /></label>
                        <label className="block space-y-1"><span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Delivery Address</span><textarea className="w-full p-3 bg-gray-50 border rounded-2xl h-24 outline-none focus:ring-1 focus:ring-green-500" placeholder="Street Name, House No, Bhiwandi..." /></label>
                        <button onClick={() => placeOrder({customerName: 'Guest', mobile: userPhone, address: 'Bhiwandi'})} className="w-full bg-green-600 text-white font-bold py-4 rounded-2xl shadow-xl hover:bg-green-700 transition-all flex items-center justify-center gap-2"><MessageCircle className="w-5 h-5" /> Confirm on WhatsApp</button>
                     </div>
                     <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm h-fit">
                        <h3 className="font-bold mb-4 uppercase text-xs text-gray-400">Bill Summary</h3>
                        <div className="flex justify-between items-center text-3xl font-bold text-green-800"><span>Grand Total</span><span>₹{total.toFixed(0)}</span></div>
                        <p className="text-[10px] text-gray-400 mt-4 text-center">Cash on Delivery (COD) Only</p>
                     </div>
                  </div>
               </div>
            )}
            {activeTab === 'Orders' && <OrderHistory />}
          </>
        )}
      </main>

      <Footer />
      <div className={`fixed inset-0 z-[120] ${isCartOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'} transition-opacity`}><CartSidebar /></div>
      {showLoginModal && <LoginModal />}

      <div className="fixed right-6 bottom-10 z-[50] flex flex-col gap-4">
        <a href={`tel:${STORE_PHONE}`} className="bg-blue-600 text-white p-4 rounded-2xl shadow-2xl hover:scale-110 transition-all border-b-4 border-blue-800 active:translate-y-1 active:border-b-0"><Phone className="w-6 h-6" /></a>
        <a href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WELCOME_MESSAGE)}`} className="bg-green-500 text-white p-4 rounded-2xl shadow-2xl hover:scale-110 transition-all border-b-4 border-green-700 active:translate-y-1 active:border-b-0"><MessageCircle className="w-6 h-6" /></a>
      </div>
    </div>
  );
}
