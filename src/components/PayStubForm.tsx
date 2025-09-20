import React, { useState, useEffect } from 'react';
import { Calculator, Download, CreditCard } from 'lucide-react';
import { PayStubData } from '../types';
import { generatePayStubPDF, downloadPDF } from '../utils/pdfGenerator';

declare global {
  interface Window {
    NOWPayments: any;
  }
}

export default function PayStubForm() {
  const [formData, setFormData] = useState({
    employeeName: '',
    employeeAddress: '',
    employeeSSN: '',
    companyName: '',
    companyAddress: '',
    payPeriodStart: '',
    payPeriodEnd: '',
    hoursWorked: 0,
    hourlyRate: 0,
  });
  
  const [calculations, setCalculations] = useState({
    grossPay: 0,
    taxAmount: 0,
    netPay: 0,
  });
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [downloadComplete, setDownloadComplete] = useState(false);
  
  // Check if user returned from payment
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('paid') === '1') {
      const data = urlParams.get('data');
      if (data) {
        try {
          const parsedData = JSON.parse(decodeURIComponent(data));
          setFormData(parsedData);
          handlePDFGeneration(parsedData);
        } catch (error) {
          console.error('Error parsing payment data:', error);
        }
      }
    }
  }, []);
  
  // Live calculations
  useEffect(() => {
    const grossPay = formData.hoursWorked * formData.hourlyRate;
    const taxAmount = grossPay * 0.15;
    const netPay = grossPay - taxAmount;
    
    setCalculations({ grossPay, taxAmount, netPay });
  }, [formData.hoursWorked, formData.hourlyRate]);
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'hoursWorked' || name === 'hourlyRate' ? parseFloat(value) || 0 : value
    }));
  };
  
  const handlePDFGeneration = async (data: any) => {
    setIsProcessing(true);
    try {
      const payStubData: PayStubData = {
        ...data,
        grossPay: data.hoursWorked * data.hourlyRate,
        taxAmount: (data.hoursWorked * data.hourlyRate) * 0.15,
        netPay: (data.hoursWorked * data.hourlyRate) * 0.85,
      };
      
      const pdfBytes = await generatePayStubPDF(payStubData);
      const filename = `paystub_${data.employeeName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
      
      downloadPDF(pdfBytes, filename);
      setDownloadComplete(true);
      
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
      
      setTimeout(() => setDownloadComplete(false), 5000);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };
  
  const handlePayment = () => {
    // Validate required fields
    const requiredFields = ['employeeName', 'companyName', 'payPeriodStart', 'payPeriodEnd'];
    const missingFields = requiredFields.filter(field => !formData[field as keyof typeof formData]);
    
    if (missingFields.length > 0 || formData.hoursWorked <= 0 || formData.hourlyRate <= 0) {
      alert('Please fill in all required fields with valid values.');
      return;
    }
    
    try {
      const paymentData = encodeURIComponent(JSON.stringify(formData));
      const returnUrl = `${window.location.origin}${window.location.pathname}?paid=1&data=${paymentData}`;
      
      // Initialize NOWPayments widget
      if (window.NOWPayments) {
        window.NOWPayments.init({
          apiKey: 'HV488QP-Z6V4AKE-KD0H41F-ZCQFZCJ',
          amount: 4.99,
          currency: 'USD',
          target_currency: 'USDT',
          order_id: `order_${Date.now()}`,
          order_description: 'Professional Pay Stub PDF Generation',
          success_url: returnUrl,
          cancel_url: window.location.href,
          payout_address: 'TSaQaKxzVzNa8JhPGypTGkSxXBkFcv9WQG',
          payout_currency: 'USDTTRC20',
          hide_crypto_info: true,
          hide_branding: false,
        });
        
        window.NOWPayments.open();
      } else {
        // Fallback for demo - simulate payment success
        setTimeout(() => {
          window.location.href = returnUrl;
        }, 2000);
      }
    } catch (error) {
      console.error('Payment error:', error);
      alert('Payment initialization failed. Please try again.');
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">HonestStub</h1>
          <p className="text-gray-600">Professional Pay Stub Generator</p>
        </div>
        
        {downloadComplete && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6 text-center">
            ✓ Download complete! Your pay stub has been saved.
          </div>
        )}
        
        <div className="bg-white rounded-lg shadow-lg p-8">
          <form className="space-y-6">
            {/* Employee Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <Calculator className="w-5 h-5 mr-2" />
                Employee Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="employeeName"
                    value={formData.employeeName}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="John Doe"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    SSN
                  </label>
                  <input
                    type="text"
                    name="employeeSSN"
                    value={formData.employeeSSN}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="XXX-XX-XXXX"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address
                </label>
                <input
                  type="text"
                  name="employeeAddress"
                  value={formData.employeeAddress}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="123 Main St, City, State 12345"
                />
              </div>
            </div>
            
            {/* Company Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Company Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="ABC Corporation"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Address
                  </label>
                  <input
                    type="text"
                    name="companyAddress"
                    value={formData.companyAddress}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="456 Business Ave, City, State 12345"
                  />
                </div>
              </div>
            </div>
            
            {/* Pay Period */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Pay Period
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    name="payPeriodStart"
                    value={formData.payPeriodStart}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date *
                  </label>
                  <input
                    type="date"
                    name="payPeriodEnd"
                    value={formData.payPeriodEnd}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>
            </div>
            
            {/* Pay Information */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Pay Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Hours Worked *
                  </label>
                  <input
                    type="number"
                    name="hoursWorked"
                    value={formData.hoursWorked || ''}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="40"
                    min="0"
                    step="0.1"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Hourly Rate ($) *
                  </label>
                  <input
                    type="number"
                    name="hourlyRate"
                    value={formData.hourlyRate || ''}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="25.00"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>
            </div>
            
            {/* Live Calculations */}
            <div className="bg-gray-50 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Pay Summary</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Gross Pay:</span>
                  <span className="font-semibold">${calculations.grossPay.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax (15%):</span>
                  <span className="font-semibold text-red-600">-${calculations.taxAmount.toFixed(2)}</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between text-lg">
                    <span className="font-bold text-gray-900">Net Pay:</span>
                    <span className="font-bold text-green-600">${calculations.netPay.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </form>
          
          {/* Payment Button */}
          <div className="mt-8 text-center">
            <button
              onClick={handlePayment}
              disabled={isProcessing}
              className="inline-flex items-center px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isProcessing ? (
                'Processing...'
              ) : (
                <>
                  <CreditCard className="w-5 h-5 mr-2" />
                  Pay $4.99 & Download PDF
                </>
              )}
            </button>
            
            {/* Payment Methods */}
            <div className="mt-4 flex justify-center items-center space-x-4 text-sm text-gray-500">
              <span>We accept:</span>
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-1">
                  <div className="w-8 h-5 bg-black rounded-sm flex items-center justify-center">
                    <span className="text-white text-xs font-bold"> Pay</span>
                  </div>
                  <span className="text-xs">Apple Pay</span>
                </div>
                <div className="w-8 h-5 bg-blue-600 rounded-sm flex items-center justify-center">
                  <span className="text-white text-xs font-bold">VISA</span>
                </div>
                <div className="w-8 h-5 bg-red-600 rounded-sm flex items-center justify-center">
                  <span className="text-white text-xs font-bold">MC</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>Secure payment processing • No personal data stored • Instant PDF generation</p>
        </div>
      </div>
    </div>
  );
}