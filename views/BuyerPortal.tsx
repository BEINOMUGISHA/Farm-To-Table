import React, { useState, useMemo, useEffect } from 'react';
import { Button } from '../components/Button';
import { Product, QCStatus, CartItem, Review, NotificationItem, UserProfile, Address, ActivityLog, Order, PaymentMethod } from '../types';
import { analyzeQCImage, verifyIdentityDocument } from '../services/geminiService';
import { supabase, isSupabaseConfigured } from '../services/supabaseClient';
import { ShoppingCart, AlertOctagon, ChevronRight, Camera, Filter, ShoppingBag, Trash2, Plus, Minus, Crown, User, Check, Star, X, Heart, Bell, Search, MapPin, Clock, Settings, LogOut, Shield, Mail, Smartphone, Globe, Lock, History, CreditCard, Bitcoin, QrCode, Landmark, Banknote, Wallet, ArrowUpDown, Database, Copy, Truck, Calendar, ShieldCheck, ScanFace, Upload } from 'lucide-react';

const PREMIUM_WHITELIST = ['vip@hotel.com', 'chef@restaurant.ug', 'premium@buyer.com'];
const HIGH_VALUE_THRESHOLD = 1000000; // 1M UGX trigger for KYC

export const BuyerPortal: React.FC = () => {
  // Navigation & View State
  const [activeView, setActiveView] = useState<'market' | 'orders' | 'cart' | 'wishlist' | 'account'>('market');
  
  // Auth State
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authStep, setAuthStep] = useState<'login' | 'register' | 'mfa'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [isLoadingAuth, setIsLoadingAuth] = useState(false);

  // User Profile State
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // KYC Verification State
  const [showKYCModal, setShowKYCModal] = useState(false);
  const [kycStep, setKycStep] = useState<'upload' | 'analyzing' | 'result'>('upload');
  const [kycFile, setKycFile] = useState<File | null>(null);
  const [kycPreview, setKycPreview] = useState<string | null>(null);
  const [kycAnalysis, setKycAnalysis] = useState<string | null>(null);
  const [isVerifyingIdentity, setIsVerifyingIdentity] = useState(false);
  const [kycSuccess, setKycSuccess] = useState(false);

  // Payment State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod>('mobile_money');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'select' | 'success'>('select');
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [momoProvider, setMomoProvider] = useState<'MTN' | 'Airtel' | null>(null);
  const [momoPhoneNumber, setMomoPhoneNumber] = useState('');
  
  // Payment Method Specific States
  const [isPaypalConnecting, setIsPaypalConnecting] = useState(false);
  const [paypalConnected, setPaypalConnected] = useState(false);
  const [copiedCrypto, setCopiedCrypto] = useState(false);

  // QC / Reporting State
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [selectedOrderForReport, setSelectedOrderForReport] = useState<string | null>(null);
  const [reportFile, setReportFile] = useState<File | null>(null);
  const [reportPreview, setReportPreview] = useState<string | null>(null);
  const [reportAnalysis, setReportAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Review & Product Detail State
  const [viewProduct, setViewProduct] = useState<Product | null>(null);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');

  // Cart & Wishlist State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedFarmer, setSelectedFarmer] = useState<string>('All');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isUsingSupabase, setIsUsingSupabase] = useState(false);

  // Notifications State
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    { id: '1', title: 'Welcome Gift', message: 'Thanks for joining! Here is a 5% discount on your first order.', type: 'offer', read: false, timestamp: 'Just now' },
  ]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Products Data - Initial Mock Data
  const [products, setProducts] = useState<Product[]>([
    { 
      id: '1', 
      name: 'Fresh Tomatoes', 
      category: 'Vegetables', 
      farmer: 'Kampala Farms A', 
      price: 4000, 
      quantity: 200, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=10', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-24',
      reviews: [
        { id: 'r1', author: 'Sarah K.', rating: 5, comment: 'Extremely fresh and ripe!', date: '2023-10-25' },
        { id: 'r2', author: 'Hotel Africana', rating: 4, comment: 'Good quality, fast delivery.', date: '2023-10-24' }
      ]
    },
    { 
      id: '2', 
      name: 'Irish Potatoes', 
      category: 'Tubers', 
      farmer: 'Mubende Coop', 
      price: 3500, 
      quantity: 500, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=11', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-23',
      reviews: []
    },
    { 
      id: '3', 
      name: 'Green Peppers', 
      category: 'Vegetables', 
      farmer: 'Jinja Greens', 
      price: 6000, 
      quantity: 50, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=12', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-25',
      reviews: [
        { id: 'r3', author: 'Chef John', rating: 5, comment: 'Perfect for my salads.', date: '2023-10-26' }
      ]
    },
    { 
      id: '4', 
      name: 'Passion Fruit', 
      category: 'Fruits', 
      farmer: 'Kampala Farms A', 
      price: 5000, 
      quantity: 150, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=13', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-26' 
    },
    { 
      id: '5', 
      name: 'Maize Flour', 
      category: 'Grains', 
      farmer: 'Mubende Coop', 
      price: 2500, 
      quantity: 1000, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=14', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-20' 
    },
    {
      id: '6',
      name: 'Nambale Beans',
      category: 'Legumes',
      farmer: 'Jinja Greens', 
      price: 3000, 
      quantity: 500, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=15',
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-22'
    },
    {
      id: '7',
      name: 'Local Chicken Eggs',
      category: 'Poultry',
      farmer: 'Kampala Farms A', 
      price: 12000, 
      quantity: 100, 
      unit: 'Trays', 
      imageUrl: 'https://picsum.photos/400/300?random=16', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-27'
    },
    {
      id: '8',
      name: 'Fresh Milk',
      category: 'Dairy',
      farmer: 'Mbarara Diary', 
      price: 2000, 
      quantity: 200, 
      unit: 'Liters', 
      imageUrl: 'https://picsum.photos/400/300?random=17', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-27'
    },
    {
      id: '9',
      name: 'Robusta Coffee',
      category: 'Cash Crops',
      farmer: 'Mbale Growers', 
      price: 15000, 
      quantity: 50, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=18', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-15'
    },
    {
      id: '10',
      name: 'Dried Chili',
      category: 'Spices',
      farmer: 'Jinja Greens', 
      price: 20000, 
      quantity: 20, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=19', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-10'
    },
    {
      id: '11',
      name: 'Groundnuts (G-Nuts)',
      category: 'Legumes',
      farmer: 'Gulu Coop', 
      price: 6000, 
      quantity: 300, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=20', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-20'
    },
    {
      id: '12',
      name: 'Tilapia Fish',
      category: 'Fisheries',
      farmer: 'Lake Victoria Catch', 
      price: 10000, 
      quantity: 100, 
      unit: 'Kg', 
      imageUrl: 'https://picsum.photos/400/300?random=21', 
      qcStatus: QCStatus.PASSED, 
      harvestDate: '2023-10-27'
    }
  ]);

  // Load Products from Supabase on Mount
  useEffect(() => {
    const fetchSupabaseProducts = async () => {
      if (!isSupabaseConfigured() || !supabase) {
        console.log('Supabase not configured, using mock data');
        return;
      }

      setIsLoadingProducts(true);
      try {
        const { data, error } = await supabase.from('products').select('*');
        
        if (error) {
          console.error('Error fetching products from Supabase:', error);
          // Fallback to mock data is automatic since we initialized state with it
        } else if (data && data.length > 0) {
          console.log('Loaded products from Supabase:', data);
          // Transform Supabase data to match Product interface if needed
          const mappedProducts: Product[] = data.map((item: any) => ({
            id: item.id,
            name: item.name,
            category: item.category,
            farmer: item.farmer,
            price: Number(item.price),
            quantity: Number(item.quantity),
            unit: item.unit,
            imageUrl: item.image_url || 'https://picsum.photos/400/300?random=' + item.id,
            qcStatus: item.qc_status as QCStatus || QCStatus.PENDING,
            harvestDate: item.harvest_date,
            reviews: [] // Default empty reviews if not joined
          }));
          setProducts(mappedProducts);
          setIsUsingSupabase(true);
        }
      } catch (err) {
        console.error('Unexpected error fetching products:', err);
      } finally {
        setIsLoadingProducts(false);
      }
    };

    fetchSupabaseProducts();
  }, []);

  // Helper Functions
  const getAverageRating = (reviews: Review[] | undefined) => {
    if (!reviews || reviews.length === 0) return 0;
    return reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
  };

  const renderStars = (rating: number, size = "w-4 h-4") => {
    return (
      <div className="flex text-amber-400">
        {[...Array(5)].map((_, i) => (
          <Star 
            key={i} 
            className={`${size} ${i < Math.round(rating) ? 'fill-current' : 'text-slate-300'}`} 
          />
        ))}
      </div>
    );
  };

  // Derived Filters (Sorted)
  const categories = useMemo(() => {
    const uniqueCategories = [...new Set(products.map(p => p.category))];
    return uniqueCategories.sort();
  }, [products]);

  const farmers = useMemo(() => {
    const uniqueFarmers = [...new Set(products.map(p => p.farmer))];
    return uniqueFarmers.sort();
  }, [products]);

  const filteredProducts = useMemo(() => {
    // 1. Filter
    let result = products.filter(p => {
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesFarmer = selectedFarmer === 'All' || p.farmer === selectedFarmer;
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.category.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesFarmer && matchesSearch;
    });

    // 2. Sort
    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'name':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'popularity':
        result.sort((a, b) => {
          const rA = getAverageRating(a.reviews);
          const rB = getAverageRating(b.reviews);
          return rB - rA; // High to Low
        });
        break;
      case 'newest':
      default:
        // Sort by harvest date descending (newest first)
        result.sort((a, b) => new Date(b.harvestDate).getTime() - new Date(a.harvestDate).getTime());
        break;
    }

    return result;
  }, [products, selectedCategory, selectedFarmer, searchQuery, sortBy]);

  // Mock Orders
  const [orders, setOrders] = useState<Order[]>([
    { id: 'ORD-102', date: '2023-10-26', items: '20kg Tomatoes', status: 'Delivered', total: 80000, paymentMethod: 'mobile_money' },
    { id: 'ORD-099', date: '2023-10-20', items: '50kg Potatoes', status: 'Delivered', total: 175000, paymentMethod: 'card' },
  ]);

  // Auth Functions
  const handleLoginStart = () => {
    setAuthStep('login');
    setAuthEmail('');
    setAuthName('');
    setAuthPassword('');
    setShowAuthModal(true);
  };

  const handleAuthSubmit = async () => {
    if (!authEmail) return;
    if (authStep === 'register' && !authName.trim()) return;

    setIsLoadingAuth(true);
    
    // Attempt Supabase Auth if configured
    if (isSupabaseConfigured() && supabase) {
      try {
        let result;
        if (authStep === 'register') {
           result = await supabase.auth.signUp({ email: authEmail, password: authPassword || 'password123' });
        } else {
           // For demo, just simulate login or use OTP
           result = await supabase.auth.signInWithOtp({ email: authEmail });
        }
        
        if (result.error) {
          console.warn('Supabase Auth Error:', result.error.message);
          // Fallback to mock on error for demo purposes
        } else {
           console.log('Supabase Auth Action Successful');
        }
      } catch (e) {
        console.error(e);
      }
    }

    // Continue with simulation for demo UX continuity
    setTimeout(() => {
       setIsLoadingAuth(false);
       setAuthStep('mfa');
    }, 1000);
  };

  const handleOtpVerify = () => {
    setIsLoadingAuth(true);
    setTimeout(() => {
      // Mock User Data creation
      const nameToUse = authName.trim() || authEmail.split('@')[0];
      const isRegistration = authName !== '';

      const newUser: UserProfile = {
        id: 'u-' + Math.floor(Math.random() * 1000),
        name: nameToUse,
        email: authEmail,
        isPremium: PREMIUM_WHITELIST.includes(authEmail),
        isVerified: false,
        verificationStatus: 'unverified',
        addresses: [
          { id: 'a1', label: 'Home', street: 'Plot 45, Ntinda Road', city: 'Kampala', phone: '+256 772 123456', isDefault: true }
        ],
        recentActivity: [
           { id: 'l1', action: 'login', details: isRegistration ? 'Account Created' : 'Logged in from Web', timestamp: 'Just now' }
        ]
      };
      
      setUserProfile(newUser);
      setIsLoggedIn(true);
      setShowAuthModal(false);
      setIsLoadingAuth(false);
      
      const successMessage = isRegistration 
        ? 'Account successfully created and verified!' 
        : 'Welcome back to Farm-to-Table Uganda.';
      
      setNotifications(prev => [
        { id: 'auth-success', title: isRegistration ? 'Registration Complete' : 'Login Successful', message: successMessage, type: 'info', read: false, timestamp: 'Now' },
        ...prev
      ]);
    }, 1500);
  };

  const handleSocialLogin = (provider: string) => {
    setIsLoadingAuth(true);
    setTimeout(() => {
      setAuthEmail(`${provider.toLowerCase()}@user.com`);
      setAuthName(`${provider} User`); // Mock name for social login
      setIsLoadingAuth(false);
      setAuthStep('mfa'); 
    }, 1000);
  };

  const logout = async () => {
    if (isSupabaseConfigured() && supabase) {
      await supabase.auth.signOut();
    }
    setIsLoggedIn(false);
    setUserProfile(null);
    setActiveView('market');
  };

  // Activity Tracking
  const logActivity = (action: ActivityLog['action'], details: string) => {
    if (!userProfile) return;
    const newLog: ActivityLog = {
      id: `act-${Date.now()}`,
      action,
      details,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setUserProfile(prev => prev ? { ...prev, recentActivity: [newLog, ...prev.recentActivity].slice(0, 10) } : null);
  };

  const handleProductView = (p: Product) => {
    setViewProduct(p);
    logActivity('viewed', `Viewed product: ${p.name}`);
  };

  // Address Management
  const addAddress = () => {
    if (!userProfile) return;
    const newAddr: Address = {
      id: `addr-${Date.now()}`,
      label: 'New Address',
      street: '',
      city: 'Kampala',
      phone: '',
      isDefault: false
    };
    setUserProfile({ ...userProfile, addresses: [...userProfile.addresses, newAddr] });
  };

  const deleteAddress = (id: string) => {
    if (!userProfile) return;
    setUserProfile({ ...userProfile, addresses: userProfile.addresses.filter(a => a.id !== id) });
  };

  // Cart Functions
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    logActivity('ordered', `Added to cart: ${product.name}`);
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.product.id === productId) {
        const newQuantity = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQuantity };
      }
      return item;
    }));
  };

  const clearCart = () => setCart([]);

  const handleCheckout = () => {
    if (!isLoggedIn) {
      handleLoginStart();
      return;
    }
    
    // Check High Value Order for KYC
    if (cartTotal >= HIGH_VALUE_THRESHOLD && !userProfile?.isVerified) {
        setShowKYCModal(true);
        return;
    }

    // Open Payment Modal
    setPaymentStep('select');
    setShowPaymentModal(true);
    setPaypalConnected(false); // Reset paypal state on new checkout
  };

  const handlePaypalLogin = () => {
    setIsPaypalConnecting(true);
    setTimeout(() => {
      setIsPaypalConnecting(false);
      setPaypalConnected(true);
    }, 1500);
  };

  const handleCopyCrypto = () => {
    navigator.clipboard.writeText('TQn9Y2khS7Rz9Jg5M4X3V2b1N0m9L8k7J6');
    setCopiedCrypto(true);
    setTimeout(() => setCopiedCrypto(false), 2000);
  };

  const handlePaymentComplete = () => {
    setIsProcessingPayment(true);
    
    // Simulate payment delay
    setTimeout(() => {
      const orderId = `ORD-${Math.floor(Math.random() * 1000)}`;
      const total = cartTotal;
      const itemsDescription = cart.map(i => `${i.quantity}${i.product.unit} ${i.product.name}`).join(', ');
      
      const newOrder: Order = {
        id: orderId,
        date: new Date().toISOString().split('T')[0],
        items: itemsDescription.length > 30 ? itemsDescription.substring(0, 30) + '...' : itemsDescription,
        status: 'Processing',
        total: total,
        paymentMethod: selectedPaymentMethod
      };

      setOrders([newOrder, ...orders]);
      setLastOrder(newOrder); // Store details for confirmation screen
      logActivity('ordered', `Placed order #${orderId} using ${selectedPaymentMethod.replace('_', ' ')}`);
      clearCart();
      setIsProcessingPayment(false);
      setPaymentStep('success'); // Show confirmation screen instead of closing
      // Don't close modal or change view yet
      
      setNotifications(prev => [
        { id: `pay-${Date.now()}`, title: 'Payment Successful', message: `Order #${orderId} confirmed.`, type: 'order', read: false, timestamp: 'Now' },
        ...prev
      ]);
    }, 2000);
  };

  // Close modal and go to specific view from confirmation
  const closeConfirmation = (view: 'orders' | 'market') => {
    setShowPaymentModal(false);
    setActiveView(view);
    setPaymentStep('select');
  };

  // KYC Handlers
  const handleKycFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        setKycFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setKycPreview(reader.result as string);
        reader.readAsDataURL(file);
        setKycStep('upload');
    }
  };

  const handleKycSubmit = async () => {
    if (!kycPreview) return;
    setKycStep('analyzing');
    setIsVerifyingIdentity(true);

    const base64 = kycPreview.split(',')[1];
    const result = await verifyIdentityDocument(base64);
    
    setKycAnalysis(result);
    setIsVerifyingIdentity(false);
    setKycStep('result');
    
    if (result.includes("PASSED")) {
        setKycSuccess(true);
        if (userProfile) {
            setUserProfile({ ...userProfile, isVerified: true, verificationStatus: 'verified' });
            logActivity('verified', 'Identity successfully verified');
            setNotifications(prev => [
                { id: `kyc-${Date.now()}`, title: 'Identity Verified', message: 'Your account is now verified. You can place high-value orders.', type: 'info', read: false, timestamp: 'Now' },
                ...prev
            ]);
        }
    } else {
        setKycSuccess(false);
        if (userProfile) {
            setUserProfile({ ...userProfile, verificationStatus: 'rejected' });
        }
    }
  };

  const closeKycModal = () => {
    setShowKYCModal(false);
    setKycStep('upload');
    setKycFile(null);
    setKycPreview(null);
    setKycAnalysis(null);
  };

  // Wishlist Functions
  const toggleWishlist = (product: Product) => {
    setWishlist(prev => {
      const exists = prev.find(p => p.id === product.id);
      if (exists) {
        return prev.filter(p => p.id !== product.id);
      }
      return [...prev, product];
    });
  };

  const isInWishlist = (productId: string) => wishlist.some(p => p.id === productId);

  const submitReview = () => {
    if (!viewProduct || !newReviewText.trim()) return;
    
    const newReview: Review = {
      id: `r-${Date.now()}`,
      author: userProfile?.name || 'Guest',
      rating: newReviewRating,
      comment: newReviewText,
      date: new Date().toISOString().split('T')[0]
    };

    // Update product in state
    const updatedProducts = products.map(p => {
      if (p.id === viewProduct.id) {
        return {
          ...p,
          reviews: [...(p.reviews || []), newReview]
        };
      }
      return p;
    });

    setProducts(updatedProducts);
    
    // Update currently viewed product locally to reflect change immediately in modal
    setViewProduct({
      ...viewProduct,
      reviews: [...(viewProduct.reviews || []), newReview]
    });

    setNewReviewText('');
    setNewReviewRating(5);
  };

  const cartSubtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const discount = (userProfile?.isPremium) ? cartSubtotal * 0.10 : 0; // 10% discount for premium
  const deliveryFee = (userProfile?.isPremium) ? 0 : 5000;
  const cartTotal = cartSubtotal - discount + deliveryFee;

  const handleReportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setReportFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setReportPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const analyzeDispute = async () => {
    if (!reportPreview) return;
    setIsAnalyzing(true);
    const base64 = reportPreview.split(',')[1];
    const result = await analyzeQCImage(base64, 'buyer');
    setReportAnalysis(result);
    setIsAnalyzing(false);
  };

  // Notification Helpers
  const markAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  // Payment Method Display Name Helper
  const getPaymentMethodName = (method: PaymentMethod) => {
    switch (method) {
      case 'mobile_money': return 'Mobile Money';
      case 'card': return 'Credit/Debit Card';
      case 'paypal': return 'PayPal';
      case 'wallet_pay': return 'Digital Wallet';
      case 'bank_transfer': return 'Bank Transfer';
      case 'crypto': return 'Cryptocurrency';
      case 'qr_pay': return 'QR Payment';
      default: return method;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & User Info */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-4 sticky top-0 bg-slate-50 z-30 pt-4">
        <div>
           <div className="flex items-center gap-2">
             <h2 className="text-2xl font-bold text-slate-900">Marketplace</h2>
             {isLoadingProducts && <span className="text-xs text-slate-400 flex items-center"><span className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-1"></span>Syncing...</span>}
           </div>
           <p className="text-sm text-slate-500 flex items-center gap-2">
             Farm-fresh produce, delivered.
             {isUsingSupabase && (
               <span className="text-[10px] bg-green-100 text-green-700 px-1.5 rounded border border-green-200 flex items-center" title="Connected to Supabase DB">
                 <Database className="w-3 h-3 mr-0.5" /> Live
               </span>
             )}
           </p>
        </div>
        
        <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
          <div className="flex gap-4 items-center">
            <button 
              onClick={() => setActiveView('market')} 
              className={`font-medium text-sm ${activeView === 'market' ? 'text-green-600 underline' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Browse
            </button>
            <button 
              onClick={() => setActiveView('wishlist')} 
              className={`font-medium text-sm flex items-center gap-1 ${activeView === 'wishlist' ? 'text-green-600 underline' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Wishlist
              {wishlist.length > 0 && <span className="bg-red-100 text-red-600 text-[10px] px-1.5 py-0.5 rounded-full">{wishlist.length}</span>}
            </button>
            {isLoggedIn && (
               <button 
                onClick={() => setActiveView('orders')} 
                className={`font-medium text-sm ${activeView === 'orders' ? 'text-green-600 underline' : 'text-slate-500 hover:text-slate-800'}`}
              >
                Orders
              </button>
            )}
          </div>
          
          <div className="h-6 w-px bg-slate-200"></div>

          <div className="flex items-center gap-3">
             {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2 rounded-full relative transition-colors ${showNotifications ? 'bg-green-50 text-green-600' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 text-white text-[8px] font-bold flex items-center justify-center rounded-full ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center justify-between p-3 border-b border-slate-100 bg-slate-50">
                    <h3 className="font-bold text-sm text-slate-800">Notifications</h3>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-xs text-green-600 hover:text-green-700 font-medium">
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[300px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 text-sm">
                        <Bell className="w-8 h-8 mx-auto mb-2 opacity-20" />
                        <p>No new notifications</p>
                      </div>
                    ) : (
                      notifications.map(notification => (
                        <div 
                          key={notification.id} 
                          onClick={() => markAsRead(notification.id)}
                          className={`p-3 border-b border-slate-50 cursor-pointer transition-colors ${notification.read ? 'bg-white hover:bg-slate-50' : 'bg-green-50/40 hover:bg-green-50'}`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              notification.type === 'order' ? 'bg-blue-100 text-blue-700' :
                              notification.type === 'offer' ? 'bg-amber-100 text-amber-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {notification.type}
                            </span>
                            <span className="text-[10px] text-slate-400">{notification.timestamp}</span>
                          </div>
                          <h4 className={`text-sm text-slate-900 mb-0.5 ${notification.read ? 'font-medium' : 'font-bold'}`}>
                            {notification.title}
                          </h4>
                          <p className="text-xs text-slate-500 leading-snug">
                            {notification.message}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button 
              onClick={() => setActiveView('cart')}
              className={`p-2 rounded-full relative transition-colors ${activeView === 'cart' ? 'bg-green-100 text-green-700' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}
            >
              <ShoppingCart className="w-4 h-4" />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                  {cart.reduce((acc, item) => acc + item.quantity, 0)}
                </span>
              )}
            </button>
            
            {/* User Profile / Login */}
            {isLoggedIn && userProfile ? (
               <div className="relative group">
                 <button className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-full bg-white border border-slate-200 hover:bg-slate-50 transition-colors">
                   <div className="w-6 h-6 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-xs font-bold">
                     {userProfile.name.charAt(0).toUpperCase()}
                   </div>
                   <span className="text-sm font-medium text-slate-700 max-w-[80px] truncate">{userProfile.name}</span>
                 </button>
                 <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-slate-200 hidden group-hover:block z-50 overflow-hidden">
                   <div className="p-3 border-b border-slate-100">
                     <p className="font-bold text-slate-900">{userProfile.name}</p>
                     <p className="text-xs text-slate-500 truncate">{userProfile.email}</p>
                   </div>
                   <button onClick={() => setActiveView('account')} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center">
                     <User className="w-4 h-4 mr-2" /> My Account
                   </button>
                   <button onClick={() => setActiveView('orders')} className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center">
                     <ShoppingBag className="w-4 h-4 mr-2" /> My Orders
                   </button>
                   <button onClick={logout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center">
                     <LogOut className="w-4 h-4 mr-2" /> Sign Out
                   </button>
                 </div>
               </div>
            ) : (
              <Button size="sm" onClick={handleLoginStart} className="flex items-center gap-1 ml-2">
                <User className="w-4 h-4" /> Sign In
              </Button>
            )}
          </div>
        </div>
      </div>

      {activeView === 'market' && (
        <div className="space-y-6">
          {/* Filters */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center">
            
            {/* Search Bar */}
            <div className="relative w-full md:w-64">
               <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                 <Search className="h-4 w-4 text-slate-400" />
               </div>
               <input
                 type="text"
                 className="block w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none"
                 placeholder="Search products..."
                 value={searchQuery}
                 onChange={(e) => setSearchQuery(e.target.value)}
               />
            </div>

            <div className="h-6 w-px bg-slate-200 hidden md:block"></div>

            <div className="flex items-center text-slate-500 gap-2 font-medium text-sm">
              <Filter className="w-4 h-4" />
              Filter By:
            </div>
            
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-48 p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none"
            >
              <option value="All">All Categories</option>
              {categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select 
              value={selectedFarmer}
              onChange={(e) => setSelectedFarmer(e.target.value)}
              className="w-full sm:w-48 p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none"
            >
              <option value="All">All Farmers</option>
              {farmers.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>

            <div className="flex items-center text-slate-500 gap-2 font-medium text-sm md:ml-2">
              <ArrowUpDown className="w-4 h-4" />
              Sort:
            </div>
            
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full sm:w-48 p-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A-Z</option>
              <option value="popularity">Popularity (Rating)</option>
            </select>

            {(selectedCategory !== 'All' || selectedFarmer !== 'All' || searchQuery !== '' || sortBy !== 'newest') && (
              <button 
                onClick={() => { setSelectedCategory('All'); setSelectedFarmer('All'); setSearchQuery(''); setSortBy('newest'); }}
                className="text-sm text-red-600 hover:text-red-700 font-medium ml-auto"
              >
                Reset Filters
              </button>
            )}
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.length > 0 ? (
              filteredProducts.map(p => {
                const avgRating = getAverageRating(p.reviews);
                const reviewCount = p.reviews?.length || 0;
                const inWishlist = isInWishlist(p.id);
                
                return (
                  <div key={p.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden group hover:shadow-md transition-shadow flex flex-col relative">
                    <div className="h-48 overflow-hidden relative cursor-pointer" onClick={() => handleProductView(p)}>
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                      <div className="absolute top-2 left-2 bg-green-600 text-white text-xs font-bold px-2 py-1 rounded">
                        QC Verified
                      </div>
                    </div>
                    
                    {/* Wishlist Button */}
                    <button 
                      onClick={(e) => { e.stopPropagation(); toggleWishlist(p); }}
                      className="absolute top-2 right-2 p-1.5 bg-white/80 hover:bg-white rounded-full shadow-sm z-10 transition-colors"
                      title={inWishlist ? "Remove from Wishlist" : "Add to Wishlist"}
                    >
                      <Heart className={`w-5 h-5 ${inWishlist ? 'fill-red-500 text-red-500' : 'text-slate-500'}`} />
                    </button>

                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 
                            className="text-lg font-bold text-gray-900 cursor-pointer hover:text-green-600"
                            onClick={() => handleProductView(p)}
                          >
                            {p.name}
                          </h3>
                          <div className="flex items-center gap-1 mt-1">
                             {renderStars(avgRating, "w-3 h-3")}
                             <span className="text-xs text-slate-400">({reviewCount})</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">{p.category}</p>
                        </div>
                        <span className="text-green-700 font-bold bg-green-50 px-2 py-1 rounded">UGX {p.price}/kg</span>
                      </div>
                      <p className="text-sm text-slate-500 mb-4">Sourced from: {p.farmer}</p>
                      <div className="flex items-center justify-between mt-auto">
                        <span className="text-xs text-slate-400">Available: {p.quantity}{p.unit}</span>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleProductView(p)}>Details</Button>
                          <Button size="sm" onClick={() => addToCart(p)}>Add</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-full py-12 text-center text-slate-500">
                <div className="bg-slate-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <ShoppingBag className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">No products found</h3>
                <p>Try adjusting your filters or search query to see more results.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ... Rest of component ... */}
      {/* (Account, Wishlist, Cart, Modals content remains unchanged below this point in the file) */}
      
      {activeView === 'account' && userProfile && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
           {/* Sidebar */}
           <div className="lg:col-span-1 space-y-4">
             <div className="bg-white p-6 rounded-xl border border-slate-200 text-center">
               <div className="w-20 h-20 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-3xl font-bold mx-auto mb-4">
                 {userProfile.name.charAt(0)}
               </div>
               <h3 className="font-bold text-lg text-slate-900">{userProfile.name}</h3>
               <p className="text-sm text-slate-500 mb-2">{userProfile.email}</p>
               <div className="flex justify-center gap-2">
                  {userProfile.isPremium && (
                    <span className="inline-flex items-center text-xs font-bold text-amber-700 bg-amber-100 px-2 py-1 rounded-full">
                      <Crown className="w-3 h-3 mr-1" /> VIP
                    </span>
                  )}
                  {userProfile.isVerified ? (
                    <span className="inline-flex items-center text-xs font-bold text-green-700 bg-green-100 px-2 py-1 rounded-full">
                      <ShieldCheck className="w-3 h-3 mr-1" /> Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                      Unverified
                    </span>
                  )}
               </div>
             </div>
             
             <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
               <button className="w-full text-left px-4 py-3 text-sm font-medium text-green-700 bg-green-50 border-l-4 border-green-600 flex items-center">
                 <User className="w-4 h-4 mr-3" /> Profile & Settings
               </button>
               <button onClick={() => setActiveView('orders')} className="w-full text-left px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 border-l-4 border-transparent flex items-center">
                 <ShoppingBag className="w-4 h-4 mr-3" /> My Orders
               </button>
               <button className="w-full text-left px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 border-l-4 border-transparent flex items-center">
                 <CreditCard className="w-4 h-4 mr-3" /> Wallet
               </button>
               <button onClick={logout} className="w-full text-left px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 flex items-center border-t border-slate-100">
                 <LogOut className="w-4 h-4 mr-3" /> Sign Out
               </button>
             </div>
           </div>

           {/* Main Content */}
           <div className="lg:col-span-3 space-y-6">
             {/* Identity Verification Section */}
             <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
                <div className="flex justify-between items-start">
                   <div>
                      <h3 className="font-bold text-lg text-slate-900 flex items-center mb-1">
                        <ShieldCheck className="w-5 h-5 mr-2 text-slate-400" /> Identity Verification
                      </h3>
                      <p className="text-sm text-slate-500">Verify your identity to unlock high-value orders above 1M UGX.</p>
                   </div>
                   {!userProfile.isVerified && (
                     <Button size="sm" onClick={() => setShowKYCModal(true)}>Verify Now</Button>
                   )}
                </div>
                
                <div className="mt-4 flex items-center gap-3">
                   <div className={`w-12 h-12 rounded-full flex items-center justify-center ${userProfile.isVerified ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400'}`}>
                      {userProfile.isVerified ? <Check className="w-6 h-6" /> : <ScanFace className="w-6 h-6" />}
                   </div>
                   <div>
                      <p className="font-bold text-sm text-slate-900">
                        Status: {userProfile.isVerified ? <span className="text-green-600">Verified</span> : <span className="text-slate-500">Unverified</span>}
                      </p>
                      {userProfile.verificationStatus === 'rejected' && (
                        <p className="text-xs text-red-500">Last attempt failed. Please try again with a clearer photo.</p>
                      )}
                      {!userProfile.isVerified && userProfile.verificationStatus !== 'rejected' && (
                        <p className="text-xs text-slate-400">Upload your National ID or Passport.</p>
                      )}
                   </div>
                </div>
             </div>

             {/* Profile Details */}
             <div className="bg-white p-6 rounded-xl border border-slate-200">
               <h3 className="font-bold text-lg text-slate-900 mb-4 flex items-center">
                 <Settings className="w-5 h-5 mr-2 text-slate-400" /> Personal Information
               </h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div>
                   <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Full Name</label>
                   <input type="text" value={userProfile.name} readOnly className="w-full p-2 bg-slate-50 border border-slate-200 rounded text-slate-700" />
                 </div>
                 <div>
                   <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Email Address</label>
                   <input type="text" value={userProfile.email} readOnly className="w-full p-2 bg-slate-50 border border-slate-200 rounded text-slate-700" />
                 </div>
                 <div>
                   <label className="block text-xs font-medium text-slate-500 uppercase mb-1">Phone Number</label>
                   <input type="text" defaultValue="+256 700 000000" className="w-full p-2 border border-slate-300 rounded focus:ring-green-500" />
                 </div>
               </div>
               <div className="mt-4 flex justify-end">
                 <Button size="sm">Save Changes</Button>
               </div>
             </div>

             {/* Addresses */}
             <div className="bg-white p-6 rounded-xl border border-slate-200">
               <div className="flex justify-between items-center mb-4">
                 <h3 className="font-bold text-lg text-slate-900 flex items-center">
                   <MapPin className="w-5 h-5 mr-2 text-slate-400" /> Saved Addresses
                 </h3>
                 <button onClick={addAddress} className="text-sm text-green-600 font-medium hover:underline flex items-center">
                   <Plus className="w-4 h-4 mr-1" /> Add New
                 </button>
               </div>
               
               <div className="space-y-3">
                 {userProfile.addresses.map(addr => (
                   <div key={addr.id} className="flex items-start justify-between p-4 border border-slate-200 rounded-lg hover:border-green-300 transition-colors">
                      <div>
                        <div className="flex items-center gap-2">
                           <span className="font-bold text-slate-900">{addr.label}</span>
                           {addr.isDefault && <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">Default</span>}
                        </div>
                        <p className="text-sm text-slate-600 mt-1">{addr.street}, {addr.city}</p>
                        <p className="text-xs text-slate-400">{addr.phone}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="text-slate-400 hover:text-green-600"><Settings className="w-4 h-4" /></button>
                        <button onClick={() => deleteAddress(addr.id)} className="text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                      </div>
                   </div>
                 ))}
               </div>
             </div>

             {/* Activity History */}
             <div className="bg-white p-6 rounded-xl border border-slate-200">
               <h3 className="font-bold text-lg text-slate-900 mb-4 flex items-center">
                 <History className="w-5 h-5 mr-2 text-slate-400" /> Recent Activity
               </h3>
               <div className="space-y-4">
                 {userProfile.recentActivity.length > 0 ? (
                   userProfile.recentActivity.map(act => (
                     <div key={act.id} className="flex items-start gap-3 text-sm">
                       <div className={`mt-0.5 min-w-[8px] h-2 rounded-full ${
                         act.action === 'ordered' ? 'bg-green-500' : 
                         act.action === 'verified' ? 'bg-indigo-500' :
                         act.action === 'viewed' ? 'bg-blue-400' : 'bg-slate-300'
                       }`} />
                       <div className="flex-1">
                         <p className="text-slate-800">{act.details}</p>
                         <p className="text-xs text-slate-400">{act.timestamp}</p>
                       </div>
                     </div>
                   ))
                 ) : (
                   <p className="text-sm text-slate-500 italic">No recent activity.</p>
                 )}
               </div>
             </div>
           </div>
        </div>
      )}

      {/* Wishlist View */}
      {activeView === 'wishlist' && (
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Heart className="w-6 h-6 text-red-500 fill-red-500" />
            My Wishlist ({wishlist.length})
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlist.length > 0 ? (
              wishlist.map(p => {
                 const avgRating = getAverageRating(p.reviews);
                 const reviewCount = p.reviews?.length || 0;
                 return (
                  <div key={p.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden group hover:shadow-md transition-shadow flex flex-col relative">
                    <div className="h-48 overflow-hidden relative cursor-pointer" onClick={() => handleProductView(p)}>
                      <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    </div>
                    
                    <button 
                      onClick={() => toggleWishlist(p)}
                      className="absolute top-2 right-2 p-1.5 bg-white/90 hover:bg-white rounded-full shadow-sm z-10 transition-colors"
                      title="Remove from Wishlist"
                    >
                      <X className="w-5 h-5 text-slate-500 hover:text-red-500" />
                    </button>

                    <div className="p-4 flex-1 flex flex-col">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="text-lg font-bold text-gray-900">{p.name}</h3>
                           <div className="flex items-center gap-1 mt-1">
                             {renderStars(avgRating, "w-3 h-3")}
                             <span className="text-xs text-slate-400">({reviewCount})</span>
                          </div>
                          <p className="text-xs text-slate-500">{p.category}</p>
                        </div>
                        <span className="text-green-700 font-bold bg-green-50 px-2 py-1 rounded">UGX {p.price}/kg</span>
                      </div>
                      <div className="flex items-center justify-between mt-auto pt-4">
                        <Button size="sm" variant="outline" onClick={() => addToCart(p)}>Add to Cart</Button>
                        <button 
                          onClick={() => toggleWishlist(p)} 
                          className="text-red-500 text-sm hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                 )
              })
            ) : (
              <div className="col-span-full py-12 text-center text-slate-500 bg-white rounded-xl border border-dashed border-slate-300">
                <div className="bg-red-50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <Heart className="w-8 h-8 text-red-300" />
                </div>
                <h3 className="text-lg font-medium text-slate-900">Your wishlist is empty</h3>
                <p>Save items you love to find them easily later.</p>
                <button onClick={() => setActiveView('market')} className="text-green-600 font-medium mt-2 hover:underline">
                  Browse Products
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cart View */}
      {activeView === 'cart' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Shopping Cart ({cart.length} items)</h3>
            {cart.length > 0 ? (
              cart.map(item => (
                <div key={item.product.id} className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4">
                  <img src={item.product.imageUrl} alt={item.product.name} className="w-20 h-20 object-cover rounded-lg bg-slate-100" />
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900">{item.product.name}</h4>
                    <p className="text-sm text-slate-500">UGX {item.product.price} / {item.product.unit}</p>
                    <p className="text-xs text-slate-400 mt-1">Farmer: {item.product.farmer}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-slate-300 rounded-lg">
                      <button 
                        onClick={() => updateQuantity(item.product.id, -1)}
                        className="p-1 hover:bg-slate-100 text-slate-600 disabled:opacity-50"
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="px-3 font-medium text-sm">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.product.id, 1)}
                        className="p-1 hover:bg-slate-100 text-slate-600"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-right min-w-[80px]">
                       <p className="font-bold text-green-700">{(item.product.price * item.quantity).toLocaleString()}</p>
                    </div>
                    <button 
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-red-500 hover:text-red-700 p-2"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
                <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500">Your cart is empty.</p>
                <button onClick={() => setActiveView('market')} className="text-green-600 font-medium mt-2 hover:underline">Start Shopping</button>
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 h-fit shadow-lg sticky top-24">
            <h3 className="font-bold text-xl text-slate-900 mb-6 pb-4 border-b border-slate-100">Order Summary</h3>
            
            <div className="space-y-4 text-sm mb-6">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({cart.reduce((a,c) => a + c.quantity, 0)} items)</span>
                <span className="font-medium text-slate-900">UGX {cartSubtotal.toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between items-center text-slate-600">
                <span>Delivery Fee</span>
                {userProfile?.isPremium ? (
                  <span className="text-green-600 font-bold text-xs bg-green-50 px-2 py-1 rounded-full">FREE</span>
                ) : (
                  <span className="font-medium text-slate-900">UGX {deliveryFee.toLocaleString()}</span>
                )}
              </div>

              {userProfile?.isPremium && (
                 <div className="flex justify-between text-amber-600 bg-amber-50 p-2 rounded-lg border border-amber-100">
                  <span className="flex items-center font-medium"><Crown className="w-3 h-3 mr-1.5" /> VIP Discount (10%)</span>
                  <span className="font-bold">- UGX {discount.toLocaleString()}</span>
                </div>
              )}

              {!userProfile?.isPremium && (
                 <div className="text-xs text-slate-400 italic">
                   * Standard delivery rate applies
                 </div>
              )}
            </div>

            <div className="border-t border-slate-200 pt-4 mb-6">
              <div className="flex justify-between items-end">
                <span className="text-slate-600 font-medium">Total Amount</span>
                <span className="font-bold text-2xl text-green-700">UGX {cartTotal.toLocaleString()}</span>
              </div>
              {userProfile?.isPremium && (
                 <p className="text-right text-xs text-amber-600 mt-1 font-medium">You saved UGX {(discount + 5000).toLocaleString()}!</p>
              )}
            </div>
            
            {!userProfile?.isPremium && (
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4 rounded-xl mb-6 shadow-md relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Crown className="w-16 h-16" />
                </div>
                <p className="font-bold text-sm mb-1 text-amber-300 flex items-center"><Crown className="w-3 h-3 mr-1" /> Go Premium</p>
                <p className="text-xs text-slate-300 mb-0">Get 10% off & Free Delivery on all orders.</p>
              </div>
            )}

            <Button className="w-full py-4 text-lg shadow-green-200 shadow-lg" disabled={cart.length === 0} onClick={handleCheckout}>
              {isLoggedIn ? 'Proceed to Checkout' : 'Login to Checkout'}
            </Button>
            
            <div className="mt-4 flex items-center justify-center gap-2 text-slate-400">
               <Lock className="w-3 h-3" />
               <span className="text-[10px] font-medium uppercase tracking-wide">Secure Checkout</span>
            </div>
          </div>
        </div>
      )}

      {/* KYC Verification Modal */}
      {showKYCModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95">
             <div className="p-6 border-b border-slate-100 flex justify-between items-center">
               <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                 <ShieldCheck className="w-5 h-5 text-green-600" />
                 Identity Verification
               </h3>
               <button onClick={closeKycModal} className="text-slate-400 hover:text-slate-600">
                 <X className="w-5 h-5" />
               </button>
             </div>

             <div className="p-6">
                {kycStep === 'upload' && (
                  <div className="text-center space-y-4">
                    <p className="text-sm text-slate-600">To ensure safety for high-value transactions, please upload a clear photo of your National ID, Passport, or Driver's License.</p>
                    
                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 bg-slate-50 hover:bg-slate-100 transition-colors">
                      {!kycPreview ? (
                        <>
                          <input type="file" id="kyc-file" accept="image/*" onChange={handleKycFileChange} className="hidden" />
                          <label htmlFor="kyc-file" className="cursor-pointer flex flex-col items-center">
                            <Upload className="w-12 h-12 text-slate-400 mb-2" />
                            <span className="text-green-600 font-medium">Upload ID Document</span>
                          </label>
                        </>
                      ) : (
                        <div className="relative">
                          <img src={kycPreview} alt="ID Preview" className="max-h-48 mx-auto rounded shadow-sm" />
                          <button 
                            onClick={() => { setKycPreview(null); setKycFile(null); }}
                            className="absolute top-1 right-1 bg-slate-900/50 text-white p-1 rounded-full hover:bg-slate-900"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    <Button 
                      onClick={handleKycSubmit} 
                      disabled={!kycPreview} 
                      className="w-full"
                    >
                      Analyze & Verify
                    </Button>
                  </div>
                )}

                {kycStep === 'analyzing' && (
                  <div className="text-center py-8">
                    <div className="relative w-16 h-16 mx-auto mb-4">
                      <div className="absolute inset-0 border-4 border-slate-200 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-green-600 rounded-full border-t-transparent animate-spin"></div>
                      <ScanFace className="absolute inset-0 m-auto text-green-600 w-6 h-6 animate-pulse" />
                    </div>
                    <h4 className="font-bold text-slate-900 mb-1">Verifying Identity...</h4>
                    <p className="text-sm text-slate-500">AI is analyzing document authenticity.</p>
                  </div>
                )}

                {kycStep === 'result' && (
                  <div className="text-center space-y-4 animate-in fade-in">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${kycSuccess ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                      {kycSuccess ? <Check className="w-8 h-8" /> : <X className="w-8 h-8" />}
                    </div>
                    
                    <h4 className="font-bold text-xl text-slate-900">
                      {kycSuccess ? 'Verification Successful' : 'Verification Failed'}
                    </h4>
                    
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-sm text-left">
                       <span className="font-bold block mb-1 text-xs uppercase text-slate-500">Analysis Report:</span>
                       <p className="text-slate-800 whitespace-pre-wrap">{kycAnalysis}</p>
                    </div>

                    <Button onClick={closeKycModal} className="w-full">
                      {kycSuccess ? 'Continue to Checkout' : 'Try Again'}
                    </Button>
                  </div>
                )}
             </div>
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl animate-in zoom-in-95 duration-200">
             <button onClick={() => setShowAuthModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 z-10">
               <X className="w-5 h-5" />
             </button>

             <div className="p-8">
               <div className="text-center mb-6">
                 <h2 className="text-2xl font-bold text-slate-900">
                   {authStep === 'mfa' ? 'Verify Identity' : authStep === 'register' ? 'Create Account' : 'Welcome Back'}
                 </h2>
                 <p className="text-slate-500 text-sm mt-1">
                   {authStep === 'mfa' ? 'Enter the 4-digit code sent to your email.' : 'Access your marketplace account.'}
                 </p>
               </div>

               {/* Social Login (Only for Login/Register steps) */}
               {authStep !== 'mfa' && (
                 <>
                   <div className="space-y-3 mb-6">
                      <button onClick={() => handleSocialLogin('Google')} className="w-full flex items-center justify-center gap-2 border border-slate-200 p-2.5 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium text-slate-700">
                        <Globe className="w-4 h-4 text-blue-500" /> Continue with Google
                      </button>
                      <button onClick={() => handleSocialLogin('Facebook')} className="w-full flex items-center justify-center gap-2 border border-slate-200 p-2.5 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium text-slate-700">
                        <Globe className="w-4 h-4 text-blue-700" /> Continue with Facebook
                      </button>
                   </div>
                   <div className="relative mb-6">
                      <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200"></div></div>
                      <div className="relative flex justify-center text-sm"><span className="px-2 bg-white text-slate-500">Or continue with email</span></div>
                   </div>
                 </>
               )}

               {authStep === 'login' && (
                 <div className="space-y-4">
                   <div>
                     <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                     <div className="relative">
                        <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <input 
                          type="email" 
                          value={authEmail} 
                          onChange={(e) => setAuthEmail(e.target.value)}
                          className="w-full pl-9 p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none text-sm" 
                          placeholder="name@example.com" 
                        />
                     </div>
                   </div>
                   <div>
                     <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                     <div className="relative">
                        <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <input 
                          type="password" 
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          className="w-full pl-9 p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none text-sm" 
                          placeholder="••••••••" 
                        />
                     </div>
                     <div className="flex justify-end mt-1"><button className="text-xs text-green-600 hover:underline">Forgot password?</button></div>
                   </div>
                   <Button className="w-full" onClick={handleAuthSubmit} isLoading={isLoadingAuth}>Sign In</Button>
                   <p className="text-center text-xs text-slate-500">
                     Don't have an account? <button onClick={() => setAuthStep('register')} className="text-green-600 font-bold hover:underline">Sign Up</button>
                   </p>
                 </div>
               )}

               {authStep === 'register' && (
                 <div className="space-y-4">
                   <div>
                     <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                     <input 
                       type="text" 
                       value={authName}
                       onChange={(e) => setAuthName(e.target.value)}
                       className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none text-sm" 
                       placeholder="John Doe" 
                     />
                   </div>
                   <div>
                     <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                     <input 
                       type="email" 
                       value={authEmail} 
                       onChange={(e) => setAuthEmail(e.target.value)}
                       className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none text-sm" 
                       placeholder="name@example.com" 
                     />
                   </div>
                   <div>
                     <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                     <input type="password" className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none text-sm" placeholder="Create a password" />
                   </div>
                   <Button className="w-full" onClick={handleAuthSubmit} isLoading={isLoadingAuth}>Send Verification Code</Button>
                   <p className="text-center text-xs text-slate-500">
                     Already have an account? <button onClick={() => setAuthStep('login')} className="text-green-600 font-bold hover:underline">Sign In</button>
                   </p>
                 </div>
               )}

               {authStep === 'mfa' && (
                 <div className="space-y-6">
                   <div className="flex justify-center gap-3">
                     {[0, 1, 2, 3].map((idx) => (
                       <input 
                         key={idx}
                         type="text" 
                         maxLength={1}
                         className="w-12 h-12 text-center text-xl font-bold border-2 border-slate-200 rounded-lg focus:border-green-500 focus:outline-none focus:ring-0"
                       />
                     ))}
                   </div>
                   <div className="bg-blue-50 p-3 rounded-lg flex items-start gap-2 text-xs text-blue-800">
                     <Shield className="w-4 h-4 mt-0.5 shrink-0" />
                     <p>For your security, we've sent a code to <strong>{authEmail}</strong>. Please enter it above.</p>
                   </div>
                   <Button className="w-full" onClick={handleOtpVerify} isLoading={isLoadingAuth}>Verify & Login</Button>
                   <button onClick={() => setAuthStep('login')} className="w-full text-center text-sm text-slate-500 hover:text-slate-800">Back to Login</button>
                 </div>
               )}
             </div>
          </div>
        </div>
      )}

      {/* Payment Gateway Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col md:flex-row h-[80vh] md:h-[600px] animate-in zoom-in-95 duration-200">
            {paymentStep === 'select' ? (
             <>
               {/* Sidebar Methods */}
               <div className="w-full md:w-1/3 bg-slate-50 border-r border-slate-200 flex flex-col">
                  <div className="p-6 border-b border-slate-200">
                    <h3 className="text-xl font-bold text-slate-900">Checkout</h3>
                    <p className="text-sm text-slate-500">Select payment method</p>
                  </div>
                  <div className="flex-1 overflow-y-auto">
                    <button onClick={() => setSelectedPaymentMethod('mobile_money')} className={`w-full text-left p-4 flex items-center border-l-4 transition-all ${selectedPaymentMethod === 'mobile_money' ? 'bg-white border-green-600 shadow-sm' : 'border-transparent hover:bg-slate-100'}`}>
                       <Smartphone className={`w-5 h-5 mr-3 ${selectedPaymentMethod === 'mobile_money' ? 'text-green-600' : 'text-slate-400'}`} />
                       <div>
                         <span className={`block font-bold text-sm ${selectedPaymentMethod === 'mobile_money' ? 'text-slate-900' : 'text-slate-600'}`}>Mobile Money</span>
                         <span className="text-[10px] text-slate-500">MTN MoMo, Airtel Money</span>
                       </div>
                    </button>
                    <button onClick={() => setSelectedPaymentMethod('card')} className={`w-full text-left p-4 flex items-center border-l-4 transition-all ${selectedPaymentMethod === 'card' ? 'bg-white border-green-600 shadow-sm' : 'border-transparent hover:bg-slate-100'}`}>
                       <CreditCard className={`w-5 h-5 mr-3 ${selectedPaymentMethod === 'card' ? 'text-green-600' : 'text-slate-400'}`} />
                       <div>
                         <span className={`block font-bold text-sm ${selectedPaymentMethod === 'card' ? 'text-slate-900' : 'text-slate-600'}`}>Credit/Debit Card</span>
                         <span className="text-[10px] text-slate-500">Visa, Mastercard</span>
                       </div>
                    </button>
                    <button onClick={() => setSelectedPaymentMethod('wallet_pay')} className={`w-full text-left p-4 flex items-center border-l-4 transition-all ${selectedPaymentMethod === 'wallet_pay' ? 'bg-white border-green-600 shadow-sm' : 'border-transparent hover:bg-slate-100'}`}>
                       <Wallet className={`w-5 h-5 mr-3 ${selectedPaymentMethod === 'wallet_pay' ? 'text-green-600' : 'text-slate-400'}`} />
                       <div>
                         <span className={`block font-bold text-sm ${selectedPaymentMethod === 'wallet_pay' ? 'text-slate-900' : 'text-slate-600'}`}>Digital Wallets</span>
                         <span className="text-[10px] text-slate-500">Google Pay, Apple Pay</span>
                       </div>
                    </button>
                    <button onClick={() => setSelectedPaymentMethod('paypal')} className={`w-full text-left p-4 flex items-center border-l-4 transition-all ${selectedPaymentMethod === 'paypal' ? 'bg-white border-green-600 shadow-sm' : 'border-transparent hover:bg-slate-100'}`}>
                       <Globe className={`w-5 h-5 mr-3 ${selectedPaymentMethod === 'paypal' ? 'text-green-600' : 'text-slate-400'}`} />
                       <span className={`block font-bold text-sm ${selectedPaymentMethod === 'paypal' ? 'text-slate-900' : 'text-slate-600'}`}>PayPal</span>
                    </button>
                    <button onClick={() => setSelectedPaymentMethod('bank_transfer')} className={`w-full text-left p-4 flex items-center border-l-4 transition-all ${selectedPaymentMethod === 'bank_transfer' ? 'bg-white border-green-600 shadow-sm' : 'border-transparent hover:bg-slate-100'}`}>
                       <Landmark className={`w-5 h-5 mr-3 ${selectedPaymentMethod === 'bank_transfer' ? 'text-green-600' : 'text-slate-400'}`} />
                       <span className={`block font-bold text-sm ${selectedPaymentMethod === 'bank_transfer' ? 'text-slate-900' : 'text-slate-600'}`}>Bank Transfer</span>
                    </button>
                    <button onClick={() => setSelectedPaymentMethod('crypto')} className={`w-full text-left p-4 flex items-center border-l-4 transition-all ${selectedPaymentMethod === 'crypto' ? 'bg-white border-green-600 shadow-sm' : 'border-transparent hover:bg-slate-100'}`}>
                       <Bitcoin className={`w-5 h-5 mr-3 ${selectedPaymentMethod === 'crypto' ? 'text-green-600' : 'text-slate-400'}`} />
                       <span className={`block font-bold text-sm ${selectedPaymentMethod === 'crypto' ? 'text-slate-900' : 'text-slate-600'}`}>Cryptocurrency</span>
                    </button>
                    <button onClick={() => setSelectedPaymentMethod('qr_pay')} className={`w-full text-left p-4 flex items-center border-l-4 transition-all ${selectedPaymentMethod === 'qr_pay' ? 'bg-white border-green-600 shadow-sm' : 'border-transparent hover:bg-slate-100'}`}>
                       <QrCode className={`w-5 h-5 mr-3 ${selectedPaymentMethod === 'qr_pay' ? 'text-green-600' : 'text-slate-400'}`} />
                       <span className={`block font-bold text-sm ${selectedPaymentMethod === 'qr_pay' ? 'text-slate-900' : 'text-slate-600'}`}>QR Code Pay</span>
                    </button>
                  </div>
               </div>

               {/* Main Details Area */}
               <div className="flex-1 p-8 overflow-y-auto bg-white flex flex-col">
                 <div className="flex justify-between items-center mb-6">
                   <h4 className="text-lg font-bold text-slate-900">Payment Details</h4>
                   <div className="text-right">
                     <p className="text-xs text-slate-500">Total Amount</p>
                     <p className="text-xl font-bold text-green-700">UGX {cartTotal.toLocaleString()}</p>
                   </div>
                 </div>

                 <div className="flex-1">
                    {/* Mobile Money Form */}
                    {selectedPaymentMethod === 'mobile_money' && (
                      <div className="space-y-4 animate-in fade-in">
                         <label className="block text-sm font-medium text-slate-700 mb-2">Select Provider</label>
                         <div className="grid grid-cols-2 gap-4 mb-4">
                           <button 
                             onClick={() => setMomoProvider('MTN')}
                             className={`border rounded-xl p-4 flex flex-col items-center justify-center transition-all ${momoProvider === 'MTN' ? 'border-yellow-400 bg-yellow-50 ring-2 ring-yellow-200' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}
                           >
                              <div className="w-8 h-8 rounded-full bg-yellow-400 mb-2 shadow-sm"></div>
                              <span className="font-bold text-sm text-slate-900">MTN MoMo</span>
                           </button>
                           <button 
                             onClick={() => setMomoProvider('Airtel')}
                             className={`border rounded-xl p-4 flex flex-col items-center justify-center transition-all ${momoProvider === 'Airtel' ? 'border-red-500 bg-red-50 ring-2 ring-red-200' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'}`}
                           >
                              <div className="w-8 h-8 rounded-full bg-red-500 mb-2 shadow-sm"></div>
                              <span className="font-bold text-sm text-slate-900">Airtel Money</span>
                           </button>
                         </div>
                         <div>
                           <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                           <div className="relative">
                             <Smartphone className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                             <input 
                               type="tel" 
                               value={momoPhoneNumber}
                               onChange={(e) => setMomoPhoneNumber(e.target.value)}
                               className="w-full pl-10 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" 
                               placeholder="+256 700 000000" 
                             />
                           </div>
                           <p className="text-xs text-slate-500 mt-1">You will receive a prompt on your phone to confirm payment.</p>
                         </div>
                      </div>
                    )}

                    {/* Card Form */}
                    {selectedPaymentMethod === 'card' && (
                      <div className="space-y-4 animate-in fade-in">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Card Number</label>
                          <div className="relative">
                            <CreditCard className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                            <input type="text" className="w-full pl-10 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="0000 0000 0000 0000" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Date</label>
                            <input type="text" className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="MM/YY" />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">CVV</label>
                            <input type="text" className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="123" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Cardholder Name</label>
                          <input type="text" className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" placeholder="John Doe" />
                        </div>
                      </div>
                    )}

                    {/* Digital Wallet */}
                    {selectedPaymentMethod === 'wallet_pay' && (
                      <div className="space-y-4 animate-in fade-in flex flex-col items-center justify-center h-full text-center">
                        <p className="text-sm text-slate-600 mb-6">Select your preferred digital wallet to continue securely.</p>
                        <button className="w-full max-w-xs bg-black text-white p-3 rounded-lg flex items-center justify-center gap-2 mb-3 hover:opacity-90">
                          <Wallet className="w-5 h-5" /> Pay with Apple Pay
                        </button>
                        <button className="w-full max-w-xs bg-white border border-slate-300 text-slate-700 p-3 rounded-lg flex items-center justify-center gap-2 hover:bg-slate-50">
                          <Globe className="w-5 h-5" /> Pay with Google Pay
                        </button>
                      </div>
                    )}

                    {/* PayPal */}
                    {selectedPaymentMethod === 'paypal' && (
                      <div className="animate-in fade-in flex flex-col items-center justify-center h-full text-center">
                        <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-4">
                          <Globe className="w-8 h-8" />
                        </div>
                        <h5 className="font-bold text-slate-900 mb-2">Pay with PayPal</h5>
                        <p className="text-sm text-slate-500 mb-6 max-w-xs">You will be redirected to PayPal to complete your secure transaction.</p>
                        
                        {!paypalConnected ? (
                           <Button 
                             onClick={handlePaypalLogin} 
                             isLoading={isPaypalConnecting}
                             className="w-full max-w-xs bg-[#0070ba] text-white hover:bg-[#005ea6]"
                           >
                             Log in to PayPal
                           </Button>
                        ) : (
                           <div className="w-full max-w-xs bg-green-50 border border-green-200 text-green-700 p-3 rounded-lg font-bold flex items-center justify-center gap-2">
                              <Check className="w-5 h-5" />
                              Account Connected
                           </div>
                        )}
                      </div>
                    )}

                    {/* Bank Transfer */}
                    {selectedPaymentMethod === 'bank_transfer' && (
                      <div className="space-y-4 animate-in fade-in">
                        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm">
                          <div className="flex justify-between mb-2">
                            <span className="text-slate-500">Bank Name</span>
                            <span className="font-bold text-slate-800">Stanbic Bank Uganda</span>
                          </div>
                          <div className="flex justify-between mb-2">
                            <span className="text-slate-500">Account Name</span>
                            <span className="font-bold text-slate-800">Farm-to-Table Platform</span>
                          </div>
                          <div className="flex justify-between mb-2">
                            <span className="text-slate-500">Account Number</span>
                            <span className="font-bold text-slate-800">903000555888</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Reference</span>
                            <span className="font-bold text-green-700">ORD-{Math.floor(Math.random()*1000)}</span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500">Please upload your payment receipt below after transfer.</p>
                        <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center justify-center text-slate-400 cursor-pointer hover:bg-slate-50">
                          <Camera className="w-8 h-8 mb-2" />
                          <span className="text-xs">Upload Receipt</span>
                        </div>
                      </div>
                    )}

                    {/* Crypto */}
                    {selectedPaymentMethod === 'crypto' && (
                      <div className="space-y-4 animate-in fade-in">
                        <div className="flex gap-4 mb-4">
                           <button className="flex-1 border border-green-600 bg-green-50 text-green-700 p-3 rounded-lg font-medium text-sm">USDT (TRC20)</button>
                           <button className="flex-1 border border-slate-200 p-3 rounded-lg font-medium text-sm text-slate-600 hover:bg-slate-50">Bitcoin</button>
                           <button className="flex-1 border border-slate-200 p-3 rounded-lg font-medium text-sm text-slate-600 hover:bg-slate-50">Ethereum</button>
                        </div>
                        <div className="bg-slate-900 text-white p-4 rounded-lg text-center relative group">
                           <p className="text-xs text-slate-400 mb-2">Send USDT to:</p>
                           <p className="font-mono text-sm break-all">TQn9Y2khS7Rz9Jg5M4X3V2b1N0m9L8k7J6</p>
                           <button 
                             onClick={handleCopyCrypto}
                             className="absolute top-2 right-2 p-2 text-slate-400 hover:text-white bg-slate-800 rounded-full transition-colors"
                             title="Copy Address"
                           >
                              {copiedCrypto ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                           </button>
                           <p className="text-xs text-slate-500 mt-2">Network: TRON (TRC20)</p>
                        </div>
                        <div className="text-center">
                          <QrCode className="w-32 h-32 mx-auto text-slate-800" />
                        </div>
                      </div>
                    )}

                    {/* QR Pay */}
                    {selectedPaymentMethod === 'qr_pay' && (
                      <div className="flex flex-col items-center justify-center h-full animate-in fade-in">
                         <div className="bg-white p-4 rounded-xl shadow-lg border border-slate-100 mb-4 relative">
                           <QrCode className="w-48 h-48 text-slate-900" />
                           <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 bg-white/90 transition-opacity">
                               <span className="text-xs font-bold text-green-600 flex items-center">
                                   <Check className="w-4 h-4 mr-1" /> Scanning...
                               </span>
                           </div>
                         </div>
                         <p className="font-bold text-slate-900">Scan to Pay</p>
                         <div className="flex gap-2 mt-2">
                            <span className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">Visa</span>
                            <span className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">MC</span>
                            <span className="w-8 h-8 rounded bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">MoMo</span>
                         </div>
                      </div>
                    )}
                 </div>

                 <div className="mt-6 pt-6 border-t border-slate-200 flex justify-end gap-4">
                   <button 
                     onClick={() => setShowPaymentModal(false)}
                     className="px-6 py-3 rounded-lg text-slate-600 font-medium hover:bg-slate-100 transition-colors"
                   >
                     Cancel
                   </button>
                   <Button 
                     onClick={handlePaymentComplete} 
                     isLoading={isProcessingPayment} 
                     className="px-8 py-3 text-base shadow-lg shadow-green-200"
                     disabled={selectedPaymentMethod === 'paypal' && !paypalConnected}
                   >
                     Confirm Payment
                   </Button>
                 </div>
               </div>
             </>
            ) : (
              // Payment Success Confirmation Screen
              <div className="w-full flex flex-col items-center justify-center p-8 bg-white relative animate-in zoom-in-95 h-full">
                <button 
                  onClick={() => closeConfirmation('market')}
                  className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2"
                >
                  <X className="w-6 h-6" />
                </button>
                
                <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6 animate-bounce">
                  <Check className="w-12 h-12 text-green-600" />
                </div>
                
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Order Confirmed!</h2>
                <p className="text-slate-500 mb-8 text-center max-w-md">
                  Thank you for your purchase. Your order has been placed successfully and is being prepared for shipment.
                </p>

                {lastOrder && (
                  <div className="bg-slate-50 rounded-xl border border-slate-200 p-6 w-full max-w-lg mb-8">
                    <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-200">
                      <div>
                        <p className="text-xs text-slate-500 uppercase font-bold">Order ID</p>
                        <p className="text-lg font-mono font-bold text-slate-900">{lastOrder.id}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-500 uppercase font-bold">Total Amount</p>
                        <p className="text-lg font-bold text-green-700">UGX {lastOrder.total.toLocaleString()}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-6 mb-4">
                       <div>
                         <p className="text-xs text-slate-500 mb-1 flex items-center gap-1"><CreditCard className="w-3 h-3" /> Payment Method</p>
                         <p className="font-medium text-slate-900 capitalize">{getPaymentMethodName(lastOrder.paymentMethod)}</p>
                       </div>
                       <div>
                         <p className="text-xs text-slate-500 mb-1 flex items-center gap-1"><Calendar className="w-3 h-3" /> Date</p>
                         <p className="font-medium text-slate-900">{lastOrder.date}</p>
                       </div>
                    </div>

                    <div className="mb-4">
                       <p className="text-xs text-slate-500 mb-1 flex items-center gap-1"><Truck className="w-3 h-3" /> Estimated Delivery</p>
                       <p className="font-medium text-green-700">Tomorrow, by 2:00 PM</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-4 w-full max-w-lg">
                  <button 
                    onClick={() => closeConfirmation('orders')}
                    className="flex-1 py-3 px-6 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition-colors"
                  >
                    View Order Details
                  </button>
                  <Button 
                    onClick={() => closeConfirmation('market')}
                    className="flex-1 py-3 px-6 text-lg shadow-lg shadow-green-100"
                  >
                    Continue Shopping
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Existing QC Report Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Stage 3 QC: Report Issue</h3>
            <p className="text-sm text-gray-600 mb-6">
              Please upload a photo of the spoiled produce to trigger the automatic dispute resolution process.
            </p>

            <div className="space-y-4">
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 flex flex-col items-center text-center">
                 {!reportPreview ? (
                   <>
                    <input type="file" id="report-file" onChange={handleReportFile} className="hidden" />
                    <label htmlFor="report-file" className="cursor-pointer">
                      <Camera className="w-12 h-12 text-slate-400 mx-auto mb-2" />
                      <span className="text-green-600 font-medium">Upload Photo Evidence</span>
                    </label>
                   </>
                 ) : (
                   <img src={reportPreview} className="max-h-48 rounded" />
                 )}
              </div>

              {reportPreview && !reportAnalysis && (
                <Button onClick={analyzeDispute} isLoading={isAnalyzing} className="w-full">
                  Submit for AI Verification
                </Button>
              )}

              {reportAnalysis && (
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm">
                  <h4 className="font-bold mb-2">Automated Claim Assessment:</h4>
                  <p className="whitespace-pre-wrap">{reportAnalysis}</p>
                  <div className="mt-4 flex gap-2">
                    <Button variant="outline" onClick={() => setReportModalOpen(false)}>Cancel</Button>
                    <Button variant="danger">File Formal Dispute</Button>
                  </div>
                </div>
              )}
              
              {!reportAnalysis && (
                <div className="flex justify-end pt-4">
                  <button onClick={() => setReportModalOpen(false)} className="text-slate-500 font-medium hover:text-slate-700">Cancel</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};