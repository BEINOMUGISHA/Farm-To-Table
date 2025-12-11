import React, { useState } from 'react';
import { FarmerPortal } from './views/FarmerPortal';
import { HubPortal } from './views/HubPortal';
import { BuyerPortal } from './views/BuyerPortal';
import { Role } from './types';
import { Sprout, Users, Truck, ShoppingBag, LogOut } from 'lucide-react';

export default function App() {
  const [currentRole, setCurrentRole] = useState<Role>('guest');

  const renderContent = () => {
    switch (currentRole) {
      case 'farmer':
        return <FarmerPortal />;
      case 'hub_manager':
        return <HubPortal />;
      case 'buyer':
        return <BuyerPortal />;
      default:
        return <LandingPage setRole={setCurrentRole} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {currentRole !== 'guest' && (
        <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex items-center">
                <Sprout className="w-8 h-8 text-green-600 mr-2" />
                <span className="font-bold text-xl text-green-900 tracking-tight">Farm-to-Table Uganda</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-slate-500 hidden sm:block capitalize">Role: {currentRole.replace('_', ' ')}</span>
                <button 
                  onClick={() => setCurrentRole('guest')}
                  className="p-2 text-slate-500 hover:text-red-600 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </nav>
      )}

      <main className={`max-w-7xl mx-auto ${currentRole !== 'guest' ? 'px-4 py-8' : ''}`}>
        {renderContent()}
      </main>

      {currentRole !== 'guest' && (
        <footer className="bg-white border-t border-slate-200 mt-12 py-8">
          <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
            <p>&copy; 2024 Farm-to-Table Uganda. Empowering Agriculture.</p>
          </div>
        </footer>
      )}
    </div>
  );
}

const LandingPage: React.FC<{ setRole: (r: Role) => void }> = ({ setRole }) => {
  return (
    <div className="min-h-screen flex flex-col">
       <header className="bg-green-600 text-white py-6">
         <div className="max-w-7xl mx-auto px-4 flex items-center gap-2">
           <Sprout className="w-8 h-8" />
           <h1 className="text-2xl font-bold">Farm-to-Table Uganda</h1>
         </div>
       </header>

       <div className="flex-1 flex flex-col items-center justify-center p-4 bg-gradient-to-b from-green-600 to-green-800 text-white">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-4xl md:text-5xl font-extrabold mb-6 tracking-tight">
              Fair Trade. Fresh Produce. <br/> Zero Waste.
            </h2>
            <p className="text-lg text-green-100 mb-8">
              A comprehensive digital ecosystem connecting rural farmers to urban markets with AI-driven quality control and seamless mobile payments.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full">
             <RoleCard 
               role="Farmer" 
               icon={<Users className="w-8 h-8" />} 
               desc="Manage crops, access training, and pass Stage 1 QC." 
               onClick={() => setRole('farmer')}
             />
             <RoleCard 
               role="Hub Manager" 
               icon={<Truck className="w-8 h-8" />} 
               desc="Process inbound deliveries and run AI Stage 2 QC checks." 
               onClick={() => setRole('hub_manager')}
             />
             <RoleCard 
               role="Buyer" 
               icon={<ShoppingBag className="w-8 h-8" />} 
               desc="Purchase fresh verified produce and handle Stage 3 receipt." 
               onClick={() => setRole('buyer')}
             />
          </div>
       </div>
    </div>
  );
}

const RoleCard: React.FC<{ role: string, icon: React.ReactNode, desc: string, onClick: () => void }> = ({ role, icon, desc, onClick }) => {
  return (
    <button 
      onClick={onClick}
      className="bg-white text-slate-900 p-8 rounded-2xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center group"
    >
      <div className="bg-green-100 p-4 rounded-full text-green-600 mb-4 group-hover:bg-green-600 group-hover:text-white transition-colors">
        {icon}
      </div>
      <h3 className="text-xl font-bold mb-2">{role}</h3>
      <p className="text-slate-500 leading-relaxed">{desc}</p>
    </button>
  );
}