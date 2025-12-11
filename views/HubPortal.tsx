import React, { useState } from 'react';
import { Button } from '../components/Button';
import { analyzeQCImage } from '../services/geminiService';
import { Check, X, Camera, Thermometer, Ruler, Activity, FileText, Smartphone, Send, DollarSign, AlertCircle } from 'lucide-react';

export const HubPortal: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [qcDecision, setQcDecision] = useState<'NONE' | 'PASS' | 'FAIL'>('NONE');
  
  // Payment State
  const [showPayoutModal, setShowPayoutModal] = useState(false);
  const [isProcessingPayout, setIsProcessingPayout] = useState(false);
  const [payoutStep, setPayoutStep] = useState<'confirm' | 'success'>('confirm');

  // Mock Delivery Data
  const deliveryData = {
    id: 'DLV-8821',
    farmer: 'Isaac M.',
    item: 'Matooke (Green Bananas)',
    quantity: '50 Bunches',
    expectedValue: 750000,
    phone: '+256 772 123456'
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
      setAiReport(null);
      setQcDecision('NONE');
    }
  };

  const runQCAnalysis = async () => {
    if (!previewUrl) return;
    setIsAnalyzing(true);
    // Strip base64 prefix
    const base64Data = previewUrl.split(',')[1];
    const report = await analyzeQCImage(base64Data, 'hub');
    setAiReport(report);
    setIsAnalyzing(false);
  };

  const handleDecision = () => {
    if (qcDecision === 'PASS') {
      setShowPayoutModal(true);
    } else {
      // Handle rejection logic (mock)
      alert('Delivery Rejected. Notification sent to farmer.');
      resetForm();
    }
  };

  const processPayout = () => {
    setIsProcessingPayout(true);
    setTimeout(() => {
      setIsProcessingPayout(false);
      setPayoutStep('success');
    }, 2000);
  };

  const closePayoutModal = () => {
    setShowPayoutModal(false);
    setPayoutStep('confirm');
    resetForm();
  };

  const resetForm = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setAiReport(null);
    setQcDecision('NONE');
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4 flex justify-between items-center">
        <div>
           <h2 className="text-2xl font-bold text-slate-900">Hub Operations Center</h2>
           <p className="text-slate-500">Stage 2 QC: Inbound Delivery Processing</p>
        </div>
        <div className="bg-slate-100 px-4 py-2 rounded-lg flex items-center gap-2">
           <FileText className="w-5 h-5 text-slate-500" />
           <div className="text-sm">
             <span className="text-slate-500 block text-xs uppercase font-bold">Active Manifest</span>
             <span className="font-mono font-bold text-slate-800">{deliveryData.id}</span>
           </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Input Form */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Manifest Summary */}
          <div className="bg-white p-4 rounded-xl border border-blue-100 bg-blue-50 flex flex-wrap gap-6 items-center shadow-sm">
             <div>
               <span className="text-xs font-bold text-blue-600 uppercase">Farmer</span>
               <p className="font-bold text-slate-900">{deliveryData.farmer}</p>
             </div>
             <div>
               <span className="text-xs font-bold text-blue-600 uppercase">Item</span>
               <p className="font-bold text-slate-900">{deliveryData.item}</p>
             </div>
             <div>
               <span className="text-xs font-bold text-blue-600 uppercase">Quantity</span>
               <p className="font-bold text-slate-900">{deliveryData.quantity}</p>
             </div>
             <div className="ml-auto bg-white px-3 py-1 rounded border border-blue-100">
               <span className="text-xs font-bold text-slate-400 uppercase">Est. Value</span>
               <p className="font-bold text-green-600">UGX {deliveryData.expectedValue.toLocaleString()}</p>
             </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
              <Camera className="w-5 h-5 mr-2 text-green-600" />
              Visual Inspection (AI-Powered)
            </h3>
            
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:bg-slate-100 transition-colors">
               {!previewUrl ? (
                 <>
                  <input type="file" id="qc-photo" accept="image/*" onChange={handleFileChange} className="hidden" />
                  <label htmlFor="qc-photo" className="cursor-pointer flex flex-col items-center">
                    <Camera className="w-12 h-12 text-slate-400 mb-2" />
                    <span className="text-sm font-medium text-slate-600">Upload sample photo of delivery</span>
                    <span className="text-xs text-slate-400 mt-1">JPEG, PNG accepted</span>
                  </label>
                 </>
               ) : (
                 <div className="relative">
                   <img src={previewUrl} alt="Preview" className="max-h-64 mx-auto rounded shadow-md" />
                   <button 
                    onClick={() => { setPreviewUrl(null); setSelectedFile(null); setAiReport(null); }}
                    className="absolute top-2 right-2 bg-slate-900/70 text-white p-1 rounded-full hover:bg-slate-900"
                   >
                     <X className="w-4 h-4" />
                   </button>
                 </div>
               )}
            </div>

            {previewUrl && !aiReport && (
              <div className="mt-4 flex justify-center">
                <Button onClick={runQCAnalysis} isLoading={isAnalyzing}>
                  Run AI Freshness Analysis
                </Button>
              </div>
            )}

            {aiReport && (
              <div className="mt-6 bg-indigo-50 p-4 rounded-lg border border-indigo-100">
                <h4 className="text-xs font-bold text-indigo-800 uppercase mb-2 flex items-center">
                  <Activity className="w-4 h-4 mr-1" />
                  AI Analysis Report
                </h4>
                <div className="prose prose-sm text-indigo-900 max-w-none">
                  <p className="whitespace-pre-wrap">{aiReport}</p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6">
             <div>
               <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center">
                 <Thermometer className="w-4 h-4 mr-1" /> Core Temperature (°C)
               </label>
               <input type="number" className="w-full p-2 border border-slate-300 rounded focus:ring-green-500" placeholder="e.g. 18.5" />
             </div>
             <div>
               <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center">
                 <Ruler className="w-4 h-4 mr-1" /> Size Consistency (%)
               </label>
               <input type="number" className="w-full p-2 border border-slate-300 rounded focus:ring-green-500" placeholder="e.g. 95" />
             </div>
          </div>
        </div>

        {/* Right Column: Decision */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-full flex flex-col">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Final Determination</h3>
            <p className="text-sm text-slate-500 mb-6">
              Review the AI Analysis and physical measurements before accepting the delivery into the Hub inventory.
            </p>

            <div className="grid grid-cols-1 gap-4 mb-6">
              <button 
                onClick={() => setQcDecision('PASS')}
                className={`p-4 rounded-xl border-2 flex items-center justify-center transition-all ${
                  qcDecision === 'PASS' 
                    ? 'border-green-500 bg-green-50 text-green-700' 
                    : 'border-slate-200 hover:border-green-300'
                }`}
              >
                <Check className="w-6 h-6 mr-2" />
                <div className="text-left">
                  <span className="block font-bold">ACCEPT Delivery</span>
                  <span className="text-xs">Issue Payment Receipt</span>
                </div>
              </button>

              <button 
                 onClick={() => setQcDecision('FAIL')}
                 className={`p-4 rounded-xl border-2 flex items-center justify-center transition-all ${
                  qcDecision === 'FAIL' 
                    ? 'border-red-500 bg-red-50 text-red-700' 
                    : 'border-slate-200 hover:border-red-300'
                }`}
              >
                <X className="w-6 h-6 mr-2" />
                <div className="text-left">
                  <span className="block font-bold">REJECT Delivery</span>
                  <span className="text-xs">Return to Farmer</span>
                </div>
              </button>
            </div>

            {qcDecision !== 'NONE' && (
              <div className="mt-auto animate-in fade-in slide-in-from-bottom-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Manager Notes</label>
                <textarea className="w-full p-2 border border-slate-300 rounded h-24 text-sm mb-4" placeholder="Add detailed reason for acceptance or rejection..." />
                
                <Button 
                  className="w-full py-3 shadow-lg" 
                  variant={qcDecision === 'PASS' ? 'primary' : 'danger'}
                  onClick={handleDecision}
                >
                  {qcDecision === 'PASS' ? 'Confirm & Pay Farmer' : 'Confirm Rejection'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hub Payout Modal */}
      {showPayoutModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95">
             {payoutStep === 'confirm' ? (
                <div className="p-6">
                  <div className="text-center mb-6">
                    <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                      <DollarSign className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">Initiate Farmer Payout</h3>
                    <p className="text-sm text-slate-500">Securely transfer funds via Mobile Money</p>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6 space-y-3">
                     <div className="flex justify-between text-sm">
                        <span className="text-slate-500">Beneficiary:</span>
                        <span className="font-bold text-slate-900">{deliveryData.farmer}</span>
                     </div>
                     <div className="flex justify-between text-sm">
                        <span className="text-slate-500">Phone Number:</span>
                        <span className="font-mono text-slate-900">{deliveryData.phone}</span>
                     </div>
                     <div className="flex justify-between text-sm pt-2 border-t border-slate-200">
                        <span className="text-slate-500 font-medium">Payout Amount:</span>
                        <span className="font-bold text-green-700">UGX {deliveryData.expectedValue.toLocaleString()}</span>
                     </div>
                  </div>

                  <div className="space-y-3">
                     <Button 
                        onClick={processPayout} 
                        isLoading={isProcessingPayout} 
                        className="w-full py-3 text-lg"
                     >
                        Send Payment
                     </Button>
                     <button 
                        onClick={() => setShowPayoutModal(false)}
                        className="w-full py-3 text-slate-500 font-medium hover:text-slate-800"
                        disabled={isProcessingPayout}
                     >
                        Cancel
                     </button>
                  </div>
                </div>
             ) : (
                <div className="p-8 text-center">
                  <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
                    <Check className="w-10 h-10" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">Payment Successful!</h3>
                  <p className="text-slate-500 mb-8">
                    <span className="font-bold text-slate-900">UGX {deliveryData.expectedValue.toLocaleString()}</span> has been sent to {deliveryData.farmer}.
                  </p>
                  <Button onClick={closePayoutModal} className="w-full">
                    Return to Dashboard
                  </Button>
                </div>
             )}
          </div>
        </div>
      )}
    </div>
  );
};