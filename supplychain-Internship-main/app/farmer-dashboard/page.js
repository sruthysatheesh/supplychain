"use client"
import Link from "next/link";
import { ethers } from "ethers";
import Footer from "../../components/Footer/page";
import { useState, useEffect, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import { useAuth } from '../../context/AuthContext';
import { useRouter } from 'next/navigation';

export default function FarmerDashboard() {
  const { user, logout, loading: authLoading } = useAuth();

  const contractAddress = "0x2C2B9C9a4a25e24B174f26114e8926a9f2128FE4";
  const contractABI = [
    {"anonymous":false,"inputs":[{"indexed":false,"internalType":"string","name":"farmerId","type":"string"},{"indexed":false,"internalType":"string","name":"productType","type":"string"},{"indexed":false,"internalType":"string","name":"productName","type":"string"},{"indexed":false,"internalType":"string","name":"harvestDate","type":"string"},{"indexed":false,"internalType":"string","name":"quantity","type":"string"},{"indexed":false,"internalType":"uint256","name":"timestamp","type":"uint256"},{"indexed":false,"internalType":"address","name":"addedBy","type":"address"}],"name":"ProductAdded","type":"event"},{"inputs":[{"internalType":"string","name":"_farmerId","type":"string"},{"internalType":"string","name":"_productType","type":"string"},{"internalType":"string","name":"_productName","type":"string"},{"internalType":"string","name":"_harvestDate","type":"string"},{"internalType":"string","name":"_quantity","type":"string"}],"name":"addProduct","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"index","type":"uint256"}],"name":"getProduct","outputs":[{"internalType":"string","name":"farmerId","type":"string"},{"internalType":"string","name":"productType","type":"string"},{"internalType":"string","name":"productName","type":"string"},{"internalType":"string","name":"harvestDate","type":"string"},{"internalType":"string","name":"quantity","type":"string"},{"internalType":"uint256","name":"timestamp","type":"uint256"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"getProductCount","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"}
  ];

  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [recentProducts, setRecentProducts] = useState([]);
  const [isFetchingProducts, setIsFetchingProducts] = useState(false);
  const [fetchProductsError, setFetchProductsError] = useState("");

  const [productFormData, setProductFormData] = useState({
      farmerId: '',
      productType: '',
      productName: '',
      harvestDate: '',
      quantity: ''
  });
  const router = useRouter();

  useEffect(() => {
      if (user) {
          setProductFormData(prev => ({ ...prev, farmerId: user.name }));
      }
  }, [user]);

  const handleProductFormChange = (e) => {
      const { name, value } = e.target;
      setProductFormData(prev => ({ ...prev, [name]: value }));
  };

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    return new Date(Number(timestamp) * 1000).toLocaleDateString();
  };

  const fetchRecentProducts = useCallback(async () => {
    if (typeof window.ethereum === "undefined") {
        setFetchProductsError("MetaMask not found. Please install MetaMask to interact with the blockchain.");
        return;
    }
    setIsFetchingProducts(true);
    setFetchProductsError("");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(contractAddress, contractABI, provider);
      const countBigInt = await contract.getProductCount();
      const count = Number(countBigInt);

      if (count === 0) {
        setRecentProducts([]);
        setIsFetchingProducts(false);
        return;
      }
      const productsToFetch = [];
      const numToDisplay = Math.min(count, 5);
      for (let i = 0; i < numToDisplay; i++) {
        const productIndex = count - 1 - i;
        const productData = await contract.getProduct(productIndex);
        productsToFetch.push({
          farmerId: productData.farmerId,
          productType: productData.productType,
          productName: productData.productName,
          harvestDate: productData.harvestDate,
          quantity: productData.quantity,
          timestamp: productData.timestamp,
          id: productIndex,
        });
      }
      setRecentProducts(productsToFetch);
    } catch (error) {
      console.error("Failed to fetch recent products:", error);
      setFetchProductsError("Could not load recent products. Ensure you are on the correct network.");
    } finally {
      setIsFetchingProducts(false);
    }
  }, [contractAddress, contractABI]);

  useEffect(() => {
    fetchRecentProducts();
  }, [fetchRecentProducts]);

  async function handleSubmitToBlockchain(event) {
    event.preventDefault();
    setStatusMessage("");
    setIsError(false);
    if (!productFormData.farmerId || !productFormData.productName || !productFormData.quantity) {
        setStatusMessage("Farmer ID, Product Name, and Quantity are required.");
        setIsError(true);
        return;
    }
    setIsLoading(true);
    setStatusMessage("Connecting to wallet...");
    try {
      if (typeof window.ethereum === "undefined") throw new Error("Please install MetaMask!");
      
      await window.ethereum.request({ method: "eth_requestAccounts" });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(contractAddress, contractABI, signer);

      setStatusMessage("Submitting product details... Please confirm in your wallet.");
      const tx = await contract.addProduct(
        productFormData.farmerId,
        productFormData.productType,
        productFormData.productName,
        productFormData.harvestDate,
        productFormData.quantity
      );

      setStatusMessage("Transaction submitted. Waiting for confirmation...");
      await tx.wait();
      setStatusMessage("Product details added to blockchain successfully!");
      setIsError(false);
      setProductFormData({
          ...productFormData,
          productType: '',
          productName: '',
          harvestDate: '',
          quantity: ''
      });
      fetchRecentProducts();
    } catch (error) {
      console.error("Blockchain transaction failed:", error);
      let friendlyMessage = "Failed to submit data to blockchain.";
      if (error.code === 4001) friendlyMessage = "Transaction rejected by user.";
      const reason = error.reason || (error.data ? error.data.message : null);
      setStatusMessage(friendlyMessage + (reason ? ` Reason: ${reason}` : ''));
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }

  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWarehouse, setSelectedWarehouse] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [isRequesting, setIsRequesting] = useState(false);
  const mockWarehouses = [ { id: "WH-001", name: "Cold Storage North", location: "Nairobi", capacity: "1000 tons", available: true }, { id: "WH-002", name: "Dry Storage Central", location: "Mombasa", capacity: "800 tons", available: true }, { id: "WH-003", name: "Organic Storage West", location: "Kisumu", capacity: "500 tons", available: false }, { id: "WH-004", name: "Premium Storage East", location: "Nakuru", capacity: "1200 tons", available: true }, ];
  const fetchWarehouses = useCallback(async () => { try { setTimeout(() => { setWarehouses(mockWarehouses.filter(wh => wh.available)); }, 500); } catch (error) { console.error("Error fetching warehouses:", error); setWarehouses([]); } }, []);
  const handleWarehouseRequest = async () => { if (!selectedWarehouse) { setRequestMessage("Please select a warehouse"); return; } setIsRequesting(true); setRequestMessage("Processing request..."); try { setTimeout(() => { setRequestMessage(`Success! Request sent to ${selectedWarehouse}`); setIsRequesting(false); setSelectedWarehouse(""); fetchWarehouses(); }, 2000); } catch (error) { console.error("Warehouse request failed:", error); setRequestMessage("Failed to send request. Please try again."); setIsRequesting(false); } };
  const [data, setData] = useState([]);
  useEffect(() => { const fetchSheetData = async () => { const res = await fetch("https://script.google.com/macros/s/AKfycbxm1V-sNB2PiwhlPsaVZLIDE3BYkAHdkBbwIr3hiYi26FZ5TGtTnZRohnWmMmhgc1vK/exec?type=json"); const json = await res.json(); const parsed = json.map(entry => ({ ...entry, timestamp: new Date(entry.timestamp).toLocaleTimeString(), temperature: Number(entry.temperature), humidity: Number(entry.humidity), soil: Number(entry.soil), rain: Number(entry.rain), })); setData(parsed); }; fetchSheetData(); const interval = setInterval(fetchSheetData, 10000); return () => clearInterval(interval); }, []);
  const graphBlock = (title, color, dataKey) => ( <div className="w-full h-[300px] p-4"> <h2 className="text-xl font-semibold mb-2">{title}</h2> <ResponsiveContainer width="100%" height="100%"> <LineChart data={data}> <CartesianGrid strokeDasharray="3 3" /> <XAxis dataKey="timestamp" /> <YAxis domain={['dataMin - 5', 'dataMax + 5']} /> <Tooltip /> <Line type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} dot={false} /> </LineChart> </ResponsiveContainer> </div> );

    if (authLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg font-semibold">Loading Dashboard...</div>
      </div>
    );
  }

  // 🚫 Not logged in
  if (!user) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen text-center">
        <p className="text-xl mb-4">You are not logged in.</p>
        <p className="text-gray-600 mb-6">Please log in to access the Farmer Dashboard.</p>
        <Link
          href="/#signup"
          className="bg-green-600 text-white hover:bg-green-700 rounded-full px-8 py-3 font-semibold"
        >
          Home
        </Link>
      </div>
    );
  }

  // ❌ Logged in but wrong role
  if (user.role !== "Farmer") {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen text-center">
        <p className="text-xl mb-4">Access Denied</p>
        <p className="text-gray-600 mb-6">
          Your role (<strong>{user.role}</strong>) does not have permission to access this dashboard.
        </p>
        <Link
          href="/"
          className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-8 py-3 font-semibold"
        >
          Go Back Home
        </Link>
      </div>
    );
  }


  return (
    <div className="flex flex-col min-h-screen">
      <header className="w-full py-4 px-6 md:px-12 lg:px-20 bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="bg-green-600 rounded-full p-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10H12V2z" /><path d="M21 12a9 9 0 0 0-9-9v9h9z" /></svg>
            </div>
            <span className="font-bold text-lg">Innovest AgriChain</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-gray-700 font-medium">Farmer</span>
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center font-bold text-green-700 border-2 border-green-200">
                {user.name.charAt(0).toUpperCase()}
            </div>
          <button onClick={logout} className="p-2 bg-red-500 text-white rounded">Logout</button>

          </div>
        </div>
      </header>

      <section className="bg-green-50 py-12 md:py-20">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="md:w-1/2">
              <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
                Welcome, {user.name}!
              </h1>
              <p className="text-lg text-gray-600 mb-6">
                Manage your farm's supply chain data, track shipments, and receive instant payments—all in one secure blockchain-powered platform.
              </p>
              <div className="flex gap-4">
                <Link href="/register-farm" className="bg-green-600 text-white hover:bg-green-700 rounded-full px-6 py-3 text-sm font-semibold">
                  Register Farm
                </Link>
                <Link href="#scan-section" className="bg-white text-green-600 hover:bg-gray-100 rounded-full px-6 py-3 text-sm font-semibold border border-green-600">
                  Register Product
                </Link>
              </div>
            </div>
            <div className="md:w-1/2">
              <img src="https://plus.unsplash.com/premium_photo-1682125843235-8b31e5800095?q=80&w=2070&auto=format&fit=crop" alt="Farmer using AgriChain" className="rounded-lg shadow-lg" />
            </div>
          </div>
        </div>
      </section>
      
      <section id="scan-section" className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-6">
          <div className="bg-green-50 p-8 rounded-xl shadow-sm border border-green-100">
            <h3 className="text-xl font-semibold text-gray-800 mb-6">Enter Product Details</h3>
            <form className="space-y-4" onSubmit={handleSubmitToBlockchain}>
              <div>
                <label htmlFor="farmerId" className="block text-sm font-medium text-gray-700 mb-1">Farmer ID (auto-filled)</label>
                <input type="text" id="farmerId" name="farmerId" readOnly value={productFormData.farmerId} className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 cursor-not-allowed" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="productType" className="block text-sm font-medium text-gray-700 mb-1">Product Type</label>
                  <select id="productType" name="productType" value={productFormData.productType} onChange={handleProductFormChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500" ><option value="">Select type...</option><option value="grains">Grains</option><option value="vegetables">Vegetables</option><option value="fruits">Fruits</option><option value="dairy">Dairy</option><option value="meat">Meat</option><option value="other">Other</option></select>
                </div>
                <div>
                  <label htmlFor="productName" className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                  <input type="text" id="productName" name="productName" required value={productFormData.productName} onChange={handleProductFormChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500" placeholder="e.g., Organic Apples" />
                </div>
                <div>
                  <label htmlFor="harvestDate" className="block text-sm font-medium text-gray-700 mb-1">Harvest Date</label>
                  <input type="date" id="harvestDate" name="harvestDate" value={productFormData.harvestDate} onChange={handleProductFormChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500" />
                </div>
                <div>
                  <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-1">Product Quantity *</label>
                  <input type="text" id="quantity" name="quantity" required value={productFormData.quantity} onChange={handleProductFormChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500" placeholder="e.g., 100 kg" />
                </div>
              </div>
              {statusMessage && ( <div className={`mt-4 p-3 rounded-md text-sm ${isError ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}> {statusMessage} </div> )}
              <div><button type="submit" disabled={isLoading} className="w-full bg-green-600 text-white hover:bg-green-700 rounded-lg px-6 py-3 text-base font-semibold shadow-sm disabled:opacity-50 disabled:cursor-not-allowed" >{isLoading ? "Submitting..." : "Add Product to Blockchain"}</button></div>
            </form>
          </div>
          <div className="mt-12">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Recently Added Products</h3>
            <div className="bg-green-50 p-6 rounded-lg shadow-sm border border-green-100">
                {isFetchingProducts && <p className="text-center text-gray-600 py-4">Loading products...</p>}
                {fetchProductsError && <p className="text-center text-red-600 py-4">{fetchProductsError}</p>}
                {!isFetchingProducts && !fetchProductsError && recentProducts.length === 0 && ( <p className="text-center text-gray-600 py-4">No products found on the blockchain yet.</p> )}
                {!isFetchingProducts && !fetchProductsError && recentProducts.length > 0 && (
                    <div className="overflow-x-auto">
                        <table className="min-w-full">
                            <thead><tr className="border-b"><th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Date Added</th><th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Product Name</th><th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Farmer ID</th><th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Type</th><th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Quantity</th></tr></thead>
                            <tbody>
                                {recentProducts.map((product) => (
                                    <tr key={product.id} className="border-b hover:bg-green-100"><td className="py-3 px-4 text-sm text-gray-700">{formatTimestamp(product.timestamp)}</td><td className="py-3 px-4 text-sm text-gray-700">{product.productName}</td><td className="py-3 px-4 text-sm text-gray-700">{product.farmerId}</td><td className="py-3 px-4 text-sm text-gray-700">{product.productType || 'N/A'}</td><td className="py-3 px-4 text-sm text-gray-700">{product.quantity}</td></tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className="mt-4 text-center">
                    <button onClick={fetchRecentProducts} disabled={isFetchingProducts} className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold py-2 px-4 rounded disabled:opacity-50">
                        {isFetchingProducts ? 'Refreshing...' : 'Refresh Products'}
                    </button>
                </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
        {graphBlock("Live Temperature", "#FF5733", "temperature")}
        {graphBlock("Live Humidity", "#2980b9", "humidity")}
        {graphBlock("Live Soil Moisture", "#27ae60", "soil")}
        {graphBlock("Live Rain Level", "#8e44ad", "rain")}
      </div>

      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Warehouse Services</h2>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">Store your harvest in certified warehouses with optimal conditions and full traceability.</p>
          </div>
          <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 max-w-4xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
              <div>
                <h3 className="text-xl font-semibold text-gray-800">Need Storage Space?</h3>
                <p className="text-gray-600 mt-2">Request space in our network of certified warehouses with temperature control and real-time monitoring.</p>
              </div>
              <button onClick={() => { setShowWarehouseModal(true); fetchWarehouses(); }} className="bg-green-600 text-white hover:bg-green-700 rounded-full px-8 py-3 text-base font-semibold whitespace-nowrap">Request Warehouse</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
              <div className="bg-green-50 p-6 rounded-lg"><div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg></div><h4 className="font-semibold mb-2">Secure Storage</h4><p className="text-sm text-gray-600">24/7 monitored facilities with controlled access</p></div>
              <div className="bg-green-50 p-6 rounded-lg"><div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"></path><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path><line x1="6" y1="1" x2="6" y2="4"></line><line x1="10" y1="1" x2="10" y2="4"></line><line x1="14" y1="1" x2="14" y2="4"></line></svg></div><h4 className="font-semibold mb-2">Optimal Conditions</h4><p className="text-sm text-gray-600">Temperature and humidity controlled environments</p></div>
              <div className="bg-green-50 p-6 rounded-lg"><div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg></div><h4 className="font-semibold mb-2">Instant Booking</h4><p className="text-sm text-gray-600">Reserve space instantly with smart contracts</p></div>
            </div>
          </div>
        </div>
      </section>

      {showWarehouseModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6"><h3 className="text-2xl font-bold text-gray-900">Request Warehouse Space</h3><button onClick={() => setShowWarehouseModal(false)} className="text-gray-500 hover:text-gray-700"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button></div>
              <div className="mb-6">
                <h4 className="font-semibold mb-3">Available Warehouses</h4>
                {warehouses.length === 0 ? (<p className="text-gray-500 py-4">No available warehouses found. Please check back later.</p>) : (
                  <div className="space-y-3">
                    {warehouses.map(warehouse => (<div key={warehouse.id} className={`p-4 border rounded-lg cursor-pointer transition-colors ${selectedWarehouse === warehouse.id ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:bg-gray-50'}`} onClick={() => setSelectedWarehouse(warehouse.id)}><div className="flex justify-between items-start"><div><h5 className="font-medium">{warehouse.name}</h5><p className="text-sm text-gray-600">{warehouse.location} • {warehouse.capacity}</p></div>{selectedWarehouse === warehouse.id && (<div className="bg-green-100 text-green-800 rounded-full p-1"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg></div>)}</div></div>))}
                  </div>
                )}
              </div>
              {requestMessage && (<div className={`mb-4 p-3 rounded-md ${requestMessage.includes("Success") ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{requestMessage}</div>)}
              <div className="flex justify-end gap-3 pt-4"><button onClick={() => setShowWarehouseModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">Cancel</button><button onClick={handleWarehouseRequest} disabled={isRequesting || !selectedWarehouse} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed">{isRequesting ? "Sending Request..." : "Confirm Request"}</button></div>
            </div>
          </div>
        </div>
      )}

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-6 md:px-12 lg:px-20">
          <h2 className="text-3xl font-bold text-center mb-12">What You Can Do</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-green-50 p-6 rounded-lg shadow-sm border border-green-100"><div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg></div><h3 className="text-xl font-semibold mb-2">Register Farm</h3><p className="text-gray-600 mb-4">Securely register your farm on the blockchain with verified location and certification data.</p><Link href="/register-farm" className="text-green-600 font-medium text-sm">Get Started →</Link></div>
            <div className="bg-green-50 p-6 rounded-lg shadow-sm border border-green-100"><div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5" /><path d="M8.5 8.5v.01" /><path d="M16 15.5v.01" /><path d="M12 12v.01" /><path d="M11 17v.01" /><path d="M7 14v.01" /></svg></div><h3 className="text-xl font-semibold mb-2">Log Harvest Data</h3><p className="text-gray-600 mb-4">Record harvest details (batch, weight, quality) immutably on-chain for full traceability.</p><Link href="/log-harvest" className="text-green-600 font-medium text-sm">Log Now →</Link></div>
            <div className="bg-green-50 p-6 rounded-lg shadow-sm border border-green-100"><div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600"><path d="M3 3h18v18H3z" /><path d="M12 8v8" /><path d="M8 12h8" /></svg></div><h3 className="text-xl font-semibold mb-2">Track Shipments</h3><p className="text-gray-600 mb-4">Monitor real-time location and condition of your products as they move through the supply chain.</p><Link href="/track-shipments" className="text-green-600 font-medium text-sm">View Map →</Link></div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}