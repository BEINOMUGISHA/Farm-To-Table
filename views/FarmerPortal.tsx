import React, { useState } from 'react';
import { Button } from '../components/Button';
import { Product, QCStatus, TrainingModule } from '../types';
import { getFarmerSupport } from '../services/geminiService';
import { BookOpen, CheckCircle, HelpCircle, Truck, Upload, AlertTriangle, Wallet, ArrowUpRight, ArrowDownLeft, TrendingUp, History, Smartphone, X } from 'lucide-react';

export const FarmerPortal: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'listings' | 'training' | 'wallet' | 'support'>('listings');
  const [supportQuery, setSupportQuery] = useState('');
  const [supportResponse, setSupportResponse] = useState('');
  const [isAsking, setIsAsking] = useState(false);

  // Wallet State
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawPhone, setWithdrawPhone] = useState('+256 ');
  const [isProcessingWithdraw, setIsProcessingWithdraw] = useState(false);
  
  // Mock Wallet Data
  const walletData = {
    balance: 1250000,
    totalEarnings: 4500000,
    pendingClearance: 750000,
    transactions: [
      { id: 'tx-1', type: 'payout', desc: 'Payout for Delivery #DLV-8821', amount: 750000, date: 'Today, 10:30 AM', status: 'Completed' },
      { id: 'tx-2', type: 'withdrawal', desc: 'Mobile Money Withdrawal', amount: -200000, date: 'Oct 24, 2023', status: 'Completed' },
      { id: 'tx-3', type: 'payout', desc: 'Payout for Delivery #DLV-8800', amount: 350000, date: 'Oct 20, 2023', status: 'Completed' },
    ]
  };

  // Mock Listings Data
  const [listings, setListings] = useState<Product[]>([
    { id: '1', name: 'Matooke (Green Bananas)', category: 'Fruits', farmer: 'You', price: 15000, quantity: 50, unit: 'Bunches', imageUrl: 'https://picsum.photos/100/100?random=1', qcStatus: QCStatus.PENDING, harvestDate: '2023-10-25' },
    { id: '2', name: 'Sweet Potatoes', category: 'Tubers', farmer: 'You', price: 25000, quantity: 100, unit: 'Sacks', imageUrl: 'https://picsum.photos/100/100?random=2', qcStatus: QCStatus.PASSED, harvestDate: '2023-10-24' },
  ]);

  const trainingModules: TrainingModule[] = [
    { id: '1', title: 'Platform Basics: Creating a Listing', description: 'Learn how to take photos and describe your produce.', duration: '5 min', completed: true },
    { id: '2', title: 'Stage 1 QC: Sorting & Grading', description: 'Critical steps before sending goods to the Hub.', duration: '10 min', completed: false },
    { id: '3', title: 'Digital Finance: Using Mobile Money', description: 'How to withdraw your earnings safely.', duration: '8 min', completed: false },
  ];

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportQuery.trim()) return;
    setIsAsking(true);
    const response = await getFarmerSupport(supportQuery);
    setSupportResponse(response);
    setIsAsking(false);
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessingWithdraw(true);
    // Simulate API call
    setTimeout(() => {
      setIsProcessingWithdraw(false);
      setShowWithdrawModal(false);
      alert(`Successfully withdrew UGX ${Number(withdrawAmount).toLocaleString()} to ${withdrawPhone}`);
      setWithdrawAmount('');
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-green-100 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-green-900">Farmer Dashboard</h2>
          <p className="text-green-700">Welcome back, Isaac M.</p>
        </div>
        <div className="flex gap-2 bg-white p-1 rounded-lg shadow-sm border border-green-100 overflow-x-auto max-w-full">
          <button 
            onClick={() => setActiveTab('listings')}
            className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${activeTab === 'listings' ? 'bg-green-600 text-white' : 'text-green-800 hover:bg-green-50'}`}
          >
            My Listings
          </button>
          <button 
            onClick={() => setActiveTab('wallet')}
            className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap flex items-center gap-2 ${activeTab === 'wallet' ? 'bg-green-600 text-white' : 'text-green-800 hover:bg-green-50'}`}
          >
            <Wallet className="w-4 h-4" /> Wallet
          </button>
          <button 
            onClick={() => setActiveTab('training')}
            className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${activeTab === 'training' ? 'bg-green-600 text-white' : 'text-green-800 hover:bg-green-50'}`}
          >
            Training
          </button>
          <button 
            onClick={() => setActiveTab('support')}
            className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap ${activeTab === 'support' ? 'bg-green-600 text-white' : 'text-green-800 hover:bg-green-50'}`}
          >
            Support
          </button>
        </div>
      </header>

      {activeTab === 'listings' && (
        <div className="space-y-6">
          <div className="bg-green-50 p-6 rounded-xl border border-green-200">
            <h3 className="text-lg font-bold text-green-900 mb-4 flex items-center">
              <Upload className="w-5 h-5 mr-2" />
              New Listing & Stage 1 QC (Farm-Gate)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-green-900 mb-1">Crop Name</label>
                  <input type="text" className="w-full p-2 border border-green-300 rounded focus:ring-2 focus:ring-green-500 focus:outline-none" placeholder="e.g. Tomatoes" />
                </div>
                <div>
                   <label className="block text-sm font-medium text-green-900 mb-1">Category</label>
                   <select className="w-full p-2 border border-green-300 rounded focus:ring-2 focus:ring-green-500 focus:outline-none">
                     <option value="">Select Category...</option>
                     <option value="Vegetables">Vegetables</option>
                     <option value="Fruits">Fruits</option>
                     <option value="Grains">Grains</option>
                     <option value="Tubers">Tubers</option>
                     <option value="Legumes">Legumes</option>
                   </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-green-900 mb-1">Quantity</label>
                    <input type="number" className="w-full p-2 border border-green-300 rounded focus:ring-2 focus:ring-green-500 focus:outline-none" placeholder="0" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-green-900 mb-1">Unit</label>
                    <select className="w-full p-2 border border-green-300 rounded focus:ring-2 focus:ring-green-500 focus:outline-none">
                      <option>Kg</option>
                      <option>Sacks</option>
                      <option>Bunches</option>
                      <option>Crates</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="bg-white p-4 rounded-lg border border-green-200 shadow-sm">
                <h4 className="font-semibold text-green-800 mb-2">Stage 1 QC Protocol Checklist</h4>
                <p className="text-xs text-gray-500 mb-3">You must verify these items before Hub transport.</p>
                <div className="space-y-2">
                  <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" className="mt-1 text-green-600 focus:ring-green-500 rounded" />
                    <span>Grading: Separated by size and ripeness?</span>
                  </label>
                  <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" className="mt-1 text-green-600 focus:ring-green-500 rounded" />
                    <span>Cleaning: Dirt and debris removed?</span>
                  </label>
                  <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" className="mt-1 text-green-600 focus:ring-green-500 rounded" />
                    <span>Packaging: Used approved breathable crates/sacks?</span>
                  </label>
                </div>
                <Button className="w-full mt-4">Confirm & Submit to Hub</Button>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-3">Your Active Inventory</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {listings.map(item => (
                <div key={item.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                  <div className="h-32 bg-gray-200 relative">
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    <span className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-bold ${
                      item.qcStatus === 'PASSED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {item.qcStatus}
                    </span>
                  </div>
                  <div className="p-4 flex-1">
                    <h4 className="font-bold text-gray-900">{item.name}</h4>
                    <p className="text-xs text-slate-500 mb-1">{item.category}</p>
                    <p className="text-sm text-gray-500">Harvest: {item.harvestDate}</p>
                    <div className="mt-2 flex justify-between items-center text-sm font-medium">
                      <span>{item.quantity} {item.unit}</span>
                      <span className="text-green-700">UGX {item.price.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'wallet' && (
        <div className="space-y-6">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Balance Card */}
              <div className="bg-green-600 text-white rounded-xl p-6 shadow-lg shadow-green-200 relative overflow-hidden">
                 <div className="relative z-10">
                    <p className="text-green-100 text-sm font-medium mb-1">Available Balance</p>
                    <h3 className="text-3xl font-bold mb-4">UGX {walletData.balance.toLocaleString()}</h3>
                    <Button 
                      variant="secondary" 
                      size="sm" 
                      onClick={() => setShowWithdrawModal(true)}
                      className="w-full bg-white text-green-700 hover:bg-green-50 border-none"
                    >
                      <Smartphone className="w-4 h-4 mr-2" /> Withdraw Now
                    </Button>
                 </div>
                 <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-1/4 translate-y-1/4">
                    <Wallet className="w-48 h-48" />
                 </div>
              </div>

              {/* Stats Cards */}
              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col justify-center">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                       <TrendingUp className="w-5 h-5" />
                    </div>
                    <span className="text-slate-500 text-sm font-medium">Total Earnings</span>
                 </div>
                 <h4 className="text-2xl font-bold text-slate-900">UGX {walletData.totalEarnings.toLocaleString()}</h4>
                 <p className="text-xs text-slate-400 mt-1">Lifetime revenue on platform</p>
              </div>

              <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col justify-center">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                       <Truck className="w-5 h-5" />
                    </div>
                    <span className="text-slate-500 text-sm font-medium">Pending Clearance</span>
                 </div>
                 <h4 className="text-2xl font-bold text-slate-900">UGX {walletData.pendingClearance.toLocaleString()}</h4>
                 <p className="text-xs text-slate-400 mt-1">Funds held until buyer receipt</p>
              </div>
           </div>

           {/* Transaction History */}
           <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                 <h3 className="font-bold text-slate-900 flex items-center">
                    <History className="w-5 h-5 mr-2 text-slate-400" />
                    Transaction History
                 </h3>
                 <button className="text-sm text-green-600 font-medium hover:underline">View All</button>
              </div>
              <div className="divide-y divide-slate-100">
                 {walletData.transactions.map(tx => (
                    <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                       <div className="flex items-center gap-4">
                          <div className={`p-2 rounded-full ${tx.type === 'payout' ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-600'}`}>
                             {tx.type === 'payout' ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                          </div>
                          <div>
                             <p className="font-bold text-slate-900 text-sm">{tx.desc}</p>
                             <p className="text-xs text-slate-400">{tx.date}</p>
                          </div>
                       </div>
                       <div className="text-right">
                          <p className={`font-bold text-sm ${tx.amount > 0 ? 'text-green-600' : 'text-slate-900'}`}>
                             {tx.amount > 0 ? '+' : ''} UGX {Math.abs(tx.amount).toLocaleString()}
                          </p>
                          <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded uppercase font-bold">{tx.status}</span>
                       </div>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      )}

      {activeTab === 'training' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {trainingModules.map(module => (
            <div key={module.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:border-green-400 transition-colors cursor-pointer group">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-full ${module.completed ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-500'}`}>
                  {module.completed ? <CheckCircle className="w-6 h-6" /> : <BookOpen className="w-6 h-6" />}
                </div>
                <span className="text-xs font-medium text-slate-500">{module.duration}</span>
              </div>
              <h3 className="text-lg font-bold text-gray-900 group-hover:text-green-700 mb-2">{module.title}</h3>
              <p className="text-gray-600 text-sm mb-4">{module.description}</p>
              <div className="w-full bg-slate-100 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${module.completed ? 'bg-green-500' : 'bg-slate-300'}`} 
                  style={{ width: module.completed ? '100%' : '5%' }} 
                />
              </div>
              <button className="mt-4 text-sm font-bold text-green-600 hover:underline">
                {module.completed ? 'Review Module' : 'Start Lesson'}
              </button>
            </div>
          ))}
          
          <div className="bg-green-900 text-white p-6 rounded-xl shadow-lg flex flex-col justify-center items-center text-center">
            <h3 className="text-xl font-bold mb-2">Need In-Person Help?</h3>
            <p className="text-green-200 text-sm mb-4">Our field agents visit your village every Tuesday.</p>
            <Button variant="secondary" className="w-full">Call Toll-Free Helpline</Button>
          </div>
        </div>
      )}

      {activeTab === 'support' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 bg-green-50 border-b border-green-100">
            <h3 className="text-lg font-bold text-green-900 flex items-center">
              <HelpCircle className="w-5 h-5 mr-2" />
              Digital Field Agent
            </h3>
            <p className="text-sm text-green-700 mt-1">
              Ask questions about app usage, pricing, or farming tips.
            </p>
          </div>
          <div className="p-6 space-y-4">
            {supportResponse && (
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                <span className="text-xs font-bold text-green-600 uppercase mb-1 block">Answer</span>
                <p className="text-gray-800 whitespace-pre-wrap">{supportResponse}</p>
              </div>
            )}
            
            <form onSubmit={handleSupportSubmit} className="relative">
              <textarea
                value={supportQuery}
                onChange={(e) => setSupportQuery(e.target.value)}
                placeholder="Type your question here (e.g., 'How do I upload a photo?' or 'Best packaging for tomatoes?')"
                className="w-full h-32 p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:outline-none resize-none"
              />
              <div className="absolute bottom-4 right-4">
                <Button type="submit" isLoading={isAsking}>Ask Agent</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Withdrawal Modal */}
      {showWithdrawModal && (
         <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95">
               <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                  <h3 className="text-lg font-bold text-slate-900">Withdraw Funds</h3>
                  <button onClick={() => setShowWithdrawModal(false)} className="text-slate-400 hover:text-slate-600">
                     <X className="w-5 h-5" />
                  </button>
               </div>
               
               <form onSubmit={handleWithdraw} className="p-6 space-y-4">
                  <div>
                     <label className="block text-sm font-medium text-slate-700 mb-1">Available to Withdraw</label>
                     <p className="text-xl font-bold text-green-600">UGX {walletData.balance.toLocaleString()}</p>
                  </div>

                  <div>
                     <label className="block text-sm font-medium text-slate-700 mb-1">Amount (UGX)</label>
                     <input 
                       type="number" 
                       required
                       max={walletData.balance}
                       value={withdrawAmount}
                       onChange={(e) => setWithdrawAmount(e.target.value)}
                       className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                       placeholder="e.g. 50000"
                     />
                  </div>

                  <div>
                     <label className="block text-sm font-medium text-slate-700 mb-1">Mobile Money Number</label>
                     <div className="relative">
                        <Smartphone className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                        <input 
                           type="tel"
                           required 
                           value={withdrawPhone}
                           onChange={(e) => setWithdrawPhone(e.target.value)}
                           className="w-full pl-10 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                           placeholder="+256 700 000000"
                        />
                     </div>
                  </div>

                  <div className="bg-yellow-50 p-3 rounded-lg flex items-start gap-2">
                     <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5 shrink-0" />
                     <p className="text-xs text-yellow-800">Withdrawals usually process within 15 minutes. Carrier fees may apply.</p>
                  </div>

                  <div className="pt-2">
                     <Button type="submit" className="w-full py-3" isLoading={isProcessingWithdraw}>
                        Confirm Withdrawal
                     </Button>
                  </div>
               </form>
            </div>
         </div>
      )}
    </div>
  );
};