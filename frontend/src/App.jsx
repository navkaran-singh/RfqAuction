import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import RFQList from './components/RFQList';
import RFQCreate from './components/RFQCreate';
import RFQDetails from './components/RFQDetails';
import { LayoutDashboard, PlusCircle } from 'lucide-react';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-slate-50">
        {/* Navigation */}
        <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16 items-center">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">A</span>
                </div>
                <Link to="/" className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-primary-800">
                  AuctionFlow
                </Link>
              </div>
              <div className="flex gap-4">
                <Link to="/" className="flex items-center gap-1 text-slate-600 hover:text-primary-600 font-medium transition-colors">
                  <LayoutDashboard size={18} />
                  Dashboard
                </Link>
                <Link to="/create" className="flex items-center gap-1 text-slate-600 hover:text-primary-600 font-medium transition-colors">
                  <PlusCircle size={18} />
                  New RFQ
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Routes>
            <Route path="/" element={<RFQList />} />
            <Route path="/create" element={<RFQCreate />} />
            <Route path="/rfq/:id" element={<RFQDetails />} />
          </Routes>
        </main>

        <footer className="mt-auto py-8 text-center text-slate-400 text-sm">
          &copy; 2026 AuctionFlow Systems. Simplified British Auction Logic Demo.
        </footer>
      </div>
    </Router>
  );
}

export default App;
