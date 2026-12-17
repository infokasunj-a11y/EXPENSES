import React, { useState, useEffect, useRef } from 'react';
import { 
  Banknote, Briefcase, Utensils, Flame, Home, Car, 
  ShoppingBag, Film, Heart, HelpCircle, Plus, Trash2, 
  Edit2, X, BarChart2, List, Settings, Search, 
  RefreshCw, TrendingUp, Calendar, User, ArrowUpRight, 
  ArrowDownRight, Building2, Percent, Sparkles, PieChart, ShieldCheck,
  Printer, FileText, CheckCircle2, Download, Image as ImageIcon, Loader2,
  Camera, Upload, Users, Globe, AlertTriangle
} from 'lucide-react';
import { SENASUMA_LOGO_B64 } from './logoData';

// Configuration
const CATEGORIES = {
  income: [
    { name: 'Hotel Income', icon: Building2, color: 'bg-gradient-to-r from-amber-500 to-emerald-500', text: 'text-amber-500', isHotel: true },
    { name: 'Salary', icon: Banknote, color: 'bg-emerald-500', text: 'text-emerald-500' },
    { name: 'Business', icon: Briefcase, color: 'bg-blue-500', text: 'text-blue-500' },
    { name: 'Investments', icon: TrendingUp, color: 'bg-teal-500', text: 'text-teal-500' },
    { name: 'Other Income', icon: Plus, color: 'bg-slate-500', text: 'text-slate-500' }
  ],
  expense: [
    { name: 'Food & Drinks', icon: Utensils, color: 'bg-amber-500', text: 'text-amber-500' },
    { name: 'Bills & Utilities', icon: Flame, color: 'bg-red-500', text: 'text-red-500' },
    { name: 'Rent & Home', icon: Home, color: 'bg-indigo-500', text: 'text-indigo-500' },
    { name: 'Transport & Fuel', icon: Car, color: 'bg-cyan-500', text: 'text-cyan-500' },
    { name: 'Shopping', icon: ShoppingBag, color: 'bg-pink-500', text: 'text-pink-500' },
    { name: 'Entertainment', icon: Film, color: 'bg-purple-500', text: 'text-purple-500' },
    { name: 'Medical & Health', icon: Heart, color: 'bg-rose-500', text: 'text-rose-500' },
    { name: 'Other Expense', icon: HelpCircle, color: 'bg-slate-500', text: 'text-slate-500' }
  ]
};

const PROFILES = ['Husband', 'Wife'];
const TX_CACHE_KEY = 'senasuma_transactions_cache_v1';
const GUESTS_CACHE_KEY = 'senasuma_guests_cache_v1';

const loadCachedArray = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveCachedArray = (key, data) => {
  try {
    if (Array.isArray(data)) {
      localStorage.setItem(key, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota errors
  }
};

export default function App() {
  // Navigation & UI States
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard', 'transactions', 'bills', 'guests', 'analytics', 'settings'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Data States (hydrated instantly from local cache while server syncs)
  const [transactions, setTransactions] = useState(() => loadCachedArray(TX_CACHE_KEY));
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Form States for Transactions
  const [formType, setFormType] = useState('income');
  const [formAmount, setFormAmount] = useState('');
  const [formCategory, setFormCategory] = useState('Hotel Income');
  const [formCommissionRate, setFormCommissionRate] = useState('23');
  const [formDate, setFormDate] = useState(getTodayString());
  const [formNotes, setFormNotes] = useState('');
  const [formUser, setFormUser] = useState('Husband');
  const [editingId, setEditingId] = useState(null);

  // Bill Generator States
  const [billGuestName, setBillGuestName] = useState('');
  const [billRoomNo, setBillRoomNo] = useState('Deluxe Room #101');
  const [billCheckIn, setBillCheckIn] = useState(getTodayString());
  const [billCheckOut, setBillCheckOut] = useState(getTodayString());
  const [billRate, setBillRate] = useState('15000');
  const [billNights, setBillNights] = useState('2');
  const [billUsdAmount, setBillUsdAmount] = useState('');
  const [billExtra1Name, setBillExtra1Name] = useState('');
  const [billExtra1Amount, setBillExtra1Amount] = useState('0');
  const [billExtra2Name, setBillExtra2Name] = useState('');
  const [billExtra2Amount, setBillExtra2Amount] = useState('0');
  const [billDiscount, setBillDiscount] = useState('0');
  const [billCustomNote, setBillCustomNote] = useState('');
  const [billNotes, setBillNotes] = useState('Thank you for staying with us!');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [syncedBillSuccess, setSyncedBillSuccess] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingImg, setDownloadingImg] = useState(false);
  const [receiptNo] = useState(() => Math.floor(100000 + Math.random() * 900000));
  const billRef = useRef(null);

  // Filter States
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Guest Passport Scanner & Day Summary States
  const [guests, setGuests] = useState(() => loadCachedArray(GUESTS_CACHE_KEY));
  const [guestFullName, setGuestFullName] = useState('');
  const [guestCountry, setGuestCountry] = useState('');
  const [guestPassportNo, setGuestPassportNo] = useState('');
  const [guestDob, setGuestDob] = useState('');
  const [guestGender, setGuestGender] = useState('');
  const [guestRoomNo, setGuestRoomNo] = useState('Deluxe Room #101');
  const [guestCheckIn, setGuestCheckIn] = useState(getTodayString());
  const [guestCheckOut, setGuestCheckOut] = useState(getTodayString());
  const [guestCount, setGuestCount] = useState('1');
  const [guestNotes, setGuestNotes] = useState('');
  const [guestMrzVerified, setGuestMrzVerified] = useState(false);
  const [editingGuestId, setEditingGuestId] = useState(null);
  const [scanningPassport, setScanningPassport] = useState(false);
  const [scanStatusMsg, setScanStatusMsg] = useState(null);
  const [scanPreviewUrl, setScanPreviewUrl] = useState('');
  const [passportApiReady, setPassportApiReady] = useState(true);
  const [savingGuest, setSavingGuest] = useState(false);
  const [summaryDate, setSummaryDate] = useState(getTodayString());
  const [summaryFilterMode, setSummaryFilterMode] = useState('staying'); // 'arrivals' | 'staying' | 'all'
  const [downloadingSummaryPdf, setDownloadingSummaryPdf] = useState(false);
  const summaryRef = useRef(null);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  // Host info
  const [hostUrl, setHostUrl] = useState('');

  // Fetch Transactions & Guests on Mount + keep Render warm while app is open
  useEffect(() => {
    fetchTransactions();
    fetchGuests();
    checkPassportStatus();
    setHostUrl(window.location.origin);

    const keepAliveTimer = setInterval(() => {
      fetch('/api/health', { headers: { 'ngrok-skip-browser-warning': 'true' } }).catch(() => {});
    }, 4 * 60 * 1000);

    return () => clearInterval(keepAliveTimer);
  }, []);

  const fetchTransactions = async (isRetry = false) => {
    setLoading(true);
    if (!isRetry) setError(null);
    try {
      const response = await fetch('/api/transactions', {
        headers: {
          'ngrok-skip-browser-warning': 'true'
        }
      });
      if (!response.ok) throw new Error('Failed to fetch transactions');
      const data = await response.json();
      setTransactions(data);
      saveCachedArray(TX_CACHE_KEY, data);
      setError(null);
    } catch (err) {
      if (!isRetry) {
        setError('Waking up cloud server... please wait a few seconds.');
        setTimeout(() => fetchTransactions(true), 4500);
      } else {
        setError('Cannot connect to server. Showing cached offline data.');
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Pre-fill category when type changes
  useEffect(() => {
    if (!editingId) {
      setFormCategory(CATEGORIES[formType][0].name);
    }
  }, [formType]);

  // Handle Form Submission for Transactions
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formAmount || isNaN(formAmount) || parseFloat(formAmount) <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    const isHotel = formCategory === 'Hotel Income';
    const transactionData = {
      amount: parseFloat(formAmount),
      type: formType,
      category: formCategory,
      commissionRate: isHotel ? (parseFloat(formCommissionRate) || 23) : 0,
      date: formDate,
      notes: formNotes.trim(),
      addedBy: isHotel ? 'Common (Hotel)' : formUser
    };

    setLoading(true);
    try {
      let response;
      if (editingId) {
        response = await fetch(`/api/transactions/${editingId}`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true'
          },
          body: JSON.stringify(transactionData)
        });
      } else {
        response = await fetch('/api/transactions', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true'
          },
          body: JSON.stringify(transactionData)
        });
      }

      if (!response.ok) throw new Error('Failed to save transaction');
      
      await fetchTransactions();
      closeFormModal();
    } catch (err) {
      alert('Error saving transaction. Check your connection.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Open modal for editing
  const handleEdit = (tx) => {
    setEditingId(tx.id);
    setFormType(tx.type);
    setFormAmount(tx.amount.toString());
    setFormCategory(tx.category);
    setFormCommissionRate((tx.commissionRate !== undefined ? tx.commissionRate : 23).toString());
    setFormDate(tx.date || getTodayString());
    setFormNotes(tx.notes || '');
    setFormUser(tx.addedBy || 'Husband');
    setIsModalOpen(true);
  };

  // Handle Deletion
  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/transactions/${id}`, {
        method: 'DELETE',
        headers: {
          'ngrok-skip-browser-warning': 'true'
        }
      });
      if (!response.ok) throw new Error('Failed to delete transaction');
      await fetchTransactions();
    } catch (err) {
      alert('Error deleting transaction.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const closeFormModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormAmount('');
    setFormNotes('');
    setFormDate(getTodayString());
    setFormType('income');
    setFormCategory('Hotel Income');
    setFormCommissionRate('23');
    setFormUser('Husband');
  };

  // --- Bill Generator Calculations & Handlers ---
  const roomTotal = (parseFloat(billRate) || 0) * (parseFloat(billNights) || 1);
  const extra1Val = parseFloat(billExtra1Amount) || 0;
  const extra2Val = parseFloat(billExtra2Amount) || 0;
  const extraTotal = extra1Val + extra2Val;
  const discountTotal = parseFloat(billDiscount) || 0;
  const billGrandTotal = Math.max(0, roomTotal + extraTotal - discountTotal);

  // Sync Generated Bill directly into Hotel Income
  const handleSyncBillToIncome = async () => {
    if (billGrandTotal <= 0) {
      alert('Please enter a valid bill total');
      return;
    }

    const transactionData = {
      amount: billGrandTotal,
      type: 'income',
      category: 'Hotel Income',
      commissionRate: 23,
      date: billCheckIn || getTodayString(),
      notes: `Bill: ${billGuestName || 'Guest'} (${billRoomNo})${billUsdAmount.trim() ? ` [USD ${billUsdAmount.trim().replace(/^USD\s*/i, '')}]` : ''}`,
      addedBy: 'Common (Hotel)'
    };

    setLoading(true);
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(transactionData)
      });

      if (!response.ok) throw new Error('Failed to sync bill');
      
      await fetchTransactions();
      setSyncedBillSuccess(true);
      setTimeout(() => setSyncedBillSuccess(false), 4000);
    } catch (err) {
      alert('Error syncing bill to income.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Dynamic script loader for html2canvas and jsPDF (works seamlessly on mobile and desktop)
  const getPdfTools = async () => {
    if (window.jspdf && window.html2canvas) {
      return { jsPDF: window.jspdf.jsPDF, html2canvas: window.html2canvas };
    }

    const loadScript = (src) => new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) {
        if (existing.dataset.loaded === 'true') return resolve();
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', (e) => reject(e));
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => {
        s.dataset.loaded = 'true';
        resolve();
      };
      s.onerror = (e) => reject(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });

    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');

    return { 
      jsPDF: window.jspdf ? window.jspdf.jsPDF : null, 
      html2canvas: window.html2canvas 
    };
  };

  // Capture receipt element into a crisp, fixed-width high-DPI canvas for A6 output
  const captureBillCanvas = async () => {
    const { jsPDF, html2canvas } = await getPdfTools();
    if (!html2canvas || !jsPDF) {
      throw new Error('PDF libraries could not be loaded');
    }

    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const element = billRef.current;
    const canvas = await html2canvas(element, {
      scale: 4, // Ultra-high DPI for sharp colorful print
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 400,
      onclone: (clonedDoc) => {
        const clonedBill = clonedDoc.getElementById('printable-bill');
        if (clonedBill) {
          clonedBill.style.width = '380px';
          clonedBill.style.maxWidth = '380px';
          clonedBill.style.minHeight = '552px';
          clonedBill.style.display = 'flex';
          clonedBill.style.flexDirection = 'column';
          clonedBill.style.justifyContent = 'space-between';
          clonedBill.style.padding = '10px';
          clonedBill.style.margin = '0';
          clonedBill.style.borderRadius = '0';
          clonedBill.style.border = 'none';
          clonedBill.style.boxShadow = 'none';
          clonedBill.style.backgroundColor = '#ffffff';
        }
      }
    });

    return { canvas, jsPDF };
  };

  // Download resized Bill PDF (Width 103mm x Height 149mm / 10.3cm x 14.9cm) - Colorful & Full-Paper Fill!
  const handleDownloadA6Pdf = async () => {
    if (!billRef.current) return;
    setDownloadingPdf(true);
    try {
      const { canvas, jsPDF } = await captureBillCanvas();
      const imgData = canvas.toDataURL('image/png');

      // Resized Paper Dimensions in mm: Width 103mm (10.3 cm) x Height 149mm (14.9 cm)
      const pdfWidth = 103;
      const pdfHeight = 149;
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pdfWidth, pdfHeight]
      });

      const margin = 2.5; // 2.5mm printer-safe margin so edges never clip on physical printers
      const availableWidth = pdfWidth - (margin * 2); // 98mm
      const availableHeight = pdfHeight - (margin * 2); // 144mm

      let renderWidth = availableWidth;
      let renderHeight = (canvas.height * renderWidth) / canvas.width;

      // Fit gracefully onto single sheet
      if (renderHeight > availableHeight) {
        renderHeight = availableHeight;
        renderWidth = (canvas.width * renderHeight) / canvas.height;
      }

      const x = (pdfWidth - renderWidth) / 2;
      const y = renderHeight < (pdfHeight - 4) ? Math.max(margin, (pdfHeight - renderHeight) / 2) : margin;

      pdf.addImage(imgData, 'PNG', x, y, renderWidth, renderHeight, undefined, 'FAST');
      
      const guestCleanName = (billGuestName || 'Guest').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
      pdf.save(`Senasuma_Inn_Bill_${guestCleanName}_${receiptNo}.pdf`);
    } catch (err) {
      console.error('PDF error:', err);
      alert('Error downloading A6 PDF. Please check your internet connection.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Download high-resolution A6 image (PNG) for WhatsApp sharing or direct phone printing
  const handleDownloadA6Image = async () => {
    if (!billRef.current) return;
    setDownloadingImg(true);
    try {
      const { canvas } = await captureBillCanvas();
      const imgData = canvas.toDataURL('image/png');
      const guestCleanName = (billGuestName || 'Guest').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
      const link = document.createElement('a');
      link.download = `Senasuma_Inn_A6_Bill_${guestCleanName}_${receiptNo}.png`;
      link.href = imgData;
      link.click();
    } catch (err) {
      console.error('Image error:', err);
      alert('Error downloading Image. Please check your internet connection.');
    } finally {
      setDownloadingImg(false);
    }
  };

  // Trigger Browser Native Print
  const handlePrint = () => {
    window.print();
  };

  // --- Passport AI Scanner, Guest Register & Day Summary Handlers ---
  const fetchGuests = async (isRetry = false) => {
    try {
      const response = await fetch('/api/guests', {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (!response.ok) throw new Error('Failed to fetch guests');
      const data = await response.json();
      const list = Array.isArray(data) ? data : [];
      setGuests(list);
      saveCachedArray(GUESTS_CACHE_KEY, list);
    } catch (err) {
      if (!isRetry) {
        setTimeout(() => fetchGuests(true), 4500);
      }
      console.error('Failed to fetch guests:', err);
    }
  };

  const checkPassportStatus = async () => {
    try {
      const res = await fetch('/api/passport-status', {
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (res.ok) {
        const data = await res.json();
        setPassportApiReady(Boolean(data.configured));
      }
    } catch (err) {
      console.error('Status check error:', err);
    }
  };

  const compressPassportImage = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        // 1024px @ 0.80 JPEG is ~70KB (3x faster upload + 2-3x faster Vision AI) while keeping MRZ sharp
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.80);
        resolve(compressedDataUrl);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  const handlePassportFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setScanningPassport(true);
    setScanStatusMsg(null);
    setGuestMrzVerified(false);

    try {
      const compressedDataUrl = await compressPassportImage(file);
      setScanPreviewUrl(compressedDataUrl);

      const response = await fetch('/api/scan-passport', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify({
          imageBase64: compressedDataUrl,
          mimeType: 'image/jpeg'
        })
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.error === 'GEMINI_API_KEY_MISSING') {
          setPassportApiReady(false);
          setScanStatusMsg({
            type: 'warning',
            text: 'Server එකට GEMINI_API_KEY දාන්න ඕන. Render Dashboard -> Environment Variables වල GEMINI_API_KEY add කරන්න.'
          });
        } else {
          setScanStatusMsg({
            type: 'error',
            text: data.message || 'Passport scan failed. Please retake a clear photo or enter manually.'
          });
        }
        return;
      }

      if (data.fullName) setGuestFullName(data.fullName);
      if (data.country) setGuestCountry(data.country);
      if (data.passportNo) setGuestPassportNo(data.passportNo);
      if (data.dob) setGuestDob(data.dob);
      if (data.gender) setGuestGender(data.gender);
      setGuestMrzVerified(Boolean(data.mrzVerified));
      setPassportApiReady(true);

      const secText = data.durationMs ? ` (${(data.durationMs / 1000).toFixed(1)}s)` : '';
      setScanStatusMsg({
        type: data.mrzVerified ? 'verified' : 'success',
        text: data.mrzVerified
          ? `✓ Passport Scanned & MRZ Verified!${secText}`
          : `Passport scanned via Vision AI${secText}. Please verify & tap Save.`
      });
    } catch (err) {
      console.error('Passport scan failed:', err);
      setScanStatusMsg({
        type: 'error',
        text: 'Network error scanning passport. Please check internet connection.'
      });
    } finally {
      setScanningPassport(false);
    }
  };

  const resetGuestForm = () => {
    setEditingGuestId(null);
    setGuestFullName('');
    setGuestCountry('');
    setGuestPassportNo('');
    setGuestDob('');
    setGuestGender('');
    setGuestRoomNo('Deluxe Room #101');
    setGuestCheckIn(getTodayString());
    setGuestCheckOut(getTodayString());
    setGuestCount('1');
    setGuestNotes('');
    setGuestMrzVerified(false);
    setScanStatusMsg(null);
    setScanPreviewUrl('');
  };

  const handleSaveGuest = async (e) => {
    e.preventDefault();
    if (!guestFullName.trim() && !guestPassportNo.trim()) {
      alert('Please enter Guest Name or Passport No');
      return;
    }

    setSavingGuest(true);
    try {
      const payload = {
        fullName: guestFullName.trim(),
        country: guestCountry.trim(),
        passportNo: guestPassportNo.trim().toUpperCase(),
        dob: guestDob,
        gender: guestGender,
        roomNo: guestRoomNo.trim() || 'Deluxe Room #101',
        checkIn: guestCheckIn || getTodayString(),
        checkOut: guestCheckOut || guestCheckIn || getTodayString(),
        guestCount: Math.max(1, parseInt(guestCount, 10) || 1),
        notes: guestNotes.trim(),
        mrzVerified: guestMrzVerified
      };

      const url = editingGuestId ? `/api/guests/${editingGuestId}` : '/api/guests';
      const method = editingGuestId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) throw new Error('Failed to save guest');
      const savedGuest = await response.json();

      setGuests((prev) => {
        const next = editingGuestId
          ? prev.map((item) => (item.id === editingGuestId ? savedGuest : item))
          : [savedGuest, ...prev];
        saveCachedArray(GUESTS_CACHE_KEY, next);
        return next;
      });
      await fetchGuests();
      setSummaryDate(payload.checkIn);
      resetGuestForm();
      setScanStatusMsg({
        type: 'verified',
        text: editingGuestId ? 'Guest record updated!' : 'Guest saved to Day Summary!'
      });
    } catch (err) {
      alert('Error saving guest record. Check your connection.');
      console.error(err);
    } finally {
      setSavingGuest(false);
    }
  };

  const handleEditGuest = (g) => {
    setEditingGuestId(g.id);
    setGuestFullName(g.fullName || '');
    setGuestCountry(g.country || '');
    setGuestPassportNo(g.passportNo || '');
    setGuestDob(g.dob || '');
    setGuestGender(g.gender || '');
    setGuestRoomNo(g.roomNo || 'Deluxe Room #101');
    setGuestCheckIn(g.checkIn || getTodayString());
    setGuestCheckOut(g.checkOut || getTodayString());
    setGuestCount((g.guestCount || 1).toString());
    setGuestNotes(g.notes || '');
    setGuestMrzVerified(Boolean(g.mrzVerified));
    setScanStatusMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteGuest = async (id) => {
    if (!confirm('Delete this guest check-in record?')) return;
    try {
      const res = await fetch(`/api/guests/${id}`, {
        method: 'DELETE',
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      if (!res.ok) throw new Error('Failed to delete guest');
      setGuests((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveCachedArray(GUESTS_CACHE_KEY, next);
        return next;
      });
      await fetchGuests();
    } catch (err) {
      alert('Error deleting guest record.');
      console.error(err);
    }
  };

  const handleSendGuestToBill = (g) => {
    setBillGuestName(g.fullName || '');
    setBillRoomNo(g.roomNo || 'Deluxe Room #101');
    if (g.checkIn) setBillCheckIn(g.checkIn);
    if (g.checkOut) setBillCheckOut(g.checkOut);
    if (g.checkIn && g.checkOut) {
      const diffMs = new Date(g.checkOut) - new Date(g.checkIn);
      const nights = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
      if (!isNaN(nights)) setBillNights(nights.toString());
    }
    setActiveTab('bills');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const shiftSummaryDate = (deltaDays) => {
    const base = new Date(`${summaryDate || getTodayString()}T00:00:00`);
    base.setDate(base.getDate() + deltaDays);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, '0');
    const d = String(base.getDate()).padStart(2, '0');
    setSummaryDate(`${y}-${m}-${d}`);
  };

  const handleDownloadSummaryPdf = async () => {
    if (!summaryRef.current) return;
    setDownloadingSummaryPdf(true);
    try {
      const { jsPDF, html2canvas } = await getPdfTools();
      if (!html2canvas || !jsPDF) {
        throw new Error('PDF libraries could not be loaded');
      }
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      const canvas = await html2canvas(summaryRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: 820,
        onclone: (clonedDoc) => {
          const el = clonedDoc.getElementById('printable-day-summary');
          if (el) {
            el.style.width = '760px';
            el.style.maxWidth = '760px';
            el.style.padding = '20px';
            el.style.margin = '0';
            el.style.borderRadius = '0';
            el.style.border = 'none';
            el.style.boxShadow = 'none';
            el.style.backgroundColor = '#ffffff';
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = 210;
      const pdfHeight = 297;
      const margin = 8;
      const availableWidth = pdfWidth - margin * 2;
      const availableHeight = pdfHeight - margin * 2;

      let renderWidth = availableWidth;
      let renderHeight = (canvas.height * renderWidth) / canvas.width;
      if (renderHeight > availableHeight) {
        renderHeight = availableHeight;
        renderWidth = (canvas.width * renderHeight) / canvas.height;
      }

      const x = (pdfWidth - renderWidth) / 2;
      pdf.addImage(imgData, 'PNG', x, margin, renderWidth, renderHeight, undefined, 'FAST');
      pdf.save(`Senasuma_Inn_Day_Summary_${summaryDate}.pdf`);
    } catch (err) {
      console.error('Summary PDF error:', err);
      alert('Error generating Day Summary PDF. Check your internet connection.');
    } finally {
      setDownloadingSummaryPdf(false);
    }
  };

  // Date Navigation Helpers
  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const getMonthName = (m) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[m];
  };

  // --- Filtering & Hotel Calculations ---
  const monthlyTransactions = transactions.filter(tx => {
    if (!tx.date) return false;
    const parts = tx.date.split('-');
    if (parts.length < 3) return false;
    const txYear = parseInt(parts[0], 10);
    const txMonth = parseInt(parts[1], 10) - 1;
    return txYear === currentYear && txMonth === currentMonth;
  });

  // Calculate Hotel Business Aggregates
  const hotelTransactions = monthlyTransactions.filter(t => t.type === 'income' && t.category === 'Hotel Income');
  const totalHotelGross = hotelTransactions.reduce((sum, t) => sum + t.amount, 0);
  const totalHotelCommission = hotelTransactions.reduce((sum, t) => {
    const comm = t.commissionAmount !== undefined ? t.commissionAmount : (t.amount * 0.23);
    return sum + comm;
  }, 0);
  const totalHotelNet = totalHotelGross - totalHotelCommission;

  // Other Incomes
  const nonHotelIncome = monthlyTransactions
    .filter(t => t.type === 'income' && t.category !== 'Hotel Income')
    .reduce((sum, t) => sum + t.amount, 0);

  // Total Real Income (Net Hotel Income + Other Incomes)
  const totalNetIncome = totalHotelNet + nonHotelIncome;

  // Total Expenses
  const monthlyExpense = monthlyTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  // Net Pocket Savings (Net Income - Expenses)
  const netSavings = totalNetIncome - monthlyExpense;

  // Filtered transactions for History list
  const filteredTransactions = transactions.filter(tx => {
    const matchesType = filterType === 'all' ? true : tx.type === filterType;
    const matchesCategory = filterCategory === 'all' ? true : tx.category === filterCategory;
    const matchesSearch = searchQuery === '' ? true : (
      (tx.notes && tx.notes.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (tx.category && tx.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (tx.addedBy && tx.addedBy.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return matchesType && matchesCategory && matchesSearch;
  });

  // Category breakdown for Analytics
  const categoryBreakdown = monthlyTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  const totalExpenseBreakdown = Object.values(categoryBreakdown).reduce((a, b) => a + b, 0);

  const sortedCategories = Object.keys(categoryBreakdown)
    .map(name => {
      const conf = CATEGORIES.expense.find(c => c.name === name) || { color: 'bg-slate-500', text: 'text-slate-500', icon: HelpCircle };
      const amount = categoryBreakdown[name];
      const percentage = totalExpenseBreakdown > 0 ? Math.round((amount / totalExpenseBreakdown) * 100) : 0;
      return { name, amount, percentage, ...conf };
    })
    .sort((a, b) => b.amount - a.amount);

  // Day Summary filtered guests
  const daySummaryGuests = guests.filter(g => {
    if (summaryFilterMode === 'all') return true;
    const ci = g.checkIn || '';
    const co = g.checkOut || ci;
    if (summaryFilterMode === 'arrivals') {
      return ci === summaryDate;
    }
    // All Staying on summaryDate
    return ci <= summaryDate && co >= summaryDate;
  });

  const daySummaryTotalPax = daySummaryGuests.reduce((sum, g) => sum + (parseInt(g.guestCount, 10) || 1), 0);

  // Category Icon helper
  const getCategoryIcon = (categoryName, type) => {
    const pool = type === 'income' ? CATEGORIES.income : CATEGORIES.expense;
    const match = pool.find(c => c.name === categoryName);
    const IconComponent = match ? match.icon : HelpCircle;
    const colorClass = match ? match.color : 'bg-slate-500';
    return (
      <div className={`p-2.5 rounded-2xl ${colorClass} text-white shadow-sm flex items-center justify-center`}>
        <IconComponent size={20} />
      </div>
    );
  };

  // Live Commission calculations for Modal
  const isFormHotel = formCategory === 'Hotel Income';
  const parsedFormAmount = parseFloat(formAmount) || 0;
  const parsedCommissionRate = parseFloat(formCommissionRate) || 23;
  const liveCommissionAmount = isFormHotel ? (parsedFormAmount * (parsedCommissionRate / 100)) : 0;
  const liveNetAmount = isFormHotel ? (parsedFormAmount - liveCommissionAmount) : parsedFormAmount;

  return (
    <div className="flex flex-col min-h-screen bg-slate-900 text-slate-100 max-w-md mx-auto relative shadow-2xl pb-24 font-sans selection:bg-indigo-500 selection:text-white">
      {/* iOS Top Status Bar Padding */}
      <div className="safe-pt bg-gradient-to-b from-indigo-900 via-indigo-950 to-slate-900"></div>

      {/* Modern Glassmorphic Header */}
      <header className="bg-gradient-to-b from-indigo-900 via-indigo-950 to-slate-900 text-white px-5 pt-5 pb-6 rounded-b-[2.5rem] shadow-xl border-b border-indigo-500/20 backdrop-blur-lg relative overflow-hidden no-print">
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex justify-between items-center mb-5 relative z-10">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-indigo-600 p-0.5 shadow-lg shadow-indigo-500/30">
              <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center">
                <Sparkles size={20} className="text-amber-400 animate-pulse" />
              </div>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-slate-100 to-indigo-200">
                අපේ සල්ලි
              </h1>
              <p className="text-2xs text-indigo-300 font-medium">Family Budget & Hotel Tracker</p>
            </div>
          </div>
          <div className="flex items-center space-x-1.5">
            <button 
              onClick={() => setActiveTab('analytics')}
              title="Analytics"
              className={`p-2 rounded-2xl border backdrop-blur-md transition active:scale-95 ${activeTab === 'analytics' ? 'bg-amber-500/20 border-amber-400/50 text-amber-300' : 'bg-white/10 hover:bg-white/15 border-white/10 text-indigo-200'}`}
            >
              <BarChart2 size={17} />
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              title="Settings & QR"
              className={`p-2 rounded-2xl border backdrop-blur-md transition active:scale-95 ${activeTab === 'settings' ? 'bg-amber-500/20 border-amber-400/50 text-amber-300' : 'bg-white/10 hover:bg-white/15 border-white/10 text-indigo-200'}`}
            >
              <Settings size={17} />
            </button>
            <button 
              onClick={() => { fetchTransactions(); fetchGuests(); checkPassportStatus(); }}
              title="Refresh Data"
              className="p-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 backdrop-blur-md transition active:scale-95"
              disabled={loading}
            >
              <RefreshCw size={17} className={`text-indigo-200 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Month Selector */}
        <div className="flex justify-between items-center bg-slate-800/80 border border-slate-700/60 rounded-2xl px-4 py-2.5 backdrop-blur-md shadow-inner relative z-10">
          <button onClick={prevMonth} className="p-1 hover:bg-slate-700/60 rounded-xl text-indigo-300 active:scale-90 transition">◀</button>
          <div className="flex items-center space-x-2">
            <Calendar size={15} className="text-amber-400" />
            <span className="font-semibold text-xs tracking-wide text-slate-100 Outfit">
              {getMonthName(currentMonth)} {currentYear}
            </span>
          </div>
          <button onClick={nextMonth} className="p-1 hover:bg-slate-700/60 rounded-xl text-indigo-300 active:scale-90 transition">▶</button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 px-4 py-4 overflow-y-auto space-y-5">
        {error && (
          <div className="bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs p-3.5 rounded-2xl flex items-center space-x-2 backdrop-blur-md no-print">
            <span className="text-sm">⚠️</span>
            <p className="flex-1">{error}</p>
          </div>
        )}

        {/* Tab 1: Dashboard Overview */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5 fade-in">
            <div className="bg-gradient-to-br from-slate-800 via-slate-850 to-indigo-950/90 rounded-3xl p-5 shadow-2xl border border-slate-700/50 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl group-hover:bg-indigo-500/20 transition-all"></div>
              
              <div className="flex justify-between items-center">
                <p className="text-2xs font-semibold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-400" /> Net Savings Balance
                </p>
                <span className="text-3xs px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 font-bold border border-indigo-500/30">
                  Net (Post-23%)
                </span>
              </div>

              <h2 className={`text-3xl font-extrabold Outfit mt-2 tracking-tight ${netSavings >= 0 ? 'text-white' : 'text-rose-400'}`}>
                රු. {netSavings.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h2>
              
              <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-slate-700/60">
                <div className="flex items-center space-x-2 bg-emerald-950/40 p-2.5 rounded-2xl border border-emerald-500/20">
                  <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                    <ArrowUpRight size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] text-slate-400 block font-medium">Net Income</span>
                    <span className="text-xs font-bold text-emerald-400 Outfit truncate block">
                      + {totalNetIncome.toLocaleString('en-US')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 bg-rose-950/40 p-2.5 rounded-2xl border border-rose-500/20">
                  <div className="p-2 bg-rose-500/20 text-rose-400 rounded-xl">
                    <ArrowDownRight size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] text-slate-400 block font-medium">Expenses</span>
                    <span className="text-xs font-bold text-rose-400 Outfit truncate block">
                      - {monthlyExpense.toLocaleString('en-US')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Hotel Business Summary */}
            <div className="bg-gradient-to-br from-amber-950/40 via-slate-800 to-emerald-950/30 rounded-3xl p-5 shadow-xl border border-amber-500/30 relative overflow-hidden">
              <div className="flex justify-between items-center mb-3">
                <div className="flex items-center space-x-2">
                  <div className="p-2 bg-gradient-to-r from-amber-500 to-emerald-500 text-white rounded-xl shadow-md">
                    <Building2 size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-100 flex items-center gap-1.5">
                      Hotel Business Summary
                    </h3>
                    <p className="text-3xs text-amber-300">Automated 23% Commission Calculations</p>
                  </div>
                </div>
                <span className="text-3xs bg-amber-500/20 text-amber-300 font-bold px-2.5 py-1 rounded-full border border-amber-500/30 flex items-center gap-1">
                  <Percent size={11} /> 23% OTA Fee
                </span>
              </div>

              {totalHotelGross === 0 ? (
                <div className="py-4 text-center text-slate-400 text-2xs bg-slate-900/40 rounded-2xl border border-slate-800">
                  No Hotel Income recorded for this month yet.
                  <button 
                    onClick={() => { setFormType('income'); setFormCategory('Hotel Income'); setIsModalOpen(true); }}
                    className="mt-2 block mx-auto text-amber-400 font-bold hover:underline"
                  >
                    + Add Hotel Booking Income
                  </button>
                </div>
              ) : (
                <div className="space-y-3 mt-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-slate-900/60 p-2.5 rounded-2xl border border-slate-700/60 text-center">
                      <span className="text-[10px] text-slate-400 block font-medium">Gross Revenue</span>
                      <span className="text-xs font-bold text-amber-400 Outfit block mt-0.5">
                        රු. {totalHotelGross.toLocaleString()}
                      </span>
                    </div>
                    
                    <div className="bg-rose-950/30 p-2.5 rounded-2xl border border-rose-500/30 text-center">
                      <span className="text-[10px] text-rose-300 block font-medium">23% Commission</span>
                      <span className="text-xs font-bold text-rose-400 Outfit block mt-0.5">
                        - රු. {totalHotelCommission.toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-emerald-950/40 p-2.5 rounded-2xl border border-emerald-500/30 text-center">
                      <span className="text-[10px] text-emerald-300 block font-medium">Net Profit</span>
                      <span className="text-xs font-bold text-emerald-400 Outfit block mt-0.5">
                        රු. {totalHotelNet.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex justify-between text-3xs text-slate-400">
                      <span>Keep (77%): <strong>රු. {totalHotelNet.toLocaleString()}</strong></span>
                      <span>Commission (23%): <strong>රු. {totalHotelCommission.toLocaleString()}</strong></span>
                    </div>
                    <div className="w-full bg-rose-500/40 h-2.5 rounded-full overflow-hidden flex">
                      <div className="bg-gradient-to-r from-emerald-500 to-amber-400 h-full" style={{ width: '77%' }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Actions / Title */}
            <div className="flex justify-between items-center px-1">
              <h3 className="font-bold text-slate-200 text-sm tracking-wide">Recent Transactions</h3>
              <button 
                onClick={() => setActiveTab('transactions')} 
                className="text-2xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
              >
                View All →
              </button>
            </div>

            {/* Recent Transactions List */}
            <div className="space-y-2.5">
              {monthlyTransactions.length === 0 ? (
                <div className="bg-slate-800/50 rounded-3xl p-6 text-center text-slate-400 text-xs border border-dashed border-slate-700">
                  No transactions added for this month yet.
                  <button 
                    onClick={() => { setFormType('expense'); setIsModalOpen(true); }}
                    className="mt-3 block mx-auto text-indigo-400 font-bold hover:underline"
                  >
                    + Add Transaction
                  </button>
                </div>
              ) : (
                monthlyTransactions.slice(0, 4).map(tx => (
                  <div 
                    key={tx.id} 
                    className="bg-slate-800/80 hover:bg-slate-800 rounded-2xl p-3 flex items-center justify-between border border-slate-700/60 shadow-sm active:scale-98 transition cursor-pointer"
                    onClick={() => handleEdit(tx)}
                  >
                    <div className="flex items-center space-x-3">
                      {getCategoryIcon(tx.category, tx.type)}
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-semibold text-xs text-slate-100">{tx.category}</h4>
                          {tx.category === 'Hotel Income' && (
                            <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded-md font-medium">
                              -23% Comm
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-1.5 text-slate-400 text-3xs mt-0.5">
                          <Calendar size={10} />
                          <span>{tx.date}</span>
                          <span>•</span>
                          <User size={10} />
                          <span>{tx.addedBy}</span>
                          {tx.notes && (
                            <>
                              <span>•</span>
                              <span className="truncate max-w-[80px] italic text-slate-300">"{tx.notes}"</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      {tx.category === 'Hotel Income' ? (
                        <div>
                          <span className="font-bold text-xs Outfit text-emerald-400 block">
                            + { (tx.netAmount !== undefined ? tx.netAmount : (tx.amount * 0.77)).toLocaleString('en-US') }
                          </span>
                          <span className="text-[9px] text-slate-400 line-through block">
                            Gross: {tx.amount.toLocaleString()}
                          </span>
                        </div>
                      ) : (
                        <span className={`font-bold text-xs Outfit ${tx.type === 'income' ? 'text-emerald-400' : 'text-slate-200'}`}>
                          {tx.type === 'income' ? '+' : '-'} {tx.amount.toLocaleString('en-US')}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Transactions List */}
        {activeTab === 'transactions' && (
          <div className="space-y-4 fade-in">
            <div className="bg-slate-800/80 rounded-3xl p-4 shadow-sm border border-slate-700/60 space-y-3">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
                <input 
                  type="text"
                  placeholder="Search notes, categories, who added..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-900/90 border border-slate-700 rounded-2xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex space-x-2">
                {['all', 'income', 'expense'].map(t => (
                  <button
                    key={t}
                    onClick={() => setFilterType(t)}
                    className={`flex-1 text-center py-2 text-xs font-semibold rounded-xl capitalize transition ${
                      filterType === t 
                        ? 'bg-indigo-600 text-white shadow-md' 
                        : 'bg-slate-900/60 text-slate-400 hover:bg-slate-700/40'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center px-1">
              <span className="text-3xs text-slate-400 font-semibold">{filteredTransactions.length} records found</span>
            </div>

            <div className="space-y-2.5">
              {filteredTransactions.length === 0 ? (
                <div className="bg-slate-800/50 rounded-3xl p-8 text-center text-slate-400 text-xs border border-dashed border-slate-700">
                  No matching transactions found.
                </div>
              ) : (
                filteredTransactions.map(tx => (
                  <div 
                    key={tx.id} 
                    className="bg-slate-800/80 rounded-2xl p-3.5 flex items-center justify-between border border-slate-700/60 shadow-sm hover:border-slate-600 transition"
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      {getCategoryIcon(tx.category, tx.type)}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-semibold text-xs text-slate-100">{tx.category}</h4>
                          {tx.category === 'Hotel Income' && (
                            <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded-md font-semibold">
                              -23% Commission
                            </span>
                          )}
                        </div>
                        <p className="text-slate-400 text-3xs mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-indigo-300">{tx.addedBy}</span>
                          <span>•</span>
                          <span>{tx.date}</span>
                          {tx.notes && (
                            <>
                              <span>•</span>
                              <span className="text-slate-300 font-normal truncate max-w-[120px]">"{tx.notes}"</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2.5">
                      <div className="text-right">
                        {tx.category === 'Hotel Income' ? (
                          <div>
                            <span className="font-bold text-xs Outfit text-emerald-400 block">
                              + { (tx.netAmount !== undefined ? tx.netAmount : (tx.amount * 0.77)).toLocaleString('en-US') }
                            </span>
                            <span className="text-[9px] text-slate-400 line-through block">
                              Gross: {tx.amount.toLocaleString()}
                            </span>
                          </div>
                        ) : (
                          <span className={`font-bold text-xs Outfit ${tx.type === 'income' ? 'text-emerald-400' : 'text-slate-200'}`}>
                            {tx.type === 'income' ? '+' : '-'} {tx.amount.toLocaleString('en-US')}
                          </span>
                        )}
                      </div>
                      <div className="flex space-x-1">
                        <button 
                          onClick={() => handleEdit(tx)}
                          className="p-1.5 text-slate-400 hover:text-indigo-400 rounded-lg hover:bg-slate-700/50"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button 
                          onClick={() => handleDelete(tx.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-700/50"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Hotel Guest Bill / Receipt Generator */}
        {activeTab === 'bills' && (
          <div className="space-y-5 fade-in">
            {/* Bill Maker Form Card */}
            <div className="bg-slate-800/80 rounded-3xl p-5 shadow-sm border border-slate-700/60 space-y-4 no-print">
              <div className="flex justify-between items-center border-b border-slate-700/60 pb-3">
                <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                  <Printer size={18} className="text-amber-400" />
                  Hotel Guest Bill Generator
                </h3>
                <span className="text-3xs bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-md border border-emerald-500/30">
                  Print Ready
                </span>
              </div>

              {syncedBillSuccess && (
                <div className="bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-2xs p-3 rounded-2xl flex items-center space-x-2">
                  <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                  <p className="flex-1 font-semibold">Bill successfully synced to Hotel Income with 23% Commission!</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Guest Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. John Doe / Mr. Perera"
                    value={billGuestName}
                    onChange={(e) => setBillGuestName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Room / Villa No</label>
                  <input 
                    type="text" 
                    placeholder="Deluxe Room #101"
                    value={billRoomNo}
                    onChange={(e) => setBillRoomNo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Check-in Date</label>
                  <input 
                    type="date" 
                    value={billCheckIn}
                    onChange={(e) => setBillCheckIn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Check-out Date</label>
                  <input 
                    type="date" 
                    value={billCheckOut}
                    onChange={(e) => setBillCheckOut(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* USD Rate / Reference (Optional) */}
              <div className="space-y-1 bg-slate-900/60 p-2.5 rounded-2xl border border-emerald-500/30">
                <label className="text-3xs font-bold text-emerald-400 uppercase tracking-wider block">
                  USD Rate / Reference (Optional - Room Accommodation උඩින් පෙන්වීමට)
                </label>
                <div className="flex rounded-xl overflow-hidden border border-slate-700 bg-slate-950 focus-within:border-emerald-500">
                  <span className="inline-flex items-center px-3 bg-emerald-950/60 text-emerald-400 font-extrabold text-xs border-r border-slate-700/80 select-none">
                    USD
                  </span>
                  <input 
                    type="text" 
                    placeholder="e.g. 50 or 50 / Night"
                    value={billUsdAmount}
                    onChange={(e) => setBillUsdAmount(e.target.value)}
                    className="w-full px-3 py-2 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Rate / Night (රු.)</label>
                  <input 
                    type="number" 
                    placeholder="15000"
                    value={billRate}
                    onChange={(e) => setBillRate(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Nights Count</label>
                  <input 
                    type="number" 
                    placeholder="2"
                    value={billNights}
                    onChange={(e) => setBillNights(e.target.value)}
                    className="w-full px-2.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white text-center focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Extra Charge 1 */}
              <div className="space-y-1 bg-slate-900/60 p-2.5 rounded-2xl border border-slate-700/50">
                <label className="text-3xs font-bold text-amber-400 uppercase tracking-wider block">+ Extra Charge 1 (Optional)</label>
                <div className="grid grid-cols-3 gap-2">
                  <input 
                    type="text" 
                    placeholder="Charge Name (e.g. Dinner / Tour)"
                    value={billExtra1Name}
                    onChange={(e) => setBillExtra1Name(e.target.value)}
                    className="col-span-2 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                  <input 
                    type="number" 
                    placeholder="Amount"
                    value={billExtra1Amount}
                    onChange={(e) => setBillExtra1Amount(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Extra Charge 2 */}
              <div className="space-y-1 bg-slate-900/60 p-2.5 rounded-2xl border border-slate-700/50">
                <label className="text-3xs font-bold text-amber-400 uppercase tracking-wider block">+ Extra Charge 2 (Optional)</label>
                <div className="grid grid-cols-3 gap-2">
                  <input 
                    type="text" 
                    placeholder="Charge Name (e.g. Laundry / Drinks)"
                    value={billExtra2Name}
                    onChange={(e) => setBillExtra2Name(e.target.value)}
                    className="col-span-2 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                  <input 
                    type="number" 
                    placeholder="Amount"
                    value={billExtra2Amount}
                    onChange={(e) => setBillExtra2Amount(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Discount Input */}
              <div className="space-y-1">
                <label className="text-3xs font-bold text-rose-400 uppercase tracking-wider block">- Special Discount (රු.)</label>
                <input 
                  type="number" 
                  placeholder="0"
                  value={billDiscount}
                  onChange={(e) => setBillDiscount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Notes Input (Shown above TOTAL if typed) */}
              <div className="space-y-1">
                <label className="text-3xs font-bold text-sky-400 uppercase tracking-wider block">
                  Notes (Optional - Total එකට උඩින් පෙන්වීමට)
                </label>
                <textarea 
                  rows={2}
                  placeholder="Type bill note here (e.g. Advance paid / Breakfast included)..."
                  value={billCustomNote}
                  onChange={(e) => setBillCustomNote(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-2">
                {/* Primary Download Button: Resized 103mm x 149mm PDF */}
                <button
                  type="button"
                  onClick={handleDownloadA6Pdf}
                  disabled={downloadingPdf || downloadingImg}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black rounded-2xl text-xs shadow-xl active:scale-98 transition flex items-center justify-center gap-2"
                >
                  {downloadingPdf ? (
                    <>
                      <Loader2 size={16} className="animate-spin text-slate-950" />
                      <span>Generating Bill PDF...</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} className="text-slate-950 stroke-[2.5]" />
                      <span>Download Bill PDF (10.3×14.9)</span>
                    </>
                  )}
                </button>

                {/* Secondary Actions Grid */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadA6Image}
                    disabled={downloadingPdf || downloadingImg}
                    className="py-2.5 px-2 bg-slate-700/80 hover:bg-slate-700 text-white font-bold rounded-xl text-2xs shadow-md active:scale-98 transition flex items-center justify-center gap-1.5 border border-slate-600"
                    title="Download A6 image for WhatsApp or mobile printer"
                  >
                    {downloadingImg ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <ImageIcon size={13} className="text-amber-400" />
                    )}
                    <span>Save Image</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="py-2.5 px-2 bg-slate-700/80 hover:bg-slate-700 text-white font-bold rounded-xl text-2xs shadow-md active:scale-98 transition flex items-center justify-center gap-1.5 border border-slate-600"
                  >
                    <Printer size={13} className="text-sky-400" />
                    <span>Print Bill</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSyncBillToIncome}
                    className="py-2.5 px-2 bg-emerald-600/90 hover:bg-emerald-600 text-white font-bold rounded-xl text-2xs shadow-md active:scale-98 transition flex items-center justify-center gap-1.5 border border-emerald-500/40"
                  >
                    <Plus size={13} />
                    <span>Sync Income</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Printable Receipt Preview Box */}
            <div 
              ref={billRef}
              id="printable-bill"
              className="bg-white text-black rounded-2xl p-2.5 shadow-2xl border-2 border-[#1e3a8a] printable-bill-container flex flex-col justify-between gap-2 font-bold"
            >
              {/* 1. Navy Blue & White Header Banner */}
              <div 
                className="rounded-xl p-2 flex items-center gap-2 shadow-sm"
                style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)', borderBottom: '4px solid #93c5fd' }}
              >
                <div className="bg-white rounded-lg px-1.5 py-1 shrink-0 shadow border-2 border-white flex items-center justify-center">
                  <img 
                    src={SENASUMA_LOGO_B64} 
                    alt="Senasuma Inn" 
                    className="h-11 w-auto max-w-[96px] object-contain block" 
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-[20px] font-black tracking-tight uppercase leading-tight text-white">SENASUMA INN</h2>
                  <p className="text-[12.5px] font-extrabold text-[#dbeafe] leading-tight">Waterfall Road, Ella</p>
                  <p className="text-[11px] font-bold text-white leading-snug mt-0.5">Tel: +9471 411 0 211</p>
                  <p className="text-[10.5px] font-bold text-[#e2e8f0] leading-snug break-all">senasumahomestay@gmail.com</p>
                </div>
              </div>

              {/* 2. Receipt Title & Number Strip */}
              <div 
                className="rounded-lg px-2.5 py-1.5 flex items-center justify-between border-2"
                style={{ backgroundColor: '#f8fafc', borderColor: '#1e3a8a' }}
              >
                <span className="text-[11px] font-black uppercase tracking-wide text-[#0f172a] leading-snug">
                  GUEST ACCOMMODATION RECEIPT
                </span>
                <span className="text-[11px] font-black px-2 py-0.5 rounded text-white bg-[#1e3a8a] leading-snug">
                  #{receiptNo}
                </span>
              </div>

              {/* 3. Issue Date Row */}
              <div className="flex justify-between items-center px-0.5 text-[12px] font-black text-black leading-snug">
                <span>Date: {getTodayString()}</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-black border border-[#1e3a8a] bg-[#eff6ff] text-[#1e3a8a] leading-snug">
                  Senasuma Inn • Ella
                </span>
              </div>

              {/* 4. Guest & Stay Details */}
              <div 
                className="grid grid-cols-2 gap-x-3 gap-y-1.5 p-2 rounded-xl border-2"
                style={{ backgroundColor: '#f8fafc', borderColor: '#1e3a8a' }}
              >
                <div>
                  <span className="text-[#1e3a8a] text-[10.5px] uppercase font-black block leading-tight">GUEST NAME</span>
                  <span className="font-black text-black text-[14px] leading-tight block mt-0.5">{billGuestName || 'Guest Customer'}</span>
                </div>
                <div>
                  <span className="text-[#1e3a8a] text-[10.5px] uppercase font-black block leading-tight">ROOM / ACCOMMODATION</span>
                  <span className="font-black text-black text-[14px] leading-tight block mt-0.5">{billRoomNo || 'Standard Room'}</span>
                </div>
                <div>
                  <span className="text-[#1e3a8a] text-[10.5px] uppercase font-black block leading-tight">CHECK-IN</span>
                  <span className="font-black text-black text-[13.5px] leading-tight block mt-0.5">{billCheckIn}</span>
                </div>
                <div>
                  <span className="text-[#1e3a8a] text-[10.5px] uppercase font-black block leading-tight">CHECK-OUT</span>
                  <span className="font-black text-black text-[13.5px] leading-tight block mt-0.5">{billCheckOut}</span>
                </div>
              </div>

              {/* 5. Itemized Charges Table */}
              <div className="flex-1 flex flex-col justify-start">
                <table className="w-full text-[13px] text-left border-collapse text-black">
                  <thead>
                    <tr className="text-white font-black text-[11.5px] uppercase" style={{ backgroundColor: '#1e3a8a' }}>
                      <th className="py-1.5 px-2">DESCRIPTION</th>
                      <th className="py-1.5 px-1 text-center">QTY</th>
                      <th className="py-1.5 px-1 text-right">RATE</th>
                      <th className="py-1.5 px-2 text-right">TOTAL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#cbd5e1] font-black text-black">
                    <tr className="bg-white">
                      <td className="py-1.5 px-1.5 font-black text-black leading-snug text-[13.5px]">
                        {billUsdAmount.trim() && (
                          <div 
                            className="px-1.5 py-0.5 rounded text-[11.5px] font-black tracking-wide mb-1 uppercase leading-snug border-l-4"
                            style={{ backgroundColor: '#eff6ff', color: '#1e3a8a', borderColor: '#1e3a8a' }}
                          >
                            USD {billUsdAmount.trim().replace(/^USD\s*/i, '')}
                          </div>
                        )}
                        <div>Room Accommodation</div>
                      </td>
                      <td className="py-1.5 px-1 text-center font-black text-black whitespace-nowrap text-[13px]">{billNights} Nights</td>
                      <td className="py-1.5 px-1 text-right font-black text-black whitespace-nowrap text-[13px]">රු. {(parseFloat(billRate)||0).toLocaleString()}</td>
                      <td className="py-1.5 px-1.5 text-right font-black text-black whitespace-nowrap text-[13.5px]">රු. {roomTotal.toLocaleString()}</td>
                    </tr>
                    {extra1Val > 0 && (
                      <tr className="bg-[#f8fafc]">
                        <td className="py-1.5 px-1.5 font-black text-black text-[13.5px]">{billExtra1Name.trim() || 'Extra Charge 1'}</td>
                        <td className="py-1.5 px-1 text-center font-black text-black text-[13px]">1</td>
                        <td className="py-1.5 px-1 text-right font-black text-black whitespace-nowrap text-[13px]">රු. {extra1Val.toLocaleString()}</td>
                        <td className="py-1.5 px-1.5 text-right font-black text-black whitespace-nowrap text-[13.5px]">රු. {extra1Val.toLocaleString()}</td>
                      </tr>
                    )}
                    {extra2Val > 0 && (
                      <tr className="bg-white">
                        <td className="py-1.5 px-1.5 font-black text-black text-[13.5px]">{billExtra2Name.trim() || 'Extra Charge 2'}</td>
                        <td className="py-1.5 px-1 text-center font-black text-black text-[13px]">1</td>
                        <td className="py-1.5 px-1 text-right font-black text-black whitespace-nowrap text-[13px]">රු. {extra2Val.toLocaleString()}</td>
                        <td className="py-1.5 px-1.5 text-right font-black text-black whitespace-nowrap text-[13.5px]">රු. {extra2Val.toLocaleString()}</td>
                      </tr>
                    )}
                    {discountTotal > 0 && (
                      <tr className="bg-[#fff1f2] text-[#be123c]">
                        <td className="py-1.5 px-1.5 font-black text-[13.5px]">Special Discount</td>
                        <td className="py-1.5 px-1 text-center font-black text-[13px]">-</td>
                        <td className="py-1.5 px-1 text-right font-black text-[13px]">-</td>
                        <td className="py-1.5 px-1.5 text-right font-black whitespace-nowrap text-[13.5px]">- රු. {discountTotal.toLocaleString()}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Optional Custom Notes Box (Displayed above TOTAL only when typed) */}
              {billCustomNote.trim() && (
                <div 
                  className="rounded-xl px-2.5 py-1.5 border-2 bg-[#f8fafc]"
                  style={{ borderColor: '#1e3a8a' }}
                >
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#1e3a8a] block leading-tight">
                    NOTES
                  </span>
                  <p className="text-[12.5px] font-bold text-black leading-snug mt-0.5 whitespace-pre-wrap">
                    {billCustomNote}
                  </p>
                </div>
              )}

              {/* 6. Navy Blue & White Total Highlight Bar */}
              <div 
                className="rounded-xl px-3 py-2 flex justify-between items-center border-2"
                style={{ background: 'linear-gradient(90deg, #0f172a 0%, #1e3a8a 100%)', borderColor: '#0f172a' }}
              >
                <span className="font-black text-[20px] text-white uppercase tracking-wider">TOTAL</span>
                <span className="text-[24px] font-black text-white Outfit">
                  රු. {billGrandTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              {/* 7. Clean White & Navy Footer */}
              <div className="rounded-lg py-1.5 px-2 text-center border-t-2 border-[#1e3a8a] bg-white">
                <p className="not-italic font-extrabold text-[#0f172a] text-[12px] leading-tight">"{billNotes}"</p>
                <p className="text-[9.5px] text-[#1e3a8a] font-bold tracking-wide mt-0.5">Created by Kasunj IT Team</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3.5: AI Passport Scanner, Guest Register & Day Summary */}
        {activeTab === 'guests' && (
          <div className="space-y-5 fade-in">
            {/* Hidden Camera & Gallery File Inputs */}
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePassportFileChange}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handlePassportFileChange}
              className="hidden"
            />

            {/* Passport AI Scanner & Check-In Form Card */}
            <form onSubmit={handleSaveGuest} className="bg-slate-800/80 rounded-3xl p-5 shadow-sm border border-slate-700/60 space-y-4 no-print">
              <div className="flex justify-between items-center border-b border-slate-700/60 pb-3">
                <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                  <Globe size={18} className="text-sky-400" />
                  Passport AI Scanner &amp; Check-In
                </h3>
                <span className={`text-3xs font-bold px-2 py-0.5 rounded-md border ${passportApiReady ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'}`}>
                  {passportApiReady ? 'Vision AI + MRZ' : 'API Key Needed'}
                </span>
              </div>

              {!passportApiReady && (
                <div className="bg-amber-950/50 border border-amber-500/40 text-amber-200 text-2xs p-3 rounded-2xl space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-amber-300">
                    <AlertTriangle size={15} /> GEMINI_API_KEY Setup Needed on Render
                  </div>
                  <p className="leading-relaxed text-amber-100/90">
                    AI Passport Scan වැඩ කරන්න Render Dashboard → Environment Variables වලට Free <strong>GEMINI_API_KEY</strong> එක add කරන්න. (එතකන් manual enter කරන්නත් පුළුවන්.)
                  </p>
                </div>
              )}

              {/* Camera & Gallery Upload Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={scanningPassport}
                  className="py-3 px-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-extrabold rounded-2xl text-xs shadow-lg active:scale-98 transition flex items-center justify-center gap-2"
                >
                  {scanningPassport ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Camera size={16} />
                  )}
                  <span>{scanningPassport ? 'Scanning...' : 'Take Photo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={scanningPassport}
                  className="py-3 px-3 bg-slate-700/80 hover:bg-slate-700 text-white font-bold rounded-2xl text-xs shadow-md active:scale-98 transition flex items-center justify-center gap-2 border border-slate-600"
                >
                  <Upload size={16} className="text-amber-400" />
                  <span>Upload Image</span>
                </button>
              </div>

              {/* Thumbnail + Scan Status */}
              {scanPreviewUrl && (
                <div className="flex items-center gap-3 bg-slate-900/70 p-2.5 rounded-2xl border border-slate-700/60">
                  <img src={scanPreviewUrl} alt="Passport preview" className="w-16 h-11 object-cover rounded-lg border border-slate-600 shrink-0" />
                  <div className="min-w-0 flex-1 text-2xs">
                    {scanningPassport ? (
                      <p className="text-sky-300 font-semibold flex items-center gap-1.5">
                        <Loader2 size={13} className="animate-spin" /> Reading Passport &amp; Verifying MRZ...
                      </p>
                    ) : (
                      <p className="text-slate-300 font-medium">Passport photo captured &amp; processed.</p>
                    )}
                  </div>
                </div>
              )}

              {scanStatusMsg && (
                <div
                  className={`text-2xs p-3 rounded-2xl border flex items-center gap-2 font-semibold ${
                    scanStatusMsg.type === 'verified'
                      ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                      : scanStatusMsg.type === 'success'
                      ? 'bg-sky-950/60 border-sky-500/50 text-sky-200'
                      : scanStatusMsg.type === 'warning'
                      ? 'bg-amber-950/60 border-amber-500/50 text-amber-200'
                      : 'bg-rose-950/60 border-rose-500/50 text-rose-200'
                  }`}
                >
                  {scanStatusMsg.type === 'verified' || scanStatusMsg.type === 'success' ? (
                    <CheckCircle2 size={16} className="shrink-0" />
                  ) : (
                    <AlertTriangle size={16} className="shrink-0" />
                  )}
                  <p className="flex-1">{scanStatusMsg.text}</p>
                </div>
              )}

              {/* Guest Fields */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Guest Full Name</label>
                  {guestMrzVerified && (
                    <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 size={11} /> MRZ Verified
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="e.g. Hans Mueller"
                  value={guestFullName}
                  onChange={(e) => setGuestFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Country / Nationality</label>
                  <input
                    type="text"
                    placeholder="e.g. Germany"
                    value={guestCountry}
                    onChange={(e) => setGuestCountry(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Passport No</label>
                  <input
                    type="text"
                    placeholder="e.g. C01X00T47"
                    value={guestPassportNo}
                    onChange={(e) => setGuestPassportNo(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white uppercase focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Date of Birth (DOB)</label>
                  <input
                    type="date"
                    value={guestDob}
                    onChange={(e) => setGuestDob(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Room &amp; Guests</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <input
                      type="text"
                      placeholder="Room"
                      value={guestRoomNo}
                      onChange={(e) => setGuestRoomNo(e.target.value)}
                      className="col-span-2 px-2.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                    <input
                      type="number"
                      min="1"
                      value={guestCount}
                      onChange={(e) => setGuestCount(e.target.value)}
                      title="No. of Guests"
                      className="px-2 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white text-center focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Check-in Date</label>
                  <input
                    type="date"
                    value={guestCheckIn}
                    onChange={(e) => setGuestCheckIn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Check-out Date</label>
                  <input
                    type="date"
                    value={guestCheckOut}
                    onChange={(e) => setGuestCheckOut(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={savingGuest}
                  className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-extrabold rounded-2xl text-xs shadow-lg active:scale-98 transition flex items-center justify-center gap-1.5"
                >
                  {savingGuest ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                  <span>{editingGuestId ? 'Update Guest Record' : 'Save Guest Check-In'}</span>
                </button>
                {(editingGuestId || guestFullName || guestPassportNo) && (
                  <button
                    type="button"
                    onClick={resetGuestForm}
                    className="px-3.5 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold rounded-2xl text-xs transition"
                  >
                    Clear
                  </button>
                )}
              </div>
            </form>

            {/* Day Summary Filter & Controls Card */}
            <div className="bg-slate-800/80 rounded-3xl p-4 shadow-sm border border-slate-700/60 space-y-3 no-print">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-100 text-xs flex items-center gap-1.5">
                  <Users size={16} className="text-amber-400" /> Day Summary Register
                </h3>
                <span className="text-3xs bg-indigo-500/20 text-indigo-300 font-bold px-2.5 py-1 rounded-full border border-indigo-500/30">
                  {daySummaryGuests.length} Entries • {daySummaryTotalPax} Pax
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftSummaryDate(-1)}
                  className="px-2.5 py-2 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs text-indigo-300 font-bold"
                >
                  ◀
                </button>
                <input
                  type="date"
                  value={summaryDate}
                  onChange={(e) => setSummaryDate(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white font-semibold focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => shiftSummaryDate(1)}
                  className="px-2.5 py-2 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs text-indigo-300 font-bold"
                >
                  ▶
                </button>
                <button
                  type="button"
                  onClick={() => setSummaryDate(getTodayString())}
                  className="px-2.5 py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 rounded-xl text-3xs text-amber-300 font-bold"
                >
                  Today
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setSummaryFilterMode('staying')}
                  className={`py-2 px-1 text-[10px] font-bold rounded-xl transition ${summaryFilterMode === 'staying' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900/70 text-slate-400'}`}
                >
                  All Staying
                </button>
                <button
                  type="button"
                  onClick={() => setSummaryFilterMode('arrivals')}
                  className={`py-2 px-1 text-[10px] font-bold rounded-xl transition ${summaryFilterMode === 'arrivals' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900/70 text-slate-400'}`}
                >
                  Check-ins
                </button>
                <button
                  type="button"
                  onClick={() => setSummaryFilterMode('all')}
                  className={`py-2 px-1 text-[10px] font-bold rounded-xl transition ${summaryFilterMode === 'all' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900/70 text-slate-400'}`}
                >
                  All Saved ({guests.length})
                </button>
              </div>

              {/* Saved Guests Interactive Cards for Quick Edit / Send to Bill / Delete */}
              <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                {daySummaryGuests.length === 0 ? (
                  <div className="bg-slate-900/50 rounded-2xl p-4 text-center text-slate-400 text-2xs border border-dashed border-slate-700">
                    No guest records for {summaryDate}. Scan a passport above to add one!
                  </div>
                ) : (
                  daySummaryGuests.map((g, idx) => (
                    <div key={g.id} className="bg-slate-900/80 rounded-2xl p-3 border border-slate-700/70 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold text-slate-400">#{idx + 1}</span>
                          <h4 className="font-bold text-xs text-white truncate">{g.fullName || 'Unnamed Guest'}</h4>
                          {g.mrzVerified && (
                            <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-bold">
                              MRZ ✓
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-300 mt-0.5">
                          <span className="text-sky-300 font-semibold">{g.country || 'N/A'}</span> • PP: <strong className="text-white">{g.passportNo || '-'}</strong> • DOB: {g.dob || '-'}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {g.roomNo} ({g.guestCount || 1} Pax) • {g.checkIn} → {g.checkOut}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSendGuestToBill(g)}
                          title="Create Bill for this Guest"
                          className="px-2 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-lg text-[10px] font-bold"
                        >
                          Bill
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditGuest(g)}
                          className="p-1.5 text-slate-400 hover:text-indigo-400 rounded-lg hover:bg-slate-800"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGuest(g.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Download / Print Day Summary Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadSummaryPdf}
                  disabled={downloadingSummaryPdf}
                  className="py-3 bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 font-black rounded-2xl text-xs shadow-lg active:scale-98 transition flex items-center justify-center gap-1.5"
                >
                  {downloadingSummaryPdf ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
                  <span>{downloadingSummaryPdf ? 'Generating...' : 'Download Day Summary'}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="py-3 bg-slate-700 hover:bg-slate-600 text-white font-bold rounded-2xl text-xs shadow-md active:scale-98 transition flex items-center justify-center gap-1.5 border border-slate-600"
                >
                  <Printer size={15} className="text-sky-400" />
                  <span>Print Summary</span>
                </button>
              </div>
            </div>

            {/* Printable A4 Day Summary Preview Card */}
            <div
              ref={summaryRef}
              id="printable-day-summary"
              className="bg-white text-black rounded-2xl p-3.5 shadow-2xl border-2 border-[#1e3a8a] printable-summary-container space-y-3"
            >
              {/* Navy Blue & White Report Header */}
              <div
                className="rounded-xl p-2.5 flex items-center justify-between gap-2.5"
                style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)', borderBottom: '4px solid #93c5fd' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="bg-white rounded-lg px-2 py-1 shrink-0 border-2 border-white flex items-center justify-center">
                    <img src={SENASUMA_LOGO_B64} alt="Senasuma Inn" className="h-10 w-auto max-w-[95px] object-contain block" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-black text-white uppercase tracking-tight leading-none">SENASUMA INN</h2>
                    <p className="text-[11px] font-bold text-[#dbeafe] mt-0.5">Waterfall Road, Ella • Tel: +9471 411 0 211</p>
                    <p className="text-[10px] font-bold text-[#e2e8f0]">DAILY GUEST REGISTER &amp; SUMMARY</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] font-bold text-[#dbeafe] uppercase">DATE</div>
                  <div className="text-xs font-black text-white">{summaryDate}</div>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-3 gap-2 text-center bg-[#f8fafc] p-2 rounded-xl border border-[#1e3a8a]">
                <div>
                  <span className="text-[9px] font-black uppercase text-[#1e3a8a] block">FILTER MODE</span>
                  <span className="text-[11px] font-black text-black">
                    {summaryFilterMode === 'arrivals' ? 'Check-ins' : summaryFilterMode === 'all' ? 'All Saved' : 'All Staying'}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase text-[#1e3a8a] block">RECORDS</span>
                  <span className="text-[11px] font-black text-black">{daySummaryGuests.length} Entries</span>
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase text-[#1e3a8a] block">TOTAL GUESTS</span>
                  <span className="text-[11px] font-black text-black">{daySummaryTotalPax} Pax</span>
                </div>
              </div>

              {/* Guest Table */}
              <table className="w-full text-[10px] text-left border-collapse text-black">
                <thead>
                  <tr className="text-white font-black uppercase" style={{ backgroundColor: '#1e3a8a' }}>
                    <th className="py-1.5 px-1.5">#</th>
                    <th className="py-1.5 px-1.5">GUEST NAME</th>
                    <th className="py-1.5 px-1.5">COUNTRY</th>
                    <th className="py-1.5 px-1.5">PASSPORT NO</th>
                    <th className="py-1.5 px-1.5">DOB</th>
                    <th className="py-1.5 px-1.5">ROOM / STAY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#cbd5e1] font-bold text-black">
                  {daySummaryGuests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-slate-600 font-bold">
                        No guest check-ins recorded for {summaryDate}.
                      </td>
                    </tr>
                  ) : (
                    daySummaryGuests.map((g, idx) => (
                      <tr key={g.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#f8fafc]'}>
                        <td className="py-1.5 px-1.5 font-black">{idx + 1}</td>
                        <td className="py-1.5 px-1.5 font-black">
                          {g.fullName || '-'}
                          {g.guestCount > 1 ? ` (${g.guestCount}p)` : ''}
                        </td>
                        <td className="py-1.5 px-1.5 font-bold">{g.country || '-'}</td>
                        <td className="py-1.5 px-1.5 font-black">{g.passportNo || '-'}</td>
                        <td className="py-1.5 px-1.5 whitespace-nowrap">{g.dob || '-'}</td>
                        <td className="py-1.5 px-1.5">
                          <div>{g.roomNo || '-'}</div>
                          <div className="text-[9px] text-[#1e3a8a]">{g.checkIn}→{g.checkOut}</div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              <div className="border-t border-[#1e3a8a] pt-1.5 flex justify-between items-center text-[9px] font-bold text-[#1e3a8a]">
                <span>Senasuma Inn • Waterfall Road, Ella</span>
                <span>Created by Kasunj IT Team</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Analytics */}
        {activeTab === 'analytics' && (
          <div className="space-y-5 fade-in">
            <div className="bg-slate-800/80 rounded-3xl p-5 shadow-sm border border-slate-700/60 flex flex-col items-center">
              <h3 className="font-bold text-slate-200 text-xs mb-4 self-start flex items-center gap-1.5">
                <PieChart size={16} className="text-indigo-400" /> Expense Distribution
              </h3>
              
              {sortedCategories.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs w-full">
                  Add expenses to see category breakdown.
                </div>
              ) : (
                <div className="w-full flex flex-col items-center">
                  <div className="relative w-44 h-44 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="40" fill="transparent" stroke="#1e293b" strokeWidth="12" />
                      {(() => {
                        let accumulatedPercent = 0;
                        return sortedCategories.map((cat) => {
                          const strokeDash = `${cat.percentage} ${100 - cat.percentage}`;
                          const strokeOffset = 100 - accumulatedPercent;
                          accumulatedPercent += cat.percentage;
                          
                          const colorMap = {
                            'bg-amber-500': '#f59e0b',
                            'bg-red-500': '#ef4444',
                            'bg-indigo-500': '#6366f1',
                            'bg-cyan-500': '#06b6d4',
                            'bg-pink-500': '#ec4899',
                            'bg-purple-500': '#a855f7',
                            'bg-rose-500': '#f43f5e',
                            'bg-slate-500': '#64748b'
                          };
                          const strokeColor = colorMap[cat.color] || '#64748b';

                          return (
                            <circle
                              key={cat.name}
                              cx="50"
                              cy="50"
                              r="40"
                              fill="transparent"
                              stroke={strokeColor}
                              strokeWidth="12"
                              strokeDasharray={strokeDash}
                              strokeDashoffset={strokeOffset}
                              pathLength="100"
                            />
                          );
                        });
                      })()}
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase">Total Outflow</span>
                      <span className="text-sm font-extrabold Outfit text-slate-100">
                        රු. {monthlyExpense.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 w-full mt-6 border-t border-slate-700/50 pt-4">
                    {sortedCategories.map(cat => (
                      <div key={cat.name} className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full ${cat.color}`}></div>
                        <div className="min-w-0 flex-1">
                          <span className="text-3xs font-semibold text-slate-200 block truncate">{cat.name}</span>
                          <span className="text-[10px] text-slate-400 font-bold Outfit">
                            රු. {cat.amount.toLocaleString()} ({cat.percentage}%)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-800/80 rounded-3xl p-5 shadow-sm border border-slate-700/60 space-y-4">
              <h3 className="font-bold text-slate-200 text-xs">Spend by Person</h3>
              <div className="space-y-4">
                {PROFILES.map(user => {
                  const totalSpent = monthlyTransactions
                    .filter(t => t.addedBy === user && t.type === 'expense')
                    .reduce((sum, t) => sum + t.amount, 0);

                  const percentage = monthlyExpense > 0 ? Math.round((totalSpent / monthlyExpense) * 100) : 0;
                  const color = user === 'Husband' ? 'bg-indigo-500' : 'bg-pink-500';

                  return (
                    <div key={user} className="space-y-1.5">
                      <div className="flex justify-between text-2xs">
                        <div className="flex items-center space-x-2">
                          <div className={`w-2.5 h-2.5 rounded-full ${color}`}></div>
                          <span className="font-bold text-slate-200">{user}</span>
                        </div>
                        <span className="text-slate-400 font-semibold text-3xs">
                          Expenses: <strong className="text-slate-100 Outfit">රු. {totalSpent.toLocaleString()}</strong> ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-700/50">
                        <div className={`h-full ${color}`} style={{ width: `${percentage}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Sync & Settings */}
        {activeTab === 'settings' && (
          <div className="space-y-5 fade-in">
            <div className="bg-slate-800/80 rounded-3xl p-5 shadow-sm border border-slate-700/60 space-y-4 text-center">
              <h3 className="font-bold text-slate-200 text-xs text-left">Connect Wife's iPhone</h3>
              <p className="text-slate-400 text-2xs text-left leading-relaxed">
                Scan this QR code using Safari Camera on your wife's iPhone to open and share this budget tracker.
              </p>
              
              {hostUrl && (
                <div className="flex flex-col items-center justify-center p-3 bg-slate-900/80 rounded-2xl border border-slate-700">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(hostUrl)}&color=6366f1&bgcolor=0f172a`}
                    alt="QR Code to connect phone"
                    className="w-40 h-40 bg-slate-900 p-2 rounded-xl border border-slate-700"
                  />
                  <span className="text-3xs text-indigo-400 font-mono select-all font-semibold break-all max-w-[280px] mt-3">
                    {hostUrl}
                  </span>
                </div>
              )}
            </div>

            <div className="bg-slate-800/80 rounded-3xl p-5 shadow-sm border border-slate-700/60 space-y-3">
              <h3 className="font-bold text-slate-200 text-xs">iPhone Install Guide (iOS PWA)</h3>
              <ol className="text-2xs text-slate-300 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>Open the link in <strong className="text-white">Safari Browser</strong>.</li>
                <li>Tap the <strong className="text-white">Share button</strong> (square icon with arrow pointing up).</li>
                <li>Scroll down and tap <strong className="text-indigo-400 font-bold">"Add to Home Screen"</strong>.</li>
                <li>Tap <strong className="text-white">"Add"</strong> at the top right.</li>
              </ol>
            </div>
          </div>
        )}
      </main>

      {/* Floating Add Action Button */}
      <button 
        onClick={() => { setEditingId(null); setIsModalOpen(true); }}
        style={{ bottom: '1.25rem', left: '50%', transform: 'translateX(-50%)' }}
        className="fixed w-14 h-14 bg-gradient-to-tr from-indigo-600 to-amber-500 hover:from-indigo-500 hover:to-amber-400 text-white rounded-full flex items-center justify-center shadow-2xl active:scale-95 transition z-30 border border-white/20 no-print"
      >
        <Plus size={28} />
      </button>

      {/* iOS-Style Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 px-4 py-3 flex justify-between items-center safe-pb shadow-2xl z-20 no-print">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center space-y-1 transition ${activeTab === 'dashboard' ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <List size={18} />
          <span className="text-[9px]">Overview</span>
        </button>

        <button 
          onClick={() => setActiveTab('transactions')}
          className={`flex flex-col items-center space-y-1 transition ${activeTab === 'transactions' ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <List size={18} />
          <span className="text-[9px]">History</span>
        </button>

        <div className="w-8"></div>

        <button 
          onClick={() => setActiveTab('bills')}
          className={`flex flex-col items-center space-y-1 transition ${activeTab === 'bills' ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Printer size={18} />
          <span className="text-[9px]">Bills</span>
        </button>

        <button 
          onClick={() => { setActiveTab('guests'); checkPassportStatus(); fetchGuests(); }}
          className={`flex flex-col items-center space-y-1 transition ${activeTab === 'guests' ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Users size={18} />
          <span className="text-[9px]">Guests</span>
        </button>
      </nav>

      {/* Slide-up Transaction Form Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-end justify-center no-print">
          <div className="absolute inset-0" onClick={closeFormModal}></div>
          
          <div className="bg-slate-900 border-t border-slate-700/80 rounded-t-[2.5rem] w-full max-w-md p-6 relative z-10 animate-slide-up pb-8 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="w-12 h-1 bg-slate-700 rounded-full mx-auto mb-4"></div>
            
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Sparkles size={18} className="text-amber-400" />
                {editingId ? 'Edit Entry' : 'New Transaction'}
              </h3>
              <button 
                onClick={closeFormModal}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-full text-slate-400"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Type Switcher */}
              <div className="flex space-x-2 bg-slate-950 p-1 rounded-2xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setFormType('income')}
                  className={`flex-1 text-center py-2 text-xs font-bold rounded-xl transition ${
                    formType === 'income' 
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Income
                </button>
                <button
                  type="button"
                  onClick={() => setFormType('expense')}
                  className={`flex-1 text-center py-2 text-xs font-bold rounded-xl transition ${
                    formType === 'expense' 
                      ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md' 
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Expense
                </button>
              </div>

              {/* Amount Input */}
              <div className="space-y-1">
                <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Amount (රු.)</label>
                <div className="relative">
                  <span className="absolute left-3.5 top-3 text-slate-400 font-semibold Outfit text-xs">LKR</span>
                  <input 
                    type="number" 
                    step="0.01"
                    placeholder="0.00"
                    value={formAmount}
                    onChange={(e) => setFormAmount(e.target.value)}
                    required
                    className="w-full pl-12 pr-4 py-3 bg-slate-950 border border-slate-700 rounded-2xl font-bold text-white text-base focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Profile Switcher or Common Hotel Indicator */}
              <div className="space-y-1">
                <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">
                  {isFormHotel ? 'Income Type' : 'Added By'}
                </label>
                {isFormHotel ? (
                  <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-between text-2xs text-amber-300 backdrop-blur-md">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Building2 size={14} className="text-amber-400" /> Common Hotel Business Revenue
                    </span>
                    <span className="text-[9px] font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-md border border-amber-500/30">
                      Family Shared
                    </span>
                  </div>
                ) : (
                  <div className="flex space-x-3">
                    {PROFILES.map(user => (
                      <button
                        key={user}
                        type="button"
                        onClick={() => setFormUser(user)}
                        className={`flex-1 py-2 text-xs font-semibold rounded-xl border transition ${
                          formUser === user
                            ? 'border-indigo-500 bg-indigo-500/20 text-indigo-300 font-bold'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        {user}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Category Grid */}
              <div className="space-y-1.5">
                <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Category</label>
                <div className="grid grid-cols-4 gap-2">
                  {CATEGORIES[formType].map(cat => {
                    const CatIcon = cat.icon;
                    const isSelected = formCategory === cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => setFormCategory(cat.name)}
                        className={`p-2 flex flex-col items-center justify-center rounded-xl border transition active:scale-95 ${
                          isSelected 
                            ? `${cat.color} text-white border-transparent shadow-md font-semibold` 
                            : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-850'
                        }`}
                      >
                        <CatIcon size={18} />
                        <span className="text-[10px] mt-1 text-center truncate w-full">{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SPECIAL: Live 23% Hotel Commission Calculator Preview Box */}
              {isFormHotel && (
                <div className="bg-amber-950/40 border border-amber-500/40 p-3.5 rounded-2xl space-y-2 backdrop-blur-md">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <Building2 size={15} /> Hotel 23% Commission Preview
                    </span>
                    <div className="flex items-center space-x-1">
                      <input 
                        type="number"
                        value={formCommissionRate}
                        onChange={(e) => setFormCommissionRate(e.target.value)}
                        className="w-10 px-1 py-0.5 text-3xs bg-slate-900 border border-amber-500/50 rounded text-center text-amber-300 font-bold focus:outline-none"
                      />
                      <span className="text-3xs text-amber-300 font-bold">%</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                      <span className="text-[9px] text-slate-400 block">Gross Total</span>
                      <span className="text-xs font-bold text-slate-200 Outfit">
                        රු. {parsedFormAmount.toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-rose-950/40 p-2 rounded-xl border border-rose-500/30">
                      <span className="text-[9px] text-rose-300 block">-{parsedCommissionRate}% Comm.</span>
                      <span className="text-xs font-bold text-rose-400 Outfit">
                        - රු. {liveCommissionAmount.toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-emerald-950/40 p-2 rounded-xl border border-emerald-500/30">
                      <span className="text-[9px] text-emerald-300 block">Net Payout</span>
                      <span className="text-xs font-bold text-emerald-400 Outfit">
                        රු. {liveNetAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Date Input */}
              <div className="space-y-1">
                <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Date</label>
                <input 
                  type="date" 
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-2xl text-xs font-semibold text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Notes Input */}
              <div className="space-y-1">
                <label className="text-3xs font-bold text-slate-400 uppercase tracking-wider block">Notes / Guest Details</label>
                <input 
                  type="text" 
                  placeholder="e.g. Booking.com ref, Keells, fuel..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-2xl text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-amber-500 hover:from-indigo-500 hover:to-amber-400 text-white rounded-2xl font-bold text-xs shadow-xl active:scale-98 transition mt-3"
              >
                {editingId ? 'Update Entry' : 'Save Entry'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
