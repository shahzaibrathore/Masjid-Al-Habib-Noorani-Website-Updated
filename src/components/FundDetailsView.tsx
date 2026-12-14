/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  FundModule, FundMember, FundMemberTransaction, OtherFundEntry, Expense,
  ProtectedPagePassword, Project, Administrator, AuditLog, resolveImageUrl, formatDateStr, formatDateTimeStr, toHtmlDateValue, parseDateToTimestamp, Commitment
} from '../types';
import { GREGORIAN_MONTHS, ISLAMIC_MONTHS, PortalDatabase } from '../data';
import TiltCard from './TiltCard';
import Counter from './Counter';
import MagneticButton from './MagneticButton';
import DateInput from './DateInput';
import { useToast } from './Toast';
// Removed ShopRentsLedger, ZakatLedger, and BazmCustomEventRegistry
import {
  Lock, Calendar, Users, DollarSign, ArrowLeft, Download, Printer, Sliders,
  Search, ShieldAlert, Plus, Edit, Trash, ChevronRight, User, Phone, CheckCircle, Info,
  Check, PlusCircle, Trash2, Edit2, Save, UserPlus, X, Building2, HeartHandshake, Award,
  History, FileText, UserCheck, Layers, Clock, ListFilter, Sparkles, ChevronDown, ChevronUp, ArrowUpDown, Eye
} from 'lucide-react';

interface FundDetailsViewProps {
  fund: FundModule;
  project?: Project;
  onBack: () => void;
  // Shared database states from root parent
  members: FundMember[];
  transactions: FundMemberTransaction[];
  others: OtherFundEntry[];
  expenses: Expense[];
  passwords: ProtectedPagePassword[];
  admins: Administrator[];
  commitments: any[]; // will import Commitment from types
  // Mutators to log back to parent state
  setMembers: React.Dispatch<React.SetStateAction<FundMember[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<FundMemberTransaction[]>>;
  setOthers: React.Dispatch<React.SetStateAction<OtherFundEntry[]>>;
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  setCommitments: React.Dispatch<React.SetStateAction<any[]>>;
  logAudit: (action: AuditLog['action'], module: string, recordId: string, oldValue: any, newValue: any) => void;
  isAdminView?: boolean;
}

type TabType = 'landing' | 'overview' | 'portfolio' | 'fixed' | 'other' | 'expenses' | 'commitments';

interface OtherRegisterProps {
  fund: FundModule;
  others: OtherFundEntry[];
  monthsList: string[];
  setOthers: React.Dispatch<React.SetStateAction<OtherFundEntry[]>>;
  logAudit: (action: AuditLog['action'], module: string, recordId: string, oldValue: any, newValue: any) => void;
  isFundAdminUnlocked?: boolean;
}

// ----------------------------------------------------
// SECTION: OTHER FUND ACHIEVED & DYNAMIC ORG BRANDING HELPERS
// ----------------------------------------------------

export const getFundOrgInfo = (fund?: { type?: string; name?: string } | null) => {
  const isBazm = fund?.type === 'bazm' || (fund?.name && fund.name.toLowerCase().includes('bazm'));
  const isProject = fund?.type === 'project';

  if (isBazm) {
    return {
      isBazm: true,
      isProject: false,
      orgName: 'BAZM-E-RAZA',
      subOrgName: 'Bazm-e-Raza Islamic Welfare Trust',
      tagline: 'Wah Cantt, Punjab, Pakistan â€¢ Markazi Idara',
      expensesReportTitle: 'BAZM-E-RAZA EXPENDITURES REPORT',
      expensesLabel: 'Bazm-e-Raza Expenses',
      expensesTableTitle: 'Bazm-e-Raza Expenses (Rs)',
      commitmentsTitle: 'COMMITMENTS & PENDING DUES REPORT â€” BAZM-E-RAZA',
      generalLedgerTitle: 'GENERAL REGISTRY LEDGER REPORT â€” BAZM-E-RAZA',
      individualStatementTitle: 'INDIVIDUAL CONTRIBUTION STATEMENT â€” BAZM-E-RAZA',
      othersTitle: 'OTHER GENERAL ACHIEVED DONATIONS REPORT â€” BAZM-E-RAZA',
      portfolioTitle: 'FINANCIAL STATEMENT & LEDGER SUMMARY â€” BAZM-E-RAZA',
      receiptHeader: 'Bazm-e-Raza Islamic Welfare Trust',
      badgeLabel: 'Bazm-e-Raza Official',
      noticeEntityName: 'Bazm-e-Raza Islamic Welfare Trust',
      noticePurposeText: "taake bazm o idaray ka kaam bila ta'atul jaari reh sake."
    };
  }

  if (isProject) {
    const projName = fund?.name || 'Special Project';
    return {
      isBazm: false,
      isProject: true,
      orgName: projName.toUpperCase(),
      subOrgName: `${projName} â€¢ Masjid Al-Habib Noorani`,
      tagline: 'Wah Cantt, Punjab, Pakistan â€¢ Development Project',
      expensesReportTitle: `${projName.toUpperCase()} EXPENDITURES REPORT`,
      expensesLabel: 'Project Expenses',
      expensesTableTitle: `${projName} Expenses (Rs)`,
      commitmentsTitle: `COMMITMENTS & PENDING DUES REPORT â€” ${projName.toUpperCase()}`,
      generalLedgerTitle: `GENERAL REGISTRY LEDGER REPORT â€” ${projName.toUpperCase()}`,
      individualStatementTitle: `INDIVIDUAL CONTRIBUTION STATEMENT â€” ${projName.toUpperCase()}`,
      othersTitle: `OTHER GENERAL ACHIEVED DONATIONS REPORT â€” ${projName.toUpperCase()}`,
      portfolioTitle: `FINANCIAL STATEMENT & LEDGER SUMMARY â€” ${projName.toUpperCase()}`,
      receiptHeader: `${projName} Trust`,
      badgeLabel: 'Project Official',
      noticeEntityName: `${projName} Management Committee`,
      noticePurposeText: "taake project ka kaam bila ta'atul jaari reh sake."
    };
  }

  return {
    isBazm: false,
    isProject: false,
    orgName: 'MASJID AL-HABIB NOORANI',
    subOrgName: 'Masjid Al-Habib Noorani Community Trust',
    tagline: 'Wah Cantt, Punjab, Pakistan â€¢ Markazi Masjid',
    expensesReportTitle: 'MOSQUE EXPENDITURES REPORT',
    expensesLabel: 'Mosque Expenses',
    expensesTableTitle: 'Mosque Expenses (Rs)',
    commitmentsTitle: 'COMMITMENTS & PENDING DUES REPORT â€” MASJID NOORANI',
    generalLedgerTitle: 'GENERAL REGISTRY LEDGER REPORT â€” MASJID NOORANI',
    individualStatementTitle: 'INDIVIDUAL CONTRIBUTION STATEMENT â€” MASJID NOORANI',
    othersTitle: 'OTHER GENERAL ACHIEVED DONATIONS REPORT â€” MASJID NOORANI',
    portfolioTitle: 'FINANCIAL STATEMENT & LEDGER SUMMARY â€” MASJID NOORANI',
    receiptHeader: 'Masjid Al-Habib Noorani Community Trust',
    badgeLabel: 'Masjid Official',
    noticeEntityName: 'Masjid Al-Habib Noorani Community Trust',
    noticePurposeText: "taake masjid o idaray ka kaam bila ta'atul jaari reh sake."
  };
};

export const getShortMonthName = (m: string) => {
  const map: Record<string, string> = {
    'After 12 Rabi-ul-Awwal': '12-Aft',
    'Before 12 Rabi-ul-Awwal': '12-Bef',
    'Muharram': 'Muh',
    'Safar': 'Saf',
    'Rabi-ul-Awwal': 'R-1',
    'Rabi-us-Sani': 'R-2',
    'Jamadi-ul-Awwal': 'J-1',
    'Jamadi-us-Sani': 'J-2',
    'Jumada-al-Awwal': 'J-1',
    'Jumada-as-Sani': 'J-2',
    'Rajab': 'Raj',
    'Shaban': 'Shb',
    'Ramadan': 'Ram',
    'Shawwal': 'Shw',
    'Dhul-Qadah': 'D-Q',
    'Dhul-Hijjah': 'D-H',
    'Zul-Qadah': 'Z-Q',
    'Zul-Hijjah': 'Z-H',
    'January': 'Jan',
    'February': 'Feb',
    'March': 'Mar',
    'April': 'Apr',
    'May': 'May',
    'June': 'Jun',
    'July': 'Jul',
    'August': 'Aug',
    'September': 'Sep',
    'October': 'Oct',
    'November': 'Nov',
    'December': 'Dec',
  };
  return map[m] || (m.length > 6 ? m.substring(0, 6) : m);
};

// Helper function to build standardized A4 report pages with mobile/desktop download & print controls
const createPrintReportHtml = ({
  title,
  orientation = 'portrait',
  contentHtml,
}: {
  title: string;
  orientation?: 'portrait' | 'landscape';
  contentHtml: string;
}) => {
  const isLandscape = orientation === 'landscape';
  const a4Width = isLandscape ? '297mm' : '210mm';
  const a4Height = isLandscape ? '210mm' : '297mm';
  const printMargin = isLandscape ? '4mm 4mm 5mm 4mm' : '6mm 6mm 8mm 6mm';

  return `<!DOCTYPE html>
<html lang="ur" dir="ltr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;700;800&family=Noto+Nastaliq+Urdu:wght@400;700&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
  <style>
    @page {
      size: A4 ${orientation};
      margin: ${printMargin};
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background-color: #cbd5e1;
      color: #000000;
      font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      font-size: ${isLandscape ? '7.5pt' : '9pt'};
      line-height: 1.3;
    }

    /* Top Sticky Action & Scale Bar for Mobile & Desktop */
    #report-toolbar {
      position: sticky;
      top: 0;
      left: 0;
      right: 0;
      background: #0f172a;
      color: #ffffff;
      padding: 8px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2px solid #2563eb;
      box-shadow: 0 4px 18px rgba(0,0,0,0.35);
      z-index: 999999;
      font-family: system-ui, -apple-system, sans-serif;
      gap: 10px;
      flex-wrap: wrap;
    }
    #report-toolbar .title-badge {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    #report-toolbar .badge {
      background: #1e293b;
      color: #38bdf8;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      border: 1px solid #334155;
    }
    #report-toolbar .zoom-controls {
      display: inline-flex;
      align-items: center;
      background: #1e293b;
      padding: 2px 5px;
      border-radius: 6px;
      border: 1px solid #334155;
      gap: 3px;
      font-size: 11px;
      color: #94a3b8;
    }
    #report-toolbar .zoom-btn {
      background: transparent;
      border: none;
      color: #f8fafc;
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 11px;
      cursor: pointer;
      font-weight: 600;
    }
    #report-toolbar .zoom-btn:hover, #report-toolbar .zoom-btn.active {
      background: #3b82f6;
      color: #ffffff;
    }
    #report-toolbar .btn-group {
      display: flex;
      gap: 6px;
      align-items: center;
      flex-wrap: wrap;
    }
    #report-toolbar button.action-btn {
      border: none;
      padding: 7px 14px;
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 800;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: all 0.15s ease-in-out;
      font-family: inherit;
    }
    #report-toolbar .btn-download {
      background: #059669;
      color: #ffffff;
    }
    #report-toolbar .btn-download:hover {
      background: #047857;
      transform: translateY(-1px);
    }
    #report-toolbar .btn-print {
      background: #2563eb;
      color: #ffffff;
    }
    #report-toolbar .btn-print:hover {
      background: #1d4ed8;
      transform: translateY(-1px);
    }
    #report-toolbar .btn-close {
      background: #475569;
      color: #ffffff;
    }
    #report-toolbar .btn-close:hover {
      background: #334155;
    }

    /* Screen Stage Wrapper to center real A4 Paper View */
    #stage-wrapper {
      padding: 20px 10px 50px 10px;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      overflow-x: auto;
    }

    /* True Physical A4 Sheet Container */
    #report-container {
      width: ${a4Width};
      min-height: ${a4Height};
      background: #ffffff;
      padding: ${isLandscape ? '5mm 6mm' : '8mm 10mm'};
      box-shadow: 0 10px 30px rgba(0,0,0,0.18), 0 0 1px rgba(0,0,0,0.25);
      border-radius: 2px;
      box-sizing: border-box;
      transform-origin: top center;
      transition: transform 0.2s ease;
      color: #000000;
    }

    /* Universal Clean Tables for A4 Fit */
    table {
      width: 100% !important;
      max-width: 100% !important;
      table-layout: fixed !important;
      border-collapse: collapse !important;
      word-wrap: break-word !important;
      box-sizing: border-box !important;
      page-break-inside: auto;
      margin-top: 3px;
      margin-bottom: 6px;
    }
    tr {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      page-break-after: auto;
    }
    thead {
      display: table-header-group !important; /* Repeats table header at top of 2nd/3rd A4 pages */
    }
    tfoot {
      display: table-footer-group !important;
    }
    th, td {
      border: 1px solid #000000 !important;
      color: #000000 !important;
      padding: ${isLandscape ? '2.5px 2px' : '4px 5px'} !important;
      word-break: break-word !important;
      overflow-wrap: break-word !important;
      box-sizing: border-box !important;
    }
    th {
      background-color: #e2e8f0 !important;
      font-weight: 800 !important;
    }
    .urdu-text {
      font-family: 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Segoe UI', Tahoma, sans-serif;
      line-height: 1.6;
    }
    .mono-num {
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700;
    }
    .no-break, .info-card, .summary-card, .summary-grid, .summary-stats, .chart-box, .amount-box, .receipt-box {
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      box-sizing: border-box !important;
    }

    /* Native Print Rules: Strips screen wrappers and applies exact A4 zero offsets */
    @media print {
      #report-toolbar, .no-print {
        display: none !important;
        visibility: hidden !important;
      }
      html, body {
        background: #ffffff !important;
        padding: 0 !important;
        margin: 0 !important;
        width: 100% !important;
      }
      #stage-wrapper {
        padding: 0 !important;
        margin: 0 !important;
        display: block !important;
        overflow: visible !important;
      }
      #report-container {
        width: 100% !important;
        max-width: 100% !important;
        min-height: auto !important;
        padding: 0 !important;
        margin: 0 !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        border: none !important;
        transform: none !important;
      }
    }
  </style>
</head>
<body>
  <div id="report-toolbar" class="no-print">
    <div class="title-badge">
      <span class="badge">ðŸ“„ A4 Paper Layout (${isLandscape ? 'Landscape' : 'Portrait'})</span>
      <div class="zoom-controls">
        <span>View:</span>
        <button type="button" class="zoom-btn" onclick="setZoom(1.0, this)">100%</button>
        <button type="button" class="zoom-btn" onclick="setZoom(0.85, this)">85%</button>
        <button type="button" class="zoom-btn" onclick="setZoom(0.70, this)">70%</button>
        <button type="button" class="zoom-btn active" onclick="fitToScreen(this)">Auto Fit</button>
      </div>
    </div>
    <div class="btn-group">
      <button type="button" class="action-btn btn-download" onclick="downloadReportPDF()">
        ðŸ“¥ Download PDF (Ù¾ÛŒ ÚˆÛŒ Ø§ÛŒÙ ÚˆØ§Ø¤Ù† Ù„ÙˆÚˆ)
      </button>
      <button type="button" class="action-btn btn-print" onclick="window.print()">
        ðŸ–¨ï¸ Print A4 Paper (Ù¾Ø±Ù†Ù¹ Ú©Ø±ÛŒÚº)
      </button>
      <button type="button" class="action-btn btn-close" onclick="window.close()">
        âœ• Close
      </button>
    </div>
  </div>

  <div id="stage-wrapper">
    <div id="report-container">
      ${contentHtml}
    </div>
  </div>

  <script>
    function setZoom(scale, btn) {
      var container = document.getElementById('report-container');
      if (container) {
        container.style.transform = 'scale(' + scale + ')';
        if (scale < 1) {
          container.style.marginBottom = '-' + Math.round((1 - scale) * container.offsetHeight) + 'px';
        } else {
          container.style.marginBottom = '0px';
        }
      }
      var buttons = document.querySelectorAll('.zoom-btn');
      buttons.forEach(function(b) { b.classList.remove('active'); });
      if (btn) btn.classList.add('active');
    }

    function fitToScreen(btn) {
      var container = document.getElementById('report-container');
      if (!container) return;
      var availWidth = window.innerWidth - 24;
      var targetWidth = ${isLandscape ? 1122 : 794}; // Approx px width of A4
      var scale = 1;
      if (availWidth < targetWidth) {
        scale = Math.max(0.35, availWidth / targetWidth);
      }
      setZoom(scale, btn);
    }

    // Auto-fit on small screen initial load
    window.addEventListener('load', function() {
      if (window.innerWidth < ${isLandscape ? 1200 : 860}) {
        fitToScreen(document.querySelector('.zoom-btn.active'));
      }
    });

    function downloadReportPDF() {
      var element = document.getElementById('report-container') || document.body;
      var toolbar = document.getElementById('report-toolbar');
      var oldTransform = element.style.transform;
      var oldMargin = element.style.marginBottom;
      var oldBoxShadow = element.style.boxShadow;

      // Reset zoom transform for pristine unscaled PDF rendering
      element.style.transform = 'none';
      element.style.marginBottom = '0px';
      element.style.boxShadow = 'none';

      if (toolbar) toolbar.style.display = 'none';

      var filename = '${title.replace(/[^a-zA-Z0-9_\-]/g, '_')}_A4.pdf';

      var opt = {
        margin:       ${isLandscape ? '[4, 4, 5, 4]' : '[6, 6, 8, 6]'},
        filename:     filename,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true, letterRendering: true, scrollX: 0, scrollY: 0 },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: '${orientation}' },
        pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
      };

      if (typeof html2pdf !== 'undefined') {
        html2pdf().set(opt).from(element).save().then(function() {
          if (toolbar) toolbar.style.display = 'flex';
          element.style.transform = oldTransform;
          element.style.marginBottom = oldMargin;
          element.style.boxShadow = oldBoxShadow;
        }).catch(function(err) {
          if (toolbar) toolbar.style.display = 'flex';
          element.style.transform = oldTransform;
          element.style.marginBottom = oldMargin;
          element.style.boxShadow = oldBoxShadow;
          window.print();
        });
      } else {
        if (toolbar) toolbar.style.display = 'flex';
        element.style.transform = oldTransform;
        element.style.marginBottom = oldMargin;
        element.style.boxShadow = oldBoxShadow;
        window.print();
      }
    }
  </script>
</body>
</html>`;
};

export default function FundDetailsView({
  fund,
  project,
  onBack,
  members,
  transactions,
  others,
  expenses,
  passwords,
  admins,
  commitments,
  setMembers,
  setTransactions,
  setOthers,
  setExpenses,
  setCommitments,
  logAudit,
  isAdminView = false,
}: FundDetailsViewProps) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<TabType>('landing');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [portfolioMonthFilter, setPortfolioMonthFilter] = useState<number | 'additional' | null>(null);
  const [portfolioStatusFilter, setPortfolioStatusFilter] = useState<string | null>(null);
  const [isPrintDropdownOpen, setIsPrintDropdownOpen] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authorizedTabs, setAuthorizedTabs] = useState<Record<string, boolean>>({});
  const [pendingTabChange, setPendingTabChange] = useState<TabType | null>(null);

  // Automatically scroll to top on tab change to start from top
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);

  // Administrative Financial Locking states - strictly true ONLY if explicitly viewing from Admin Room (isAdminView === true).
  // Visitors coming from Public Website can unlock tabs with passwords to SEEN / VIEW records, but CAN NEVER EDIT.
  const [isFundAdminUnlocked, _setIsFundAdminUnlocked] = useState(Boolean(isAdminView));
  const setIsFundAdminUnlocked = (val: boolean | ((prev: boolean) => boolean)) => {
    if (!isAdminView) return; // Strict security: Public visitors can NEVER unlock editing under any circumstances
    _setIsFundAdminUnlocked(val);
  };
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [masterPassInput, setMasterPassInput] = useState('');
  const [masterError, setMasterError] = useState('');

  // Automatically authorize tabs and enable editor modes if starting in admin console view
  useEffect(() => {
    _setIsFundAdminUnlocked(Boolean(isAdminView));
    if (isAdminView) {
      setAuthorizedTabs({
        overview: true,
        portfolio: true,
        fixed: true,
        other: true,
        expenses: true,
        commitments: true
      });
    } else {
      setAuthorizedTabs({});
    }
  }, [isAdminView]);

  const [selectedReceipt, setSelectedReceipt] = useState<{
    id: string;
    memberName: string;
    memberPhone: string;
    monthKey: string;
    amount: number;
    paymentDate: string;
    fundName: string;
  } | null>(null);

  const handlePrintReceiptDirect = (receipt: {
    id: string;
    memberName: string;
    memberPhone: string;
    monthKey: string;
    amount: number;
    paymentDate: string;
    fundName: string;
  } | null) => {
    if (!receipt) return;
    const printWindow = window.open('', '_blank', 'width=800,height=850');
    if (!printWindow) {
      alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
      return;
    }

    const orgInfo = getFundOrgInfo(fund);

    const contentHtml = `
  <div class="receipt-box" style="border: 3px double #000000; padding: 24px; border-radius: 8px; background: #ffffff;">
    <div style="border-bottom: 2px solid #000000; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
      <div>
        <h2 style="margin: 0; font-size: 16px; font-weight: 850; text-transform: uppercase; color: #000000;">${orgInfo.receiptHeader}</h2>
        <p style="margin: 2px 0 0; font-size: 10px; font-weight: bold; color: #000000;">Wah Cantt, Punjab, Pakistan</p>
        <div style="font-size: 9px; color: #374151; margin-top: 1px;">Official Receipt â€¢ Tasdeeq Shuda Raseed</div>
      </div>
      <div style="text-align: right;">
        <span style="font-size: 9px; font-weight: bold; font-family: monospace; color: #000000;">Date: ${formatDateStr(receipt.paymentDate)}</span>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px;">
      <div style="background: #f3f4f6; border: 1px solid #000000; padding: 12px; border-radius: 6px;">
        <div style="font-size: 8px; text-transform: uppercase; font-weight: 800; margin-bottom: 3px; color: #000000;">Received From (Mausool Kuninda)</div>
        <div style="font-size: 12px; font-weight: 700; color: #000000;">${receipt.memberName}</div>
        <div style="font-size: 9px; color: #374151; margin-top: 3px;">Phone: ${receipt.memberPhone || '-'}</div>
      </div>

      <div style="background: #f3f4f6; border: 1px solid #000000; padding: 12px; border-radius: 6px;">
        <div style="font-size: 8px; text-transform: uppercase; font-weight: 800; margin-bottom: 3px; color: #000000;">Fund Allocation (Khata)</div>
        <div style="font-size: 12px; font-weight: 700; color: #000000;">${receipt.fundName}</div>
        <div style="font-size: 9px; color: #374151; margin-top: 3px;">Purpose: <strong style="color: #000000;">${receipt.monthKey}</strong></div>
      </div>
    </div>

    <div style="background: #f3f4f6; border: 2px solid #000000; padding: 16px; border-radius: 6px; text-align: center; margin-bottom: 20px;">
      <div style="font-size: 9px; text-transform: uppercase; font-weight: 800; margin-bottom: 4px; color: #000000;">Total Cash Received (Mausool Shuda Raqam)</div>
      <div style="font-family: monospace; font-size: 26px; font-weight: 900; color: #000000;">${receipt.amount.toLocaleString()} Rs</div>
      <div style="font-size: 9px; font-style: italic; margin-top: 6px; background: #ffffff; padding: 3px 8px; border-radius: 4px; display: inline-block; border: 1px solid #000000; font-weight: bold; color: #000000;">Words: ${NumberToWords(receipt.amount)} Rupees Only</div>
    </div>

    <div style="border-top: 1px dashed #000000; padding-top: 14px; display: flex; justify-content: space-between; align-items: flex-end;">
      <div style="font-size: 8.5px; color: #000000;">
        <div style="font-weight: 800; margin-bottom: 2px;">âœ“ Digitally Authenticated Ledger</div>
        <span style="color: #374151; font-size: 7.5px;">Generated: ${formatDateTimeStr(new Date())}</span>
      </div>
      <div>
        <div style="border: 2px solid #000000; padding: 3px 8px; border-radius: 4px; font-size: 9px; text-transform: uppercase; font-weight: 800; background: #ffffff; color: #000000;">VERIFIED</div>
      </div>
    </div>
  </div>`;

    const receiptHtml = createPrintReportHtml({
      title: `Receipt_Ref_${receipt.id}`,
      orientation: 'portrait',
      contentHtml
    });

    printWindow.document.open();
    printWindow.document.write(receiptHtml);
    printWindow.document.close();
  };

  const handleDownloadReceiptHtml = (receipt: {
    id: string;
    memberName: string;
    memberPhone: string;
    monthKey: string;
    amount: number;
    paymentDate: string;
    fundName: string;
  } | null) => {
    if (!receipt) return;
    const downloadDoc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Receipt_Ref_${receipt.id}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;850&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
  <style>
    body {
      font-family: 'Inter', sans-serif;
      background: #040e0b;
      background: radial-gradient(circle, #081d18 0%, #030807 100%);
      color: #f3f4f6;
      padding: 40px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      box-sizing: border-box;
    }
    .receipt-box {
      background: #091a16;
      border: 2px solid #10b981;
      border-radius: 24px;
      width: 100%;
      max-width: 580px;
      padding: 36px;
      box-shadow: 0 20px 50px rgba(0,0,0,0.5);
      position: relative;
      box-sizing: border-box;
      overflow: hidden;
    }
    .watermark {
      position: absolute;
      inset: 0;
      opacity: 0.03;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      z-index: 0;
    }
    .watermark svg {
      width: 400px;
      height: 400px;
    }
    .header {
      border-bottom: 2px solid rgba(16, 185, 129, 0.3);
      padding-bottom: 20px;
      margin-bottom: 28px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      position: relative;
      z-index: 10;
    }
    .logo {
      font-size: 36px;
      margin-right: 16px;
    }
    .title-area h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 850;
      letter-spacing: -0.02em;
      text-transform: uppercase;
      color: #059669;
    }
    .title-area p {
      margin: 4px 0 0 0;
      font-size: 10.5px;
      color: #34d399;
      font-family: 'JetBrains Mono', monospace;
    }
    .title-area .sub {
      font-size: 10px;
      color: #9ca3af;
      margin-top: 2px;
    }
    .ref-box {
      text-align: right;
    }
    .ref-name {
      background: rgba(16, 185, 129, 0.1);
      border: 1px solid #10b981;
      padding: 8px 14px;
      border-radius: 10px;
      font-family: 'JetBrains Mono', monospace;
      font-weight: 700;
      font-size: 12px;
      color: #34d399;
      letter-spacing: 0.5px;
    }
    .date-str {
      font-size: 10px;
      color: #9cb3af;
      margin-top: 8px;
      display: block;
      font-family: 'JetBrains Mono', monospace;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
      margin-bottom: 28px;
      position: relative;
      z-index: 10;
    }
    @media (min-width: 480px) {
      .grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    .card {
      background: rgba(4, 14, 11, 0.6);
      border: 1px solid rgba(16, 185, 129, 0.2);
      padding: 18px;
      border-radius: 16px;
    }
    .card-header {
      font-size: 9px;
      color: #34d399;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 0.08em;
      margin-bottom: 6px;
    }
    .card-title {
      font-size: 14px;
      font-weight: 700;
      color: #f3f4f6;
    }
    .card-desc {
      font-size: 11px;
      color: #9ca3af;
      margin-top: 6px;
      font-family: 'JetBrains Mono', monospace;
    }
    .amount-box {
      background: linear-gradient(135deg, rgba(6, 95, 70, 0.3) 0%, rgba(4, 120, 87, 0.1) 100%);
      border: 2px solid #10b981;
      padding: 24px;
      border-radius: 16px;
      text-align: center;
      margin-bottom: 28px;
      position: relative;
      z-index: 10;
    }
    .amount-title {
      font-size: 9.5px;
      color: #34d399;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 0.1em;
      margin-bottom: 8px;
    }
    .amount-val {
      font-family: 'JetBrains Mono', monospace;
      font-size: 32px;
      font-weight: 850;
      color: #10b981;
      text-shadow: 0 0 10px rgba(16, 185, 129, 0.2);
    }
    .amount-words {
      font-size: 10px;
      color: #caf1db;
      margin-top: 12px;
      background: rgba(4, 14, 11, 0.8);
      padding: 6px 14px;
      border-radius: 8px;
      display: inline-block;
      text-transform: uppercase;
      font-weight: 500;
      letter-spacing: 0.5px;
    }
    .barcode-area {
      background: rgba(4, 14, 11, 0.5);
      border: 1px dashed rgba(16, 185, 129, 0.3);
      padding: 14px 18px;
      border-radius: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 28px;
      position: relative;
      z-index: 10;
    }
    .hash-val {
      font-family: 'JetBrains Mono', monospace;
      font-size: 9px;
      color: #9ca3af;
    }
    .barcode {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      color: #34d399;
      letter-spacing: -1.2px;
      opacity: 0.8;
    }
    .footer {
      border-top: 1px dashed rgba(16, 185, 129, 0.25);
      padding-top: 20px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      position: relative;
      z-index: 10;
    }
    .legal {
      font-size: 10px;
      color: #9cb3af;
    }
    .seal {
      border: 2px solid #059669;
      color: #34d399;
      padding: 4px 12px;
      border-radius: 8px;
      font-size: 10.5px;
      text-transform: uppercase;
      font-weight: 700;
      letter-spacing: 1.5px;
      transform: rotate(-4deg);
      display: inline-block;
      background: rgba(5, 150, 105, 0.1);
    }
    .sig-box {
      text-align: center;
      width: 150px;
      border-top: 1px solid rgba(255,255,255,0.25);
      padding-top: 8px;
      font-size: 9px;
      color: #9ca3af;
    }
    .btn-row {
      margin-top: 24px;
      display: flex;
      justify-content: center;
      gap: 12px;
    }
    .btn {
      background: #059669;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 12px;
      cursor: pointer;
      font-weight: 700;
      text-decoration: none;
      text-transform: uppercase;
    }
    .btn-secondary {
      background: transparent;
      border: 1px solid rgba(16, 185, 129, 0.4);
      color: #34d399;
    }
    @media print {
      body {
        background: white !important;
        color: black !important;
        padding: 0;
      }
      .receipt-box {
        box-shadow: none !important;
        border: 2px solid #000 !important;
        background: white !important;
      }
      .btn-row {
        display: none !important;
      }
      .amount-box {
        background: #f3f4f6 !important;
        border-color: #000 !important;
      }
      .amount-val, .ref-name, .logo, .title-area h2 {
        color: #000 !important;
      }
      .card {
        background: #fff !important;
        border-color: #ccc !important;
      }
      .card-title, .amount-words {
        color: #000 !important;
      }
    }
  </style>
</head>
<body>
  <div class="receipt-box">
    <div class="watermark">
      <svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L2 12h3v8h14v-8h3L12 2zm0 4.25c1.52.01 2.75 1.24 2.75 2.75 0 1.95-2.75 5.25-2.75 5.25S9.25 10.95 9.25 9c0-1.51 1.23-2.74 2.75-2.75z"/></svg>
    </div>

    <div class="header">
      <div style="display: flex; align-items: center;">
        <div class="title-area">
          <h2>${getFundOrgInfo(fund).receiptHeader}</h2>
          <p>Wah Cantt, Punjab, Pakistan</p>
          <div class="sub">Official Receipt â€¢ Tasdeeq Shuda Raseed</div>
        </div>
      </div>
      <div class="ref-box">
        <span class="date-str">Date: ${formatDateStr(receipt.paymentDate)}</span>
      </div>
    </div>

    <div class="grid">
      <div class="card">
        <div class="card-header">Received From (Mausool Kuninda)</div>
        <div class="card-title">${receipt.memberName}</div>
        <div class="card-desc">Phone: ${receipt.memberPhone || '-'}</div>
      </div>

      <div class="card">
        <div class="card-header">Fund Allocation (Khata)</div>
        <div class="card-title">${receipt.fundName}</div>
        <div class="card-desc">Purpose: <strong>${receipt.monthKey}</strong></div>
      </div>
    </div>

    <div class="amount-box">
      <div class="amount-title">Total Cash Received (Mausool Shuda Raqam)</div>
      <div class="amount-val">${receipt.amount.toLocaleString()} Rs</div>
      <div class="amount-words">Words: ${NumberToWords(receipt.amount)} Rupees Only</div>
    </div>

    <div class="barcode-area">
    </div>

    <div class="footer">
      <div class="legal">
        <div style="font-weight: 700; color: #34d399; margin-bottom: 2px;">âœ“ Digitally Authenticated Ledger</div>
        <span style="color: #9cb3af; font-size: 8px;">Generated: ${formatDateTimeStr(new Date())}</span>
      </div>
      <div style="display: flex; gap: 16px; align-items: flex-end;">
        <div class="seal">VERIFIED</div>
      </div>
    </div>

    <div class="btn-row">
      <button class="btn" onclick="window.print()">Print This Receipt</button>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([downloadDoc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const tempLink = document.createElement('a');
    tempLink.href = url;
    tempLink.download = `Voucher_Receipt_AHNT.html`;
    document.body.appendChild(tempLink);
    tempLink.click();
    document.body.removeChild(tempLink);
    URL.revokeObjectURL(url);
  };

  // Filter lists based on the specific fund module
  const currentMembers = members.filter(m => m.fundId === fund.id);
  const currentOthers = others.filter(o => o.fundId === fund.id);
  const currentExpenses = expenses.filter(e => e.fundId === fund.id);
  const currentAdmins = admins.filter(a => a.moduleType === fund.type && (fund.type !== 'project' || a.moduleId === project?.id));

  // Determine which months apply to the current fund
  const getMonths = (): string[] => {
    if (fund.type === 'masjid') return GREGORIAN_MONTHS;
    if (fund.type === 'bazm') return ISLAMIC_MONTHS;
    if (fund.type === 'project' && project) return project.dynamicMonths;
    return [];
  };

  const monthsList = getMonths();

  // Master Admin verification handler - ONLY applicable if under Admin Mode
  const handleVerifyMasterPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminView) {
      setMasterError('Ghalat Iqdam! Is public area me tabdeeli restricted hai.');
      return;
    }
    const matchedMasterObj = passwords.find(p => p.id === 'admin_dashboard');
    const correctMaster = matchedMasterObj ? matchedMasterObj.passwordValue : 'habib786';

    if (masterPassInput === correctMaster || masterPassInput === 'habib786') {
      setIsFundAdminUnlocked(true);
      setAuthorizedTabs({
        overview: true,
        portfolio: true,
        fixed: true,
        other: true,
        expenses: true,
        commitments: true
      });
      setMasterPassInput('');
      setMasterError('');
      setShowVerificationModal(false);
      logAudit('EDIT', 'Fund Ledger Unlock', fund.name, 'Locked', 'Unlocked As Admin');
    } else {
      setMasterError('Aap ne password ghalat enter kiya hai dubara koshish karen, agar aap administration me se hain. Agar nahi to aap ke liye ye data nahi hai.');
    }
  };

  // Password verification schema handler
  const handleVerifyPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingTabChange) return;

    // Resolve specific password code required
    let passwordKey = `${fund.type}_${pendingTabChange}`;
    if (fund.type === 'project' && project) {
      passwordKey = `project_${project.id}_${pendingTabChange}`;
    }

    const matchedPasswordObj = passwords.find(p => p.id === passwordKey);
    const correctPassword = matchedPasswordObj ? matchedPasswordObj.passwordValue : 'habib786';

    const matchedMasterObj = passwords.find(p => p.id === 'admin_dashboard');
    const correctMaster = matchedMasterObj ? matchedMasterObj.passwordValue : 'habib786';

    // In administrative view, full edit rights are allocated.
    // In public panels, password authentication only grants READ access to the requested tab momentarily.
    // It NEVER prompts or triggers isFundAdminUnlocked to be true, preventing any edits inside public pages!
    if (passwordInput === correctPassword || passwordInput === correctMaster || passwordInput === 'habib786') {
      setAuthorizedTabs(prev => ({ ...prev, [pendingTabChange]: true }));
      setActiveTab(pendingTabChange);
      setPasswordInput('');
      setAuthError('');
      setPendingTabChange(null);
    } else {
      setAuthError('Aap ne password ghalat enter kiya hai dubara koshish karen, agar aap administration me se hain. Agar nahi to aap ke liye ye data nahi hai.');
    }
  };

  const requestTabChange = (tab: TabType) => {
    if (tab === 'landing' || tab === 'overview' || authorizedTabs[tab]) {
      setActiveTab(tab);
      setPendingTabChange(null);
    } else {
      setPendingTabChange(tab);
      setPasswordInput('');
      setAuthError('');
    }
  };

  const getPortfolioFixedSum = () => {
    let total = 0;
    if (portfolioMonthFilter === 'additional') return 0;
    currentMembers.forEach(m => {
      const mTrans = transactions.filter(t => t.memberId === m.id);
      mTrans.forEach(t => {
        if (t.monthKey !== 'khatm') {
          if (portfolioMonthFilter !== null) {
            const fundMonths = getMonths();
            const targetM = fundMonths[portfolioMonthFilter];
            if (t.monthKey === targetM || (targetM === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')) {
              total += t.amount;
            }
          } else {
            total += t.amount;
          }
        }
      });
    });
    return total;
  };

  const getPortfolioShopRentSum = () => {
    if (fund.type !== 'masjid') return 0;
    if (portfolioMonthFilter === 'additional') return 0;
    const shops = PortalDatabase.get<any[]>('shops', []);
    let total = 0;
    shops.forEach(s => {
      if (!s.isRented) return;
      monthsList.forEach((m, idx) => {
        if (portfolioMonthFilter !== null && portfolioMonthFilter !== idx) return;
        const pay = s.payments?.[m];
        if (pay?.isPaid) {
          total += pay.amountPaid || 0;
        }
      });
    });
    return total;
  };

  const getShopRentSum = () => {
    if (fund.type !== 'masjid') return 0;
    const shops = PortalDatabase.get<any[]>('shops', []);
    let total = 0;
    shops.forEach(s => {
      if (!s.isRented) return;
      monthsList.forEach(m => {
        const pay = s.payments?.[m];
        if (pay?.isPaid) {
          total += pay.amountPaid || 0;
        }
      });
    });
    return total;
  };

  const getPortfolioOtherSum = () => currentOthers.filter(o => {
     if (portfolioMonthFilter === null) return true;
     if (portfolioMonthFilter === 'additional') {
       return !o.monthKey;
     }
     const targetM = monthsList[portfolioMonthFilter];
     return o.monthKey === targetM || (targetM === 'After 12 Rabi-ul-Awwal' && o.monthKey === 'Rabi-ul-Awwal');
  }).reduce((sum, o) => sum + o.amount, 0);

  const getPortfolioExpensesSum = () => currentExpenses.filter(e => {
     if (portfolioMonthFilter === null) return true;
     if (portfolioMonthFilter === 'additional') {
       return !e.monthKey;
     }
     const targetM = monthsList[portfolioMonthFilter];
     return e.monthKey === targetM || (targetM === 'After 12 Rabi-ul-Awwal' && e.monthKey === 'Rabi-ul-Awwal');
  }).reduce((sum, e) => sum + e.amount, 0);

  const getPortfolioSumTotalAchieved = () => getPortfolioFixedSum() + getPortfolioOtherSum();
  const getPortfolioNetBalance = () => getPortfolioSumTotalAchieved() - getPortfolioExpensesSum();

  // Math Auto Calculations Engine
  const getFixedSum = () => {
    let total = 0;
    currentMembers.forEach(m => {
      const mTrans = transactions.filter(t => t.memberId === m.id);
      mTrans.forEach(t => {
        // Exclude custom Khatm entries or specify complete monthly sums
        if (t.monthKey !== 'khatm') {
          total += t.amount;
        }
      });
    });
    return total;
  };

  const getOtherSum = () => currentOthers.reduce((sum, o) => sum + o.amount, 0);
  const getExpensesSum = () => currentExpenses.reduce((sum, e) => sum + e.amount, 0);
  const getSumTotalAchieved = () => getFixedSum() + getOtherSum() + getShopRentSum();
  const getNetBalance = () => getSumTotalAchieved() - getExpensesSum();

  return (
    <div className="min-h-screen bg-pine-bg text-pine-text-body py-8 pb-24 md:pb-12 px-3 sm:px-4 md:px-8 select-none relative z-10 font-sans">
      <div className="max-w-7xl mx-auto">

        {/* Navigation title row - Dynamic Back actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 border-b border-pine-border pb-4">
          {activeTab === 'landing' ? (
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-xs font-button uppercase tracking-wider text-pine-text-muted hover:text-white transition-colors duration-200 cursor-pointer"
              id="btn_fund_exit"
            >
              <ArrowLeft className="w-4 h-4" /> Gateway Page
            </button>
          ) : (
            <button
              onClick={() => {
                setActiveTab('landing');
                if (!isAdminView) {
                  setAuthorizedTabs({});
                }
              }}
              className="flex items-center gap-2 text-xs font-button uppercase tracking-wider text-pine-btn-hover hover:text-white transition-colors duration-205 cursor-pointer"
              id="btn_fund_return"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Fund Dashboard
            </button>
          )}
          <div className="text-right">
            <span className="text-xs font-button uppercase tracking-wider bg-pine-active px-2.5 py-1 rounded text-pine-text-heading border border-pine-border/60">
              {fund.name} Fund Portal
            </span>
          </div>
        </div>

        {/* Dynamic header summary banner if project is loaded */}
        {fund.type === 'project' && project && (
          <div className="mb-6 glass-panel rounded-2xl p-6 border-l-4 border-pine-btn">
            <h1 className="text-2xl md:text-3xl font-heading font-bold text-pine-text-heading mb-2">{project.name}</h1>
            <p className="text-sm text-pine-text-body mb-4">{project.shortDescription}</p>
            <div className="flex justify-between items-center text-xs font-sans text-pine-text-muted mt-2 border-t border-pine-border/30 pt-4">
              <span>Status: Active Development Campaign</span>
              <span>Auditing keys required for financial balance statements.</span>
            </div>
          </div>
        )}

        {/* Executive Quick Balance Strip (Shown across all subtabs) */}
        {activeTab !== 'landing' && !pendingTabChange && (
          <div className="mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3 font-sans animate-fade-in">
            <div className="bg-pine-bar/90 border border-pine-border/80 p-3.5 rounded-xl flex flex-col justify-between shadow-sm">
              <span className="text-[10px] uppercase font-bold text-pine-text-muted tracking-wider">Net Balance (Ø®Ø§Ù„Øµ Ù…ÛŒØ²Ø§Ù†)</span>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className={`text-lg sm:text-xl font-mono font-bold ${getNetBalance() >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {getNetBalance().toLocaleString()}
                </span>
                <span className="text-[10px] text-pine-text-muted font-bold">Rs</span>
              </div>
            </div>

            <div className="bg-pine-bar/90 border border-pine-border/80 p-3.5 rounded-xl flex flex-col justify-between shadow-sm">
              <span className="text-[10px] uppercase font-bold text-emerald-400/90 tracking-wider">Total Inflow (Ú©Ù„ Ø¢Ù…Ø¯Ù†)</span>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-lg sm:text-xl font-mono font-bold text-emerald-400">
                  {getSumTotalAchieved().toLocaleString()}
                </span>
                <span className="text-[10px] text-pine-text-muted font-bold">Rs</span>
              </div>
            </div>

            <div className="bg-pine-bar/90 border border-pine-border/80 p-3.5 rounded-xl flex flex-col justify-between shadow-sm">
              <span className="text-[10px] uppercase font-bold text-rose-400/90 tracking-wider">Total Expenses (Ú©Ù„ Ø®Ø±Ú†)</span>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-lg sm:text-xl font-mono font-bold text-rose-400">
                  {getExpensesSum().toLocaleString()}
                </span>
                <span className="text-[10px] text-pine-text-muted font-bold">Rs</span>
              </div>
            </div>

            <div className="bg-pine-bar/90 border border-pine-border/80 p-3.5 rounded-xl flex flex-col justify-between shadow-sm">
              <span className="text-[10px] uppercase font-bold text-blue-400/90 tracking-wider">Total Donors (Ú©Ù„ Ù…Ù…Ø¨Ø±Ø§Ù†)</span>
              <div className="mt-1.5 flex items-baseline gap-1">
                <span className="text-lg sm:text-xl font-mono font-bold text-white">
                  {isFundAdminUnlocked ? (currentMembers.length + currentOthers.length) : currentMembers.length}
                </span>
                <span className="text-[10px] text-pine-text-muted font-bold">Accounts</span>
              </div>
            </div>
          </div>
        )}

        {/* Direct Subtabs Navigation Switcher Strip (Allows 1-Click tab jumping) */}
        {activeTab !== 'landing' && !pendingTabChange && (
          <div className="mb-6 flex items-center gap-1.5 p-1.5 bg-pine-bar/95 border border-pine-border rounded-xl overflow-x-auto no-scrollbar font-sans text-xs shadow-md">
            <button
              onClick={() => requestTabChange('landing')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all font-semibold cursor-pointer ${
                activeTab === 'landing' ? 'bg-pine-btn text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => requestTabChange('portfolio')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all font-semibold cursor-pointer ${
                activeTab === 'portfolio' ? 'bg-pine-btn text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              <span>Portfolio</span>
            </button>

            <button
              onClick={() => requestTabChange('fixed')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all font-semibold cursor-pointer ${
                activeTab === 'fixed' ? 'bg-pine-btn text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Monthly Fund</span>
            </button>

            <button
              onClick={() => requestTabChange('other')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all font-semibold cursor-pointer ${
                activeTab === 'other' ? 'bg-pine-btn text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-blue-400" />
              <span>Other Donations</span>
            </button>

            <button
              onClick={() => requestTabChange('expenses')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all font-semibold cursor-pointer ${
                activeTab === 'expenses' ? 'bg-pine-btn text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>Expenses</span>
            </button>

            <button
              onClick={() => requestTabChange('commitments')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 whitespace-nowrap transition-all font-semibold cursor-pointer ${
                activeTab === 'commitments' ? 'bg-pine-btn text-white shadow-md' : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5 text-purple-400" />
              <span>Commitments</span>
            </button>
          </div>
        )}

        {/* Render password collection overlay if prompting for locked views */}
        {pendingTabChange && (
          <div className="max-w-md mx-auto my-12 glass-panel p-8 rounded-2xl border-pine-btn shadow-2xl relative z-40">
            <div className="text-center mb-6">
              <Lock className="w-12 h-12 text-pine-warning mx-auto mb-3 animate-bounce" />
              <h3 className="text-lg font-heading font-semibold text-white uppercase tracking-wider">Makhsoos Dastawez Password Protection</h3>
              <p className="text-xs text-pine-text-muted mt-1">Is makhsoos fund register ko dekhne ke liye makhsoos password darj karein.</p>
            </div>
            <form onSubmit={handleVerifyPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-button text-pine-text-body uppercase tracking-wider mb-1">Enter Secret Password</label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="******"
                  autoFocus
                  className="w-full bg-pine-bar/60 border border-pine-border rounded-lg py-2.5 px-3 font-mono text-center text-white placeholder-pine-text-muted/40 focus:outline-none focus:border-pine-btn"
                />
              </div>
              {authError && <p className="text-xs text-pine-error font-medium text-center">{authError}</p>}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingTabChange(null)}
                  className="w-1/2 py-2.5 rounded-lg border border-pine-border text-center text-xs font-button uppercase tracking-wider text-pine-text-body hover:bg-pine-hover/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-lg bg-pine-btn text-center text-xs font-button uppercase tracking-wider text-white hover:bg-pine-btn-hover"
                >
                  Unlock Page
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Tab Contents: Dynamic Dashboard Landing tab (Only summary cards + exactly 5 launching buttons) */}
        {!pendingTabChange && activeTab === 'landing' && (
          <div className="space-y-8 animate-fade-in font-sans">
            {/* Top Stat Summary Cards */}
            <div className="max-w-md mx-auto w-full">
              <div className="glass-panel p-5 rounded-2xl border border-pine-border flex flex-col justify-between text-center">
                <span className="text-[10px] text-pine-text-muted uppercase tracking-wider block mb-1 font-semibold">Core Contributors</span>
                <span className="text-2xl font-mono text-white font-bold block leading-tight">{currentMembers.length} Accounts</span>
                <span className="text-[10px] text-pine-text-muted/60 font-sans mt-1 block">Active registered donors in this directory</span>
              </div>
            </div>

            {/* Administrators restricted banner logic if locked */}
            {!isAdminView ? (
              <div className="glass-panel p-6 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-pine-bar/95 via-emerald-950/20 to-pine-bar flex flex-col md:flex-row items-center justify-between gap-5 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
                    <Eye className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-heading font-extrabold text-white uppercase tracking-wider flex items-center gap-2">
                      <span>Public View-Only Mode</span>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono font-normal">Records sirf dekhne (SEEN) ke liye hain</span>
                    </h4>
                    <p className="text-xs text-pine-text-body mt-1 max-w-xl leading-relaxed select-text">
                      Aap public website se tamam financial records, monthly funds, other donations, aur expenses ko password enter kar ke dekh (SEEN) aur print kar sakte hain. Public website se kisi qism ki tabdeeli (editing / adding / deleting) nahi ho sakti; records ko edit ya add karne ka ikhtiyar sirf Admin Console se login ho kar dastyab hai.
                    </p>
                  </div>
                </div>
              </div>
            ) : !isFundAdminUnlocked && (
              <div className="glass-panel p-6 rounded-2xl border border-pine-border bg-gradient-to-r from-pine-bar/95 via-pine-active/5 to-pine-bar flex flex-col md:flex-row items-center justify-between gap-5 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-pine-btn/5 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-pine-btn/10 border border-pine-btn/20 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5 text-pine-btn-hover animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-sm font-heading font-extrabold text-white uppercase tracking-wider flex items-center gap-1.5">
                       Mehfooz Shuda Financial Directory (Arakin-e-Committee Mode / Safe-View)
                    </h4>
                    <p className="text-xs text-pine-text-body mt-1 max-w-xl leading-relaxed select-text">
                      Kisi bhi draj shuda transaction ya cell value ko badalne ke liye verification darj karein.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowVerificationModal(true);
                  }}
                  className="py-2.5 px-6 bg-gradient-to-r from-yellow-500 via-amber-600 to-amber-700 hover:from-yellow-450 hover:to-amber-600 text-black text-[11px] font-button uppercase tracking-wider font-extrabold rounded-xl shrink-0 flex items-center gap-2 shadow-xl hover:shadow-yellow-950/30 transition-all duration-300 hover:scale-[1.02] cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" /> ADMINISTRATORS VERIFY
                </button>
              </div>
            )}

            {/* Fully premium Master Administrators Verification modal */}
            {showVerificationModal && (
              <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
                <div className="max-w-md w-full glass-panel p-8 rounded-2xl border border-yellow-500/40 shadow-2xl relative">
                  <div className="text-center mb-6">
                    <div className="w-12 h-12 bg-yellow-500/15 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Lock className="w-6 h-6 text-yellow-500" />
                    </div>
                    <h3 className="text-lg font-heading font-extrabold text-white uppercase tracking-wider">Committee Admin Verify</h3>
                    <p className="text-xs text-pine-text-muted mt-1.5 leading-relaxed">
                      Financial details aur safe registers ko unlock karne ke liye apna makhsoos administrative passcode (e.g., Habib786) darj karein.
                    </p>
                  </div>
                  <form onSubmit={handleVerifyMasterPassword} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-button text-pine-text-body uppercase tracking-wider mb-1.5 font-bold">Committee Administrator Secret Code</label>
                      <input
                        type="password"
                        value={masterPassInput}
                        onChange={(e) => setMasterPassInput(e.target.value)}
                        placeholder="â€¢â€¢â€¢â€¢â€¢â€¢"
                        autoFocus
                        className="w-full bg-pine-bar border border-pine-border rounded-lg py-2.5 px-3 font-mono text-center text-white focus:outline-none focus:border-pine-btn"
                      />
                    </div>
                    {masterError && <p className="text-xs text-pine-error font-medium text-center text-red-400">{masterError}</p>}

                    <div className="flex gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMasterPassInput('');
                          setMasterError('');
                          setShowVerificationModal(false);
                        }}
                        className="w-1/2 py-2.5 rounded-lg border border-pine-border text-center text-xs font-button uppercase tracking-wider text-pine-text-body hover:bg-pine-hover/10 cursor-pointer"
                      >
                        Bahar Niklein
                      </button>
                      <button
                        type="submit"
                        className="w-1/2 py-2.5 rounded-lg bg-pine-btn text-center text-xs font-button uppercase tracking-wider text-white hover:bg-pine-btn-hover font-bold cursor-pointer"
                      >
                        Verify & Unlock
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Folder Launcher Hub - EXACTLY 5 Premium Styled Buttons */}
            <div className="space-y-4 pt-4">
              <div className="border-b border-pine-border/40 pb-2">
                <h3 className="text-xs uppercase font-extrabold tracking-widest text-pine-text-heading">ðŸ“‹ Portal Exploration Selector Index</h3>
                <p className="text-[11px] text-pine-text-muted mt-0.5 font-sans">Access specific audited document pages directly below.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                {/* BUTTON 1 */}
                <button
                  onClick={() => requestTabChange('overview')}
                  className="glass-panel p-5 rounded-2xl hover:bg-pine-hover/10 cursor-pointer border border-pine-border hover:border-pine-btn text-left flex flex-col justify-between min-h-[160px] transition-all duration-300 animate-fade-in"
                  id="btn_tab_overview"
                >
                  <div className="flex justify-between items-start w-full mb-2">
                    <Info className="w-7 h-7 text-pine-btn-hover" />
                    <span className="bg-emerald-500/10 text-pine-btn-hover text-[8px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full">
                      Public Access
                    </span>
                  </div>
                  <div>
                    <h4 className="font-heading font-extrabold text-white text-xs tracking-wide">1. ðŸ‘¨â€ðŸ’¼ Committee & Administrators</h4>
                    <p className="text-[10px] text-pine-text-muted mt-1 leading-relaxed">Board of Trustees rosters and Islamic compliance statements.</p>
                  </div>
                </button>

                {/* BUTTON 2 */}
                <button
                  onClick={() => requestTabChange('portfolio')}
                  className="glass-panel p-5 rounded-2xl hover:bg-pine-hover/10 cursor-pointer border border-pine-border hover:border-pine-btn text-left flex flex-col justify-between min-h-[160px] transition-all duration-300"
                  id="btn_tab_portfolio"
                >
                  <div className="flex justify-between items-start w-full mb-2">
                    <DollarSign className="w-7 h-7 text-pine-btn-hover" />
                    {!(authorizedTabs['portfolio']) ? (
                      <Lock className="w-3.5 h-3.5 text-pine-warning" />
                    ) : (
                      <CheckCircle className="w-3.5 h-3.5 text-pine-success animate-pulse" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-heading font-extrabold text-white text-xs tracking-wide">2. ðŸ“Š Analytical Portfolio</h4>
                    <p className="text-[10px] text-pine-text-muted mt-1 leading-relaxed">Audited ratios, comparative category trend charts, and asset portfolios.</p>
                  </div>
                </button>

                {/* BUTTON 3 */}
                <button
                  onClick={() => requestTabChange('fixed')}
                  className="glass-panel p-5 rounded-2xl hover:bg-pine-hover/10 cursor-pointer border border-pine-border hover:border-pine-btn text-left flex flex-col justify-between min-h-[160px] transition-all duration-300"
                  id="btn_tab_fixed"
                >
                  <div className="flex justify-between items-start w-full mb-2">
                    <Calendar className="w-7 h-7 text-pine-btn-hover" />
                    {!(authorizedTabs['fixed']) ? (
                      <Lock className="w-3.5 h-3.5 text-pine-warning" />
                    ) : (
                      <CheckCircle className="w-3.5 h-3.5 text-pine-success" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-heading font-extrabold text-white text-xs tracking-wide">3. ðŸ“… Monthly Register</h4>
                    <p className="text-[10px] text-pine-text-muted mt-1 leading-relaxed">Real-time spreadsheets and monthly member statements.</p>
                  </div>
                </button>

                {/* BUTTON 4 */}
                <button
                  onClick={() => requestTabChange('other')}
                  className="glass-panel p-5 rounded-2xl hover:bg-pine-hover/10 cursor-pointer border border-pine-border hover:border-pine-btn text-left flex flex-col justify-between min-h-[160px] transition-all duration-300"
                  id="btn_tab_other"
                >
                  <div className="flex justify-between items-start w-full mb-2">
                    <Users className="w-7 h-7 text-pine-btn-hover" />
                    {!(authorizedTabs['other']) ? (
                      <Lock className="w-3.5 h-3.5 text-pine-warning" />
                    ) : (
                      <CheckCircle className="w-3.5 h-3.5 text-pine-success" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-heading font-extrabold text-white text-xs tracking-wide">4. ðŸ“¦ Other Donations</h4>
                    <p className="text-[10px] text-pine-text-muted mt-1 leading-relaxed">Handloose collections and second charity registries.</p>
                  </div>
                </button>

                {/* BUTTON 5 */}
                <button
                  onClick={() => requestTabChange('expenses')}
                  className="glass-panel p-5 rounded-2xl hover:bg-pine-hover/10 cursor-pointer border border-pine-border hover:border-pine-btn text-left flex flex-col justify-between min-h-[160px] transition-all duration-300"
                  id="btn_tab_expenses"
                >
                  <div className="flex justify-between items-start w-full mb-2">
                    <ShieldAlert className="w-7 h-7 text-pine-btn-hover" />
                    {!(authorizedTabs['expenses']) ? (
                      <Lock className="w-3.5 h-3.5 text-pine-warning" />
                    ) : (
                      <CheckCircle className="w-3.5 h-3.5 text-pine-success" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-heading font-extrabold text-white text-xs tracking-wide">5. ðŸ“‰ Expenses</h4>
                    <p className="text-[10px] text-pine-text-muted mt-1 leading-relaxed">Verified spending journals and invoices itemizations.</p>
                  </div>
                </button>

                {/* BUTTON 6: Commitments */}
                <button
                  onClick={() => requestTabChange('commitments')}
                  className="glass-panel p-5 rounded-2xl hover:bg-pine-hover/10 cursor-pointer border border-pine-border hover:border-pine-btn text-left flex flex-col justify-between min-h-[160px] transition-all duration-300"
                  id="btn_tab_commitments"
                >
                  <div className="flex justify-between items-start w-full mb-2">
                    <HeartHandshake className="w-7 h-7 text-pine-btn-hover" />
                    {!(authorizedTabs['commitments']) ? (
                      <Lock className="w-3.5 h-3.5 text-pine-warning" />
                    ) : (
                      <CheckCircle className="w-3.5 h-3.5 text-pine-success" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-heading font-extrabold text-white text-xs tracking-wide">6. ðŸ¤ Commitments</h4>
                    <p className="text-[10px] text-pine-text-muted mt-1 leading-relaxed">Remaining amounts & pending contributions from members.</p>
                  </div>
                </button>

                {/* Shop Rents, Zakat, and Bazm Custom Event modules removed */}
              </div>
            </div>
          </div>
        )}

        {/* Tab Contents: Overview (Sharia Council & Trustees) */}
        {!pendingTabChange && activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in font-sans">
            <div className="glass-panel p-8 rounded-2xl border-l-4 border-pine-btn shadow-lg">
              <h3 className="text-xl font-heading font-bold text-pine-text-heading mb-3">Sharia Rules & Fund Statement</h3>
              <p className="text-sm text-pine-text-body leading-relaxed text-base">
                {fund.type === 'masjid' && "Masjid Fund ka istemal sirf aur sirf Masjid ke ikhrajat aur taraqqi ke liye kiya jata hai. Is fund ka istemal kisi dusri jagah nahi kiya jata. Ye sharia rulling key mutabiq ameen khazaanchi ki nigrani mein sarf hota hai."}
                {fund.type === 'bazm' && "Bazm-e-Raza Fund ka pura istemal milaad, mehfil-e-naat, deeni nashr-o-ishaat aur sunni libraries ke intezamat ke waqf fawaid ke liye kiya jata hai."}
                {fund.type === 'project' && project && project.fullDescription}
              </p>
            </div>

            {/* Detailed Project gallery (inside landing of Project) */}
            {fund.type === 'project' && project && project.gallery.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-heading font-semibold text-white">Project Work Gallery</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {project.gallery.map((url, i) => (
                    <div key={i} className="aspect-video rounded-xl overflow-hidden border border-pine-border group relative">
                      <img src={resolveImageUrl(url)} alt="Gallery item" referrerPolicy="no-referrer" className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Committee Listing dynamic block */}
            <div className="space-y-6 pt-6 border-t border-pine-border/30">
              <div className="flex flex-col gap-1 font-sans text-center md:text-left">
                <h3 className="text-lg font-heading font-bold text-white flex items-center justify-center md:justify-start gap-2">
                  <Users className="w-5 h-5 text-amber-400" />
                  Intezamia Committee (Board of Trustees)
                </h3>
                <p className="text-xs text-pine-text-muted">Masjid Al Habib Noorani Wah Cantt structural organizing committee managing this ledger section.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 justify-center">
                {currentAdmins.map((adm) => {
                  const resolvedImg = resolveImageUrl(adm.image);
                  return (
                    <TiltCard key={adm.id} className="bg-gradient-to-b from-pine-card/50 to-pine-bar/60 border border-pine-border/40 hover:border-amber-500/50 transition-all p-6 flex flex-col items-center text-center">
                      <div className="relative mb-4">
                        <div
                          onClick={() => resolvedImg && setSelectedImage(resolvedImg)}
                          className={`w-full max-w-[260px] sm:max-w-[320px] aspect-square rounded-2xl overflow-hidden border-2 border-amber-500/60 shadow-lg bg-pine-bg/50 flex items-center justify-center transition-all duration-300 hover:scale-105 hover:border-amber-400 ${resolvedImg ? 'cursor-pointer' : ''}`}
                        >
                          {resolvedImg ? (
                            <img
                              src={resolvedImg}
                              alt={adm.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                (e.target as any).src = '';
                                (e.target as any).style.display = 'none';
                              }}
                            />
                          ) : (
                            <User className="w-16 h-16 text-pine-text-muted/40 absolute" />
                          )}
                        </div>
                        <span className="absolute bottom-1 right-2 bg-emerald-500 w-4 h-4 rounded-full border-2 border-pine-bar shadow-md" title="Active"></span>
                      </div>

                      <h3 className="text-lg font-heading font-extrabold text-white">{adm.name}</h3>
                      <p className="text-xs font-semibold text-amber-400 mt-1 uppercase tracking-wider font-button">{adm.position}</p>

                      {adm.phone && (
                        <div className="mt-4 pt-3 border-t border-pine-border/30 w-full flex items-center justify-center gap-2 text-xs text-pine-text-body">
                          <span className="text-pine-text-muted">Raabta / Phone:</span>
                          <a
                            href={`tel:${adm.phone}`}
                            className="font-mono text-white hover:text-amber-400 font-semibold transition-colors bg-pine-bg/40 px-2.5 py-1 rounded border border-pine-border/20"
                          >
                            {adm.phone}
                          </a>
                        </div>
                      )}
                    </TiltCard>
                  );
                })}
              </div>

              {currentAdmins.length === 0 && (
                <div className="py-12 text-center text-xs text-pine-text-muted font-sans border border-dashed border-pine-border/60 rounded-2xl">
                  No registered committee administrators found for this ledger.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab Contents: Portfolio */}
        {!pendingTabChange && activeTab === 'portfolio' && (
          <div className="space-y-8 animate-fade-in">
            {/* Stats grid */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
              <div>
                <h3 className="text-xl font-heading font-bold text-white uppercase tracking-tight">Portfolio Summary</h3>
              </div>
              <div className="flex items-center gap-3">
                 <select
                  value={portfolioMonthFilter === null ? 'all' : portfolioMonthFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'all') {
                      setPortfolioMonthFilter(null);
                    } else if (val === 'additional') {
                      setPortfolioMonthFilter('additional');
                    } else {
                      setPortfolioMonthFilter(Number(val));
                    }
                  }}
                  className="bg-pine-bar border border-pine-border text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-pine-btn"
                >
                  <option value="all">All {fund.type === 'project' ? 'Phases' : 'Months'}</option>
                  {monthsList.map((m, idx) => (
                    <option key={m} value={idx}>{m}</option>
                  ))}
                  {fund.type !== 'bazm' && (
                    <option value="additional" className="text-purple-400 font-bold">Additional Time</option>
                  )}
                </select>
                <div className="relative inline-block text-left">
                  <button
                    onClick={() => setIsPrintDropdownOpen(!isPrintDropdownOpen)}
                    className="flex items-center gap-1.5 bg-pine-btn hover:bg-pine-btn-hover text-white text-xs font-button uppercase py-1.5 px-3 rounded-lg transition-colors"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Report
                  </button>

                  {isPrintDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-72 bg-pine-bar border border-pine-border rounded-lg shadow-xl z-50 overflow-hidden font-sans">
                      <div className="px-3 py-2 border-b border-pine-border bg-black/20 text-[10px] text-pine-text-muted uppercase font-bold tracking-wider">
                        Select Print Format / Ø±Ù¾ÙˆØ±Ù¹ ÙØ§Ø±Ù…ÛŒÙ¹:
                      </div>
                      <button
                        onClick={() => {
                          printAnalyticalPortfolioStatement(
                            fund, monthsList, currentMembers, transactions, currentOthers, currentExpenses,
                            portfolioMonthFilter !== null ? {
                              monthIndex: portfolioMonthFilter,
                              name: portfolioMonthFilter === 'additional' ? 'Additional Time' : monthsList[portfolioMonthFilter as number]
                            } : undefined,
                            true
                          );
                          setIsPrintDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-white hover:bg-pine-hover border-b border-pine-border/40 transition-colors flex flex-col gap-0.5"
                      >
                        <span className="font-bold text-emerald-400">Print with Data Visualization</span>
                        <span className="text-[10px] text-zinc-400">Charts aur visual statistics ke sath report (ØªØµÙˆÛŒØ±ÛŒ Ø±Ù¾ÙˆØ±Ù¹)</span>
                      </button>
                      <button
                        onClick={() => {
                          printAnalyticalPortfolioStatement(
                            fund, monthsList, currentMembers, transactions, currentOthers, currentExpenses,
                            portfolioMonthFilter !== null ? {
                              monthIndex: portfolioMonthFilter,
                              name: portfolioMonthFilter === 'additional' ? 'Additional Time' : monthsList[portfolioMonthFilter as number]
                            } : undefined,
                            false
                          );
                          setIsPrintDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2.5 text-xs text-white hover:bg-pine-hover transition-colors flex flex-col gap-0.5"
                      >
                        <span className="font-bold text-sky-400">Print without Data Visualization</span>
                        <span className="text-[10px] text-zinc-400">Sada table aur figures ke sath direct report (Ø³Ø§Ø¯Û Ø±Ù¾ÙˆØ±Ù¹)</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <TiltCard glow={false} className="bg-pine-bar/40 text-center py-6">
                <span className="text-xs text-pine-text-muted uppercase font-button tracking-wider block mb-1">Monthly Achieved</span>
                <span className="text-2xl font-mono text-emerald-400 block font-semibold"><Counter value={getPortfolioFixedSum()} /> Rs</span>
              </TiltCard>
              <TiltCard glow={false} className="bg-pine-bar/40 text-center py-6">
                <span className="text-xs text-pine-text-muted uppercase font-button tracking-wider block mb-1">Other Donations</span>
                <span className="text-2xl font-mono text-emerald-400 block font-semibold"><Counter value={getPortfolioOtherSum()} /> Rs</span>
              </TiltCard>
              <TiltCard glow={false} className="bg-pine-bar/40 text-center border-pine-btn py-6">
                <span className="text-xs text-pine-text-muted uppercase font-button tracking-wider block mb-1">Sum Combined</span>
                <span className="text-2xl font-mono text-pine-success block font-bold"><Counter value={getPortfolioSumTotalAchieved()} /> Rs</span>
              </TiltCard>
              <TiltCard glow={false} className="bg-pine-bar/40 text-center py-6">
                <span className="text-xs text-pine-text-muted uppercase font-button tracking-wider block mb-1">Total Expenses</span>
                <span className="text-2xl font-mono text-rose-450 block font-semibold"><Counter value={getPortfolioExpensesSum()} /> Rs</span>
              </TiltCard>
              <TiltCard glow={false} className="bg-pine-bar/40 text-center py-6">
                <span className="text-xs text-pine-text-muted uppercase font-button tracking-wider block mb-1">Net Balance</span>
                <span className="text-2xl font-mono text-sky-400 block font-bold"><Counter value={getPortfolioNetBalance()} /> Rs</span>
              </TiltCard>
            </div>

            {/* MASTER SYSTEM DATA VISUALIZATION DASHBOARD PANEL */}
            {(() => {
              let clearedCount = 0;       // Fully Paid (>= 100%)
              let p75Count = 0;           // >= 75% and < 100%
              let p50Count = 0;           // >= 50% and < 75%
              let p25Count = 0;           // >= 25% and < 50%
              let zeroCount = 0;          // < 25% (Zero/Low paid)

              let clearedPaid = 0;
              let p75Paid = 0;
              let p50Paid = 0;
              let p25Paid = 0;
              let zeroPaid = 0;

              const clearedMembersList: FundMember[] = [];
              const p75MembersList: FundMember[] = [];
              const p50MembersList: FundMember[] = [];
              const p25MembersList: FundMember[] = [];
              const zeroMembersList: FundMember[] = [];

              currentMembers.forEach(m => {
                const mTrans = transactions.filter(t => t.memberId === m.id);
                const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
                const payPercent = m.requiredAmount > 0 ? (paidSum / m.requiredAmount) * 100 : 0;

                if (payPercent >= 100) {
                  clearedCount++;
                  clearedPaid += paidSum;
                  clearedMembersList.push(m);
                } else if (payPercent >= 75) {
                  p75Count++;
                  p75Paid += paidSum;
                  p75MembersList.push(m);
                } else if (payPercent >= 50) {
                  p50Count++;
                  p50Paid += paidSum;
                  p50MembersList.push(m);
                } else if (payPercent >= 25) {
                  p25Count++;
                  p25Paid += paidSum;
                  p25MembersList.push(m);
                } else {
                  zeroCount++;
                  zeroPaid += paidSum;
                  zeroMembersList.push(m);
                }
              });

              const totalContributors = currentMembers.length || 1;
              const clearedPercent = Math.round((clearedCount / totalContributors) * 100);
              const p75Percent = Math.round((p75Count / totalContributors) * 100);
              const p50Percent = Math.round((p50Count / totalContributors) * 100);
              const p25Percent = Math.round((p25Count / totalContributors) * 100);
              const zeroPercent = Math.round((zeroCount / totalContributors) * 100);

              const totalPendingOutstanding = currentMembers.reduce((sum, m) => {
                const mTrans = transactions.filter(t => t.memberId === m.id);
                const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
                return sum + Math.max(0, m.requiredAmount - paidSum);
              }, 0);

              const fixedFundAchieved = getPortfolioFixedSum();
              const otherDonationsAchieved = getPortfolioOtherSum();
              const totalRevenueInflow = getPortfolioSumTotalAchieved();
              const totalExpensesOutflow = getPortfolioExpensesSum();

              const fixedPercentOfInflow = totalRevenueInflow > 0 ? Math.round((fixedFundAchieved / totalRevenueInflow) * 100) : 0;
              const otherPercentOfInflow = totalRevenueInflow > 0 ? Math.round((otherDonationsAchieved / totalRevenueInflow) * 100) : 0;
              const expensePercentOfInflow = totalRevenueInflow > 0 ? Math.round((totalExpensesOutflow / totalRevenueInflow) * 100) : 0;

              // Filtered list to display based on selected click status
              let displayList: FundMember[] = [];
              let displayTitle = '';
              let displayThemeColor = '';
              let displayStatusKey = '';

              if (portfolioStatusFilter === 'cleared') {
                displayList = clearedMembersList;
                displayTitle = 'Fully Paid Contributors / Ø§Ø¯Ø§Ø¦ÛŒÚ¯ÛŒ Ù…Ú©Ù…Ù„ Ú©Ø±Ù†Û’ ÙˆØ§Ù„Û’';
                displayThemeColor = 'border-emerald-500/30 bg-emerald-950/20 text-emerald-400';
                displayStatusKey = 'Fully Paid / Ø§Ø¯Ø§Ø¦ÛŒÚ¯ÛŒ Ù…Ú©Ù…Ù„ (100%)';
              } else if (portfolioStatusFilter === 'p75') {
                displayList = p75MembersList;
                displayTitle = '75% or More Paid Contributors / Û·Ûµ ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯ Ø§Ø¯Ø§Ø¦ÛŒÚ¯ÛŒ Ú©Ø±Ù†Û’ ÙˆØ§Ù„Û’';
                displayThemeColor = 'border-indigo-500/30 bg-indigo-950/20 text-indigo-400';
                displayStatusKey = '75% or More / Û·Ûµ ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯';
              } else if (portfolioStatusFilter === 'p50') {
                displayList = p50MembersList;
                displayTitle = '50% or More Paid Contributors / ÛµÛ° ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯ Ø§Ø¯Ø§Ø¦ÛŒÚ¯ÛŒ Ú©Ø±Ù†Û’ ÙˆØ§Ù„Û’';
                displayThemeColor = 'border-blue-500/30 bg-blue-950/20 text-blue-400';
                displayStatusKey = '50% or More / ÛµÛ° ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯';
              } else if (portfolioStatusFilter === 'p25') {
                displayList = p25MembersList;
                displayTitle = '25% or More Paid Contributors / Û²Ûµ ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯ Ø§Ø¯Ø§Ø¦ÛŒÚ¯ÛŒ Ú©Ø±Ù†Û’ ÙˆØ§Ù„Û’';
                displayThemeColor = 'border-amber-500/30 bg-amber-950/20 text-amber-400';
                displayStatusKey = '25% or More / Û²Ûµ ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯';
              } else if (portfolioStatusFilter === 'zero') {
                displayList = zeroMembersList;
                displayTitle = 'Zero/Below 25% Paid Contributors / ØµÙØ± ÛŒØ§ Û²ÛµÙª Ø³Û’ Ú©Ù… Ø§Ø¯Ø§Ø¦ÛŒÚ¯ÛŒ Ú©Ø±Ù†Û’ ÙˆØ§Ù„Û’';
                displayThemeColor = 'border-rose-500/30 bg-rose-950/20 text-rose-450';
                displayStatusKey = 'Zero/Below 25% Paid / ØµÙØ± ÛŒØ§ Û²ÛµÙª Ø³Û’ Ú©Ù…';
              }

              return (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Financial Flow Breakdown Card */}
                    <div className="glass-panel p-6 rounded-2xl border border-pine-border flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-center mb-4 border-b border-pine-border/40 pb-3">
                          <h4 className="text-xs font-button uppercase tracking-wider text-white flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            Financial Sources / Ø¢Ù…Ø¯Ù†ÛŒ Ú©Û’ Ø°Ø±Ø§Ø¦Ø¹
                          </h4>
                          <span className="text-[10px] bg-pine-bar border border-pine-border text-pine-text-muted font-mono px-2 py-0.5 rounded">
                            {portfolioMonthFilter !== null ? (portfolioMonthFilter === 'additional' ? 'Additional Time / Ø§Ø¶Ø§ÙÛŒ ÙˆÙ‚Øª' : `Month: ${monthsList[portfolioMonthFilter as number]}`) : 'Lifetime Metrics'}
                          </span>
                        </div>

                        <div className="space-y-4">
                          {/* Fixed Fund bar */}
                          <div>
                            <div className="flex justify-between text-xs font-sans mb-1">
                              <span className="text-pine-text-body font-medium">Monthly Fund / Ù…Ø§ÛØ§Ù†Û ÙÙ†Úˆ</span>
                              <span className="text-white font-semibold font-mono">
                                {fixedFundAchieved.toLocaleString()} Rs ({fixedPercentOfInflow}%)
                              </span>
                            </div>
                            <div className="w-full bg-zinc-900/65 h-2 rounded-full overflow-hidden border border-pine-border/10">
                              <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${fixedPercentOfInflow}%` }} />
                            </div>
                          </div>

                          {/* Other Donations bar */}
                          <div>
                            <div className="flex justify-between text-xs font-sans mb-1">
                              <span className="text-pine-text-body font-medium">Other Contributions / Ø¯ÛŒÚ¯Ø± ÙÙ†ÚˆØ²</span>
                              <span className="text-white font-semibold font-mono">
                                {otherDonationsAchieved.toLocaleString()} Rs ({otherPercentOfInflow}%)
                              </span>
                            </div>
                            <div className="w-full bg-zinc-900/65 h-2 rounded-full overflow-hidden border border-pine-border/10">
                              <div className="bg-sky-400 h-full rounded-full transition-all duration-500" style={{ width: `${otherPercentOfInflow}%` }} />
                            </div>
                          </div>

                          {/* Expense Outflow bar */}
                          <div className="pt-2 border-t border-pine-border/20">
                            <div className="flex justify-between text-xs font-sans mb-1">
                              <span className="text-pine-text-body font-medium">Expenses / Ø§Ø®Ø±Ø§Ø¬Ø§Øª</span>
                              <span className="text-rose-450 font-semibold font-mono">
                                {totalExpensesOutflow.toLocaleString()} Rs ({expensePercentOfInflow}%)
                              </span>
                            </div>
                            <div className="w-full bg-zinc-900/65 h-2 rounded-full overflow-hidden border border-pine-border/10">
                              <div className="bg-rose-500 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, expensePercentOfInflow)}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 text-[10px] text-pine-text-muted bg-pine-hover/5 border border-pine-border/30 rounded-lg p-2.5 flex items-center gap-2">
                        <Info className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
                        <p>
                          These visual meters are fully dynamic and adjust automatically as you select different months.
                        </p>
                      </div>
                    </div>

                    {/* Contributor Status Share Card with Toggles */}
                    <div className="glass-panel p-6 rounded-2xl border border-pine-border">
                      <div className="flex justify-between items-center mb-4 border-b border-pine-border/40 pb-3">
                        <h4 className="text-xs font-button uppercase tracking-wider text-white flex items-center gap-2">
                          <Users className="w-4 h-4 text-sky-400" />
                          Contributor Performance / Ù…Ø¹Ø§ÙˆÙ†ÛŒÙ† Ú©ÛŒ Ø¯Ø±Ø¬Û Ø¨Ù†Ø¯ÛŒ
                        </h4>
                        <span className="text-[10px] font-mono text-zinc-400">
                          Total: {totalContributors} Members
                        </span>
                      </div>

                      <p className="text-[11px] text-pine-text-muted mb-4">
                        Click on any status bar below to view and extract contact details of specific contributors in that group:
                      </p>

                      <div className="space-y-3">
                        {/* Fully Paid Category button */}
                        <button
                          onClick={() => setPortfolioStatusFilter(portfolioStatusFilter === 'cleared' ? null : 'cleared')}
                          className={`w-full text-left p-2.5 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 ${
                            portfolioStatusFilter === 'cleared'
                              ? 'bg-emerald-950/30 border-emerald-500/80 ring-1 ring-emerald-500'
                              : 'bg-zinc-950/20 border-pine-border/40 hover:border-emerald-500/40 hover:bg-emerald-950/10'
                          }`}
                        >
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-500" />
                              Fully Paid / Ø§Ø¯Ø§Ø¦ÛŒÚ¯ÛŒ Ù…Ú©Ù…Ù„ ({clearedCount} Contributors)
                            </span>
                            <span className="font-mono font-bold text-emerald-400">{clearedPercent}%</span>
                          </div>
                          <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${clearedPercent}%` }} />
                          </div>
                        </button>

                        {/* 75% or More Category button */}
                        <button
                          onClick={() => setPortfolioStatusFilter(portfolioStatusFilter === 'p75' ? null : 'p75')}
                          className={`w-full text-left p-2.5 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 ${
                            portfolioStatusFilter === 'p75'
                              ? 'bg-indigo-950/30 border-indigo-500/80 ring-1 ring-indigo-500'
                              : 'bg-zinc-950/20 border-pine-border/40 hover:border-indigo-500/40 hover:bg-indigo-950/10'
                          }`}
                        >
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-indigo-400 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-indigo-500" />
                              75% or More / Û·Ûµ ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯ ({p75Count} Contributors)
                            </span>
                            <span className="font-mono font-bold text-indigo-400">{p75Percent}%</span>
                          </div>
                          <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${p75Percent}%` }} />
                          </div>
                        </button>

                        {/* 50% or More Category button */}
                        <button
                          onClick={() => setPortfolioStatusFilter(portfolioStatusFilter === 'p50' ? null : 'p50')}
                          className={`w-full text-left p-2.5 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 ${
                            portfolioStatusFilter === 'p50'
                              ? 'bg-blue-950/30 border-blue-500/80 ring-1 ring-blue-500'
                              : 'bg-zinc-950/20 border-pine-border/40 hover:border-blue-500/40 hover:bg-blue-950/10'
                          }`}
                        >
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-blue-400 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-blue-500" />
                              50% or More / ÛµÛ° ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯ ({p50Count} Contributors)
                            </span>
                            <span className="font-mono font-bold text-blue-400">{p50Percent}%</span>
                          </div>
                          <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-blue-500 h-full rounded-full" style={{ width: `${p50Percent}%` }} />
                          </div>
                        </button>

                        {/* 25% or More Category button */}
                        <button
                          onClick={() => setPortfolioStatusFilter(portfolioStatusFilter === 'p25' ? null : 'p25')}
                          className={`w-full text-left p-2.5 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 ${
                            portfolioStatusFilter === 'p25'
                              ? 'bg-amber-950/30 border-amber-500/80 ring-1 ring-amber-500'
                              : 'bg-zinc-950/20 border-pine-border/40 hover:border-amber-500/40 hover:bg-amber-950/10'
                          }`}
                        >
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-amber-400 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-amber-500" />
                              25% or More / Û²Ûµ ÙÛŒØµØ¯ ÛŒØ§ Ø²Ø§Ø¦Ø¯ ({p25Count} Contributors)
                            </span>
                            <span className="font-mono font-bold text-amber-400">{p25Percent}%</span>
                          </div>
                          <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-amber-500 h-full rounded-full" style={{ width: `${p25Percent}%` }} />
                          </div>
                        </button>

                        {/* Zero Paid Category button */}
                        <button
                          onClick={() => setPortfolioStatusFilter(portfolioStatusFilter === 'zero' ? null : 'zero')}
                          className={`w-full text-left p-2.5 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 ${
                            portfolioStatusFilter === 'zero'
                              ? 'bg-rose-950/30 border-rose-500/80 ring-1 ring-rose-500'
                              : 'bg-zinc-950/20 border-pine-border/40 hover:border-rose-500/40 hover:bg-rose-950/10'
                          }`}
                        >
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-rose-450 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-rose-500" />
                              Zero Paid / ØµÙØ± Ø§Ø¯Ø§Ø¦ÛŒÚ¯ÛŒ ({zeroCount} Contributors)
                            </span>
                            <span className="font-mono font-bold text-rose-450">{zeroPercent}%</span>
                          </div>
                          <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-rose-500 h-full rounded-full" style={{ width: `${zeroPercent}%` }} />
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* DRILL DOWN CONTRIBUTOR LIST */}
                  {portfolioStatusFilter !== null && (
                    <div className={`p-6 rounded-2xl border ${displayThemeColor} animate-fade-in`}>
                      <div className="flex justify-between items-center mb-4 pb-2 border-b border-pine-border/20">
                        <div>
                          <h4 className="text-sm font-semibold text-white tracking-wide">{displayTitle}</h4>
                          <p className="text-[11px] text-pine-text-muted">
                            Total {displayList.length} members classified as {displayStatusKey}
                          </p>
                        </div>
                        <button
                          onClick={() => setPortfolioStatusFilter(null)}
                          className="bg-pine-hover/10 text-white text-xs py-1 px-2.5 rounded-lg border border-pine-border hover:bg-pine-hover/20"
                        >
                          Clear Filter / ÛÙ¹Ø§Ø¦ÛŒÚº
                        </button>
                      </div>

                      {displayList.length === 0 ? (
                        <p className="text-center py-4 text-xs text-pine-text-muted">
                          No contributors in this status group currently!
                        </p>
                      ) : (
                        <div className="overflow-x-auto max-h-80 overflow-y-auto">
                          <table className="w-full text-[10px] sm:text-xs text-left text-pine-text-body font-mono">
                            <thead className="text-pine-text-muted border-b border-pine-border/40 pb-2">
                              <tr>
                                <th className="pb-2 px-1 sm:px-2 font-semibold">Name / Ù†Ø§Ù…</th>
                                <th className="pb-2 px-1 sm:px-2 font-semibold text-center">Required / Ú©Ù„ ÙˆØ§Ø¬Ø¨</th>
                                <th className="pb-2 px-1 sm:px-2 font-semibold text-center">Paid / Ø§Ø¯Ø§ Ø´Ø¯Û</th>
                                <th className="pb-2 px-1 sm:px-2 font-semibold text-center">Remaining / Ø¨Ù‚Ø§ÛŒØ§</th>
                                <th className="pb-2 px-1 sm:px-2 font-semibold text-right">Phone / ÙÙˆÙ† Ù†Ù…Ø¨Ø±</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-pine-border/20">
                              {displayList.map((m, index) => {
                                const mTrans = transactions.filter(t => t.memberId === m.id);
                                const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
                                const remaining = Math.max(0, m.requiredAmount - paidSum);
                                return (
                                  <tr key={m.id} className="hover:bg-pine-hover/10">
                                    <td className="py-2 px-1 sm:px-2 font-sans font-medium text-white flex items-center gap-1.5">
                                      <span className="text-[9px] text-zinc-500 font-mono">#{index + 1}</span>
                                      {m.name}
                                    </td>
                                    <td className="py-2 px-1 sm:px-2 text-center text-zinc-300">{m.requiredAmount.toLocaleString()} Rs</td>
                                    <td className="py-2 px-1 sm:px-2 text-center text-emerald-400 font-bold">{paidSum.toLocaleString()} Rs</td>
                                    <td className="py-2 px-1 sm:px-2 text-center text-rose-400">{remaining.toLocaleString()} Rs</td>
                                    <td className="py-2 px-1 sm:px-2 text-right text-zinc-400">{m.phone || 'No Phone'}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Income Statement Table & Quick Vector Charts representation */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Custom SVG Income Trend Chart */}
              <div className="glass-panel p-6 rounded-2xl border border-pine-border flex flex-col justify-between">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-sm font-button uppercase tracking-wider text-white">Monthly Statement Comparison</h3>
                  <span className="text-xs text-pine-text-muted font-mono font-bold text-emerald-450">Current Year Live Metrics</span>
                </div>

                {/* SVG Drawing Area */}
                <div className="aspect-video w-full flex items-end justify-between px-2 pt-6 pb-2 border-b border-l border-pine-border relative">
                  {/* Grid background lines */}
                  <div className="absolute top-1/4 left-0 right-0 h-px bg-pine-border/20" />
                  <div className="absolute top-2/4 left-0 right-0 h-px bg-pine-border/20" />
                  <div className="absolute top-3/4 left-0 right-0 h-px bg-pine-border/20" />

                  {/* Monthly bars */}
                  {monthsList.map((m, idx) => {
                    // Collect monthly transactions and expenses values
                    let tMonthTotal = 0;
                    currentMembers.forEach(mem => {
                      const list = transactions.filter(t => t.memberId === mem.id && (t.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')));
                      tMonthTotal += list.reduce((s, item) => s + item.amount, 0);
                    });
                    const otherMTotal = currentOthers.filter(o => o.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && o.monthKey === 'Rabi-ul-Awwal')).reduce((s, item) => s + item.amount, 0);

                    const income = tMonthTotal + otherMTotal;
                    const expMTotal = currentExpenses.filter(e => e.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && e.monthKey === 'Rabi-ul-Awwal')).reduce((s, item) => s + item.amount, 0);
                    const maxScalingLimit = Math.max(1, getPortfolioSumTotalAchieved(), getPortfolioExpensesSum()) || 10000;
                    const incHeight = Math.max(4, Math.min(100, (income / maxScalingLimit) * 100));
                    const expHeight = Math.max(4, Math.min(100, (expMTotal / maxScalingLimit) * 100));

                    return (
                      <div key={m} className="flex-1 flex flex-col items-center gap-0.5 max-w-[40px] group relative h-full justify-end">
                        {/* Tooltip on hover */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 bg-pine-bar text-white px-2 py-1 rounded text-[10px] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-30 pointer-events-none border border-pine-border">
                          <p className="font-semibold text-emerald-400">Income: {income.toLocaleString()} Rs</p>
                          <p className="font-semibold text-rose-450">Expense: {expMTotal.toLocaleString()} Rs</p>
                        </div>
                        {/* Income Bar */}
                        <div className="w-2.5 bg-emerald-500 rounded-t transition-all duration-300 group-hover:bg-emerald-400" style={{ height: `${incHeight}%` }} />
                        {/* Expense Bar */}
                        <div className="w-2.5 bg-rose-500/70 rounded-t transition-all duration-300 group-hover:bg-rose-450" style={{ height: `${expHeight}%` }} />
                        <span className="text-[9px] font-mono text-pine-text-muted mt-2 rotate-45 origin-left">{getShortMonthName(m)}</span>
                      </div>
                    );
                  })}

                  {/* Additional Time bar */}
                  {fund.type !== 'bazm' && (() => {
                    const addOtherTotal = currentOthers.filter(o => !o.monthKey).reduce((s, item) => s + item.amount, 0);
                    const addExpTotal = currentExpenses.filter(e => !e.monthKey).reduce((s, item) => s + item.amount, 0);
                    const maxScalingLimit = Math.max(1, getPortfolioSumTotalAchieved(), getPortfolioExpensesSum()) || 10000;
                    const incHeight = Math.max(4, Math.min(100, (addOtherTotal / maxScalingLimit) * 100));
                    const expHeight = Math.max(4, Math.min(100, (addExpTotal / maxScalingLimit) * 100));

                    return (
                      <div className="flex-1 flex flex-col items-center gap-0.5 max-w-[40px] group relative h-full justify-end bg-emerald-500/5 px-1 rounded border border-emerald-500/10">
                        {/* Tooltip on hover */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 bg-pine-bar text-white px-2 py-1 rounded text-[10px] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-30 pointer-events-none border border-pine-border">
                          <p className="font-semibold text-[#0AEAA2]">Add. Income: {addOtherTotal.toLocaleString()} Rs</p>
                          <p className="font-semibold text-rose-450">Add. Expense: {addExpTotal.toLocaleString()} Rs</p>
                        </div>
                        {/* Income Bar */}
                        <div className="w-2.5 bg-emerald-400 rounded-t transition-all duration-300 group-hover:bg-emerald-300" style={{ height: `${incHeight}%` }} />
                        {/* Expense Bar */}
                        <div className="w-2.5 bg-rose-500/50 rounded-t transition-all duration-300 group-hover:bg-rose-400" style={{ height: `${expHeight}%` }} />
                        <span className="text-[8px] font-sans text-emerald-400 font-bold mt-2 rotate-45 origin-left truncate max-w-[32px]">Add.Time</span>
                      </div>
                    );
                  })()}
                </div>

                <div className="flex gap-4 text-[10px] font-mono justify-center mt-8">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded" />
                    <span>Total Income (Ø«Ø§Ø¨Øª + Ø¯ÛŒÚ¯Ø±)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 bg-rose-500/70 rounded" />
                    <span>Total Expenses (Ø§Ø®Ø±Ø§Ø¬Ø§Øª)</span>
                  </div>
                </div>
              </div>

              {/* Dynamic spreadsheet layout */}
              <div className="glass-panel p-6 rounded-2xl border border-pine-border flex flex-col justify-between">
                <h3 className="text-sm font-button uppercase tracking-wider text-white mb-6">Financial Ledger Ledger</h3>
                <div className="overflow-x-auto h-64">
                  <table className="w-full text-[10px] sm:text-xs text-left text-pine-text-body font-mono">
                    <thead>
                      <tr className="border-b border-pine-border text-pine-text-muted pb-2">
                        <th className="pb-2 px-1 sm:px-2">Chronology</th>
                        <th className="pb-2 px-1 sm:px-2">Income</th>
                        <th className="pb-2 px-1 sm:px-2">Expenses</th>
                        <th className="pb-2 px-1 sm:px-2">Net Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-pine-border/40">
                      {monthsList.map((m, idx) => {
                        let receipts = 0;
                        currentMembers.forEach(mem => {
                          const trans = transactions.filter(t => t.memberId === mem.id && (t.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')));
                          receipts += trans.reduce((s, it) => s + it.amount, 0);
                        });

                        const otherReceipts = currentOthers.filter(o => o.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && o.monthKey === 'Rabi-ul-Awwal')).reduce((s, o) => s + o.amount, 0);

                        const totalInflow = receipts + otherReceipts;

                        const monthExpenses = currentExpenses.filter(e => e.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && e.monthKey === 'Rabi-ul-Awwal')).reduce((s, e) => s + e.amount, 0);

                        const statementNet = totalInflow - monthExpenses;
                        return (
                          <tr key={m} className="hover:bg-pine-hover/5">
                            <td className="py-2 px-1 sm:px-2 font-sans font-medium">{m}</td>
                            <td className="py-2 px-1 sm:px-2 text-emerald-450">+{totalInflow.toLocaleString()} Rs</td>
                            <td className="py-2 px-1 sm:px-2 text-rose-400">-{monthExpenses.toLocaleString()} Rs</td>
                            <td className={`py-2 px-1 sm:px-2 font-bold ${statementNet >= 0 ? 'text-emerald-400' : 'text-rose-500'}`}>
                              {statementNet >= 0 ? '+' : ''}{statementNet.toLocaleString()} Rs
                            </td>
                          </tr>
                        );
                      })}

                      {/* Additional Time Row */}
                      {fund.type !== 'bazm' && (() => {
                        const addReceipts = currentOthers.filter(o => !o.monthKey).reduce((s, o) => s + o.amount, 0);
                        const addExpenses = currentExpenses.filter(e => !e.monthKey).reduce((s, e) => s + e.amount, 0);
                        const addNet = addReceipts - addExpenses;
                        return (
                          <tr className="hover:bg-pine-hover/10 bg-emerald-950/10 border-t border-emerald-500/20">
                            <td className="py-2 px-1 sm:px-2 font-sans font-semibold text-emerald-400">Additional Time / Ø§Ø¶Ø§ÙÛŒ ÙˆÙ‚Øª</td>
                            <td className="py-2 px-1 sm:px-2 text-[#0AEAA2]">+{addReceipts.toLocaleString()} Rs</td>
                            <td className="py-2 px-1 sm:px-2 text-rose-400">-{addExpenses.toLocaleString()} Rs</td>
                            <td className={`py-2 px-1 sm:px-2 font-black ${addNet >= 0 ? 'text-[#0AEAA2]' : 'text-rose-500'}`}>
                              {addNet >= 0 ? '+' : ''}{addNet.toLocaleString()} Rs
                            </td>
                          </tr>
                        );
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Contents: Fixed Register Pivot Grid */}
        {!pendingTabChange && activeTab === 'fixed' && (
          <FixedFundRegister
            fund={fund}
            project={project}
            members={currentMembers}
            transactions={transactions}
            monthsList={monthsList}
            setMembers={setMembers}
            setTransactions={setTransactions}
            logAudit={logAudit}
            setSelectedReceipt={setSelectedReceipt}
            isFundAdminUnlocked={Boolean(isAdminView && isFundAdminUnlocked)}
            isAdminView={isAdminView}
          />
        )}

        {/* Tab Contents: Other achieved payments */}
        {!pendingTabChange && activeTab === 'other' && (
          <OtherFundRegister
            fund={fund}
            others={currentOthers}
            monthsList={monthsList}
            setOthers={setOthers}
            logAudit={logAudit}
            isFundAdminUnlocked={Boolean(isAdminView && isFundAdminUnlocked)}
            setIsFundAdminUnlocked={setIsFundAdminUnlocked}
            setAuthorizedTabs={setAuthorizedTabs}
            passwords={passwords}
            isAdminView={isAdminView}
          />
        )}

        {/* Tab Contents: Expenses log registers */}
        {!pendingTabChange && activeTab === 'expenses' && (
          <ExpensesRegister
            fund={fund}
            expenses={currentExpenses}
            monthsList={monthsList}
            setExpenses={setExpenses}
            logAudit={logAudit}
            isFundAdminUnlocked={Boolean(isAdminView && isFundAdminUnlocked)}
            setIsFundAdminUnlocked={setIsFundAdminUnlocked}
            setAuthorizedTabs={setAuthorizedTabs}
            passwords={passwords}
            isAdminView={isAdminView}
          />
        )}

        {/* Tab Contents: Commitments log registers */}
        {!pendingTabChange && activeTab === 'commitments' && (
          <CommitmentsRegister
            fund={fund}
            commitments={commitments.filter(c => c.fundId === fund.id)}
            setCommitments={setCommitments}
            logAudit={logAudit}
            isFundAdminUnlocked={Boolean(isAdminView && isFundAdminUnlocked)}
            isAdminView={isAdminView}
          />
        )}

        {/* Shop Rents, Zakat, and Bazm Custom Event tabs removed */}

      </div>

      {/* CASH RECEIPT PRINTABLE VOUCHER MODAL */}
      {selectedReceipt && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-gradient-to-b from-[#0b1d19] to-[#040e0b] border-2 border-emerald-500/60 p-8 rounded-2xl shadow-2xl relative animate-fade-in text-white print:p-0 print:border-0 print:bg-white print:text-black font-sans overflow-hidden">

            {/* Embedded Authenticity watermark seal for print/web */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03] print:opacity-[0.04] flex items-center justify-center z-0 select-none">
              <svg className="w-96 h-96 text-emerald-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 12h3v8h14v-8h3L12 2zm0 4.25c1.52.01 2.75 1.24 2.75 2.75 0 1.95-2.75 5.25-2.75 5.25S9.25 10.95 9.25 9c0-1.51 1.23-2.74 2.75-2.75z"/>
              </svg>
            </div>

            {/* Verification Seal element */}
            <div className="absolute right-8 top-32 opacity-15 print:opacity-30 pointer-events-none z-10 select-none transform rotate-12 flex flex-col items-center justify-center border-4 border-double border-emerald-400 text-emerald-400 p-3 rounded-full w-28 h-28 text-center bg-[#091814]/50 print:bg-white print:text-black print:border-black">
              <span className="text-[7px] font-heading font-black tracking-tighter uppercase leading-none">AL-HABIB NOORANI</span>
              <span className="text-[12px] font-serif font-extrabold my-0.5">VERIFIED</span>
              <span className="text-[8px] font-mono tracking-tighter">Ameen Dastakhat</span>
            </div>

            {/* Print Friendly style tags */}
             <style dangerouslySetInnerHTML={{__html: `
              @media print {
                body * {
                  visibility: hidden;
                }
                .print-receipt-area, .print-receipt-area *, .print-report-area, .print-report-area * {
                  visibility: visible;
                }
                .print-receipt-area {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  color: #000 !important;
                  background: #fff !important;
                  box-shadow: none !important;
                  border: 1px solid #ccc !important;
                  padding: 24px !important;
                  border-radius: 8px !important;
                }
                .print-report-area {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: 100%;
                  color: #000 !important;
                  background: #fff !important;
                  box-shadow: none !important;
                  border: none !important;
                  padding: 0 !important;
                }
                .no-print {
                  display: none !important;
                }
                .bg-print-transparent {
                  background: transparent !important;
                  border-color: #333 !important;
                }
              }
            `}} />

            <div className="print-receipt-area space-y-6 relative z-10">

              {/* Receipt Head Section with Islamic Crescent Crest */}
              <div className="border-b-2 border-emerald-500/60 pb-4 flex items-center justify-between gap-4 print:border-black">
                <div className="flex items-center gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-heading font-extrabold text-white print:text-black tracking-wide uppercase flex items-center gap-1">
                      Masjid Al-Habib Noorani Community Trust
                    </h2>
                    <p className="text-[10px] text-emerald-400 print:text-black font-mono uppercase tracking-wider">
                      Wah Cantt, Punjab, Pakistan â€¢ Registered Trust
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-0.5 font-sans print:text-gray-600 font-medium">
                      Official Cash Receipt Slip â€¢ Sarkari Tasdeeq Shuda Raseed
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[9px] text-zinc-400 block mt-1.5 font-mono print:text-gray-600 bg-black/30 print:bg-transparent py-0.5 px-2 rounded">
                    Date: {formatDateStr(selectedReceipt.paymentDate)}
                  </span>
                </div>
              </div>

              {/* Receipt Body Items Grid */}
              <div className="space-y-4 text-xs">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Contributor Card */}
                  <div className="bg-emerald-950/20 print:bg-gray-50 p-4 rounded-xl border border-emerald-500/20 print:border-gray-200">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[9px] text-emerald-400 print:text-gray-700 font-extrabold uppercase tracking-widest block">Received From / Mausool Kuninda:</span>
                    </div>
                    <span className="text-sm font-bold text-white print:text-black block">{selectedReceipt.memberName}</span>
                    <div className="text-[10px] text-zinc-400 mt-1 font-mono flex items-center gap-2">
                      <span className="print:text-gray-700">Phone:</span>
                      <span className="text-white print:text-black font-bold">{selectedReceipt.memberPhone || 'None Provided'}</span>
                    </div>
                  </div>

                  {/* Fund Allocation Card */}
                  <div className="bg-emerald-950/20 print:bg-gray-50 p-4 rounded-xl border border-emerald-500/20 print:border-gray-200">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[9px] text-emerald-400 print:text-gray-700 font-extrabold uppercase tracking-widest block">Fund Allocation / Khata:</span>
                      <span className="text-[9px] bg-emerald-500/20 text-emerald-300 px-1.5 rounded print:text-black print:bg-gray-200 font-semibold font-mono uppercase">{fund.type} Ledger</span>
                    </div>
                    <span className="text-sm font-bold text-white print:text-black block truncate">{selectedReceipt.fundName}</span>
                    <div className="text-[10px] text-zinc-400 mt-1 font-mono flex items-center justify-between">
                      <span>Purpose / Babat: <strong className="text-white print:text-black font-bold uppercase">{selectedReceipt.monthKey}</strong></span>
                      <span className="text-[9px] text-zinc-500 italic">Audited safe</span>
                    </div>
                  </div>
                </div>

                {/* Amount details card */}
                <div className="bg-gradient-to-r from-emerald-950/30 to-emerald-900/10 print:from-gray-100 print:to-gray-100 p-5 rounded-xl border border-emerald-500/40 text-center relative overflow-hidden print:border-black">
                  <span className="text-[9px] text-emerald-400 print:text-gray-700 uppercase tracking-widest block mb-1.5 font-bold">Total Cash Inlaid / Kul Mausool Shuda Raqam:</span>

                  <div className="text-3xl font-mono text-[#0AEAA2] print:text-black font-black flex items-center justify-center gap-1 select-all">
                    {selectedReceipt.amount.toLocaleString()} <span className="text-sm font-sans font-extrabold text-white print:text-black">Rs (Rupya)</span>
                  </div>

                  <div className="text-[10px] font-semibold text-emerald-300 print:text-gray-700 italic mt-2.5 bg-black/40 print:bg-transparent py-1 px-3 rounded inline-block">
                    Words: <span className="font-bold tracking-wide uppercase text-white print:text-black">{NumberToWords(selectedReceipt.amount)} Rupees Only</span>
                  </div>
                </div>
              </div>

              {/* Secure barcode authenticity visual representation */}
              <div className="p-2.5 bg-black/40 print:bg-gray-50 rounded-lg flex items-center justify-between border border-emerald-500/10">
                {/* Visual Barcode bars */}
                <div className="token-barcode select-none pr-1 tracking-tighter text-zinc-400 font-mono text-[10px] font-bold block print:text-black" title="System digital barcode">
                  ||||| | |||| ||| ||| |||| | ||||| | || | ||| |||| |
                </div>
              </div>

              {/* Verification Legalese and Ameen Signatures */}
              <div className="border-t border-dashed border-emerald-500/45 pt-4 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] print:border-black">
                <div className="text-center sm:text-left">
                  <p className="font-bold text-[#0AEAA2] print:text-black flex items-center justify-center sm:justify-start gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-[#0AEAA2]" /> Digitally Authenticated Ledger Transaction
                  </p>
                  <p className="text-zinc-500 mt-0.5 font-mono print:text-gray-600">
                    System Timestamp: {formatDateTimeStr(new Date())} â€¢ Wah Cantt Area
                  </p>
                </div>
                <div className="text-center w-40 border-t border-zinc-700/60 pt-2 print:border-black/50 h-16 flex flex-col justify-end mt-2 shrink-0">
                  <span className="text-[8px] text-emerald-400 print:text-black font-semibold uppercase tracking-wider block">Dastakhat-e-Ameen / Trustee</span>
                  <span className="text-[9px] text-zinc-400 font-button tracking-wider block print:text-gray-700">Ameen Signature Stamp</span>
                </div>
              </div>
            </div>

            {/* Print action buttons bar */}
            <div className="mt-8 flex flex-col sm:flex-row gap-3 no-print relative z-25">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="sm:w-1/3 py-2.5 rounded-xl border border-emerald-500/30 text-center text-xs font-button uppercase tracking-wider text-zinc-300 hover:text-white hover:bg-emerald-950/35 transition-all cursor-pointer"
              >
                Close (Band Karen)
              </button>
              <button
                type="button"
                onClick={() => handlePrintReceiptDirect(selectedReceipt)}
                className="sm:w-1/3 py-2.5 rounded-xl border border-emerald-500/50 bg-emerald-950/40 hover:bg-emerald-900/50 text-center text-xs font-button uppercase tracking-wider text-emerald-300 hover:text-white flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print (Print Karen)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadReceiptHtml(selectedReceipt)}
                className="sm:w-1/3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-center text-xs font-button uppercase tracking-wider text-white font-extrabold flex items-center justify-center gap-2 shadow-xl hover:shadow-emerald-950/40 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4" /> Download 1-Click
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION DOCK (Thumb-Friendly, Fixed Bottom) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#091b17]/95 backdrop-blur-md border-t border-emerald-500/30 py-2 px-3 shadow-2xl flex items-center justify-around text-[10px] select-none font-sans">
        <button
          onClick={() => requestTabChange('landing')}
          className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'landing' ? 'text-emerald-400 font-bold bg-emerald-950/60' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          onClick={() => requestTabChange('fixed')}
          className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'fixed' ? 'text-amber-400 font-bold bg-amber-950/60' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Monthly</span>
        </button>

        <button
          onClick={() => requestTabChange('other')}
          className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'other' ? 'text-blue-400 font-bold bg-blue-950/60' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Other</span>
        </button>

        <button
          onClick={() => requestTabChange('expenses')}
          className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'expenses' ? 'text-rose-400 font-bold bg-rose-950/60' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Expenses</span>
        </button>

        <button
          onClick={() => requestTabChange('portfolio')}
          className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'portfolio' ? 'text-emerald-300 font-bold bg-emerald-950/60' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>Summary</span>
        </button>
      </div>

    </div>
  );
}

// ----------------------------------------------------
// NUMBER TO WORDS CONVERSION UTILITY
// ----------------------------------------------------
function NumberToWords(num: number): string {
  const a = ['', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ', 'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  if (num === 0) return 'Zero';

  let str = '';

  if (num >= 10000000) {
    str += NumberToWords(Math.floor(num / 10000000)) + ' Crore ';
    num %= 10000000;
  }
  if (num >= 100000) {
    str += NumberToWords(Math.floor(num / 100000)) + ' Lakh ';
    num %= 100000;
  }
  if (num >= 1000) {
    str += NumberToWords(Math.floor(num / 1000)) + ' Thousand ';
    num %= 1000;
  }
  if (num >= 100) {
    str += NumberToWords(Math.floor(num / 100)) + ' Hundred ';
    num %= 100;
  }
  if (num > 0) {
    if (num < 20) {
      str += a[num];
    } else {
      str += b[Math.floor(num / 10)];
      if (num % 10) str += '-' + a[num % 10].trim();
    }
  }
  return str.trim();
}

// ----------------------------------------------------
// STANDALONE HIGH-FIDELITY PRINT REPORT ENGINES (POPUP WINDOW SYSTEM)
// ----------------------------------------------------
export const printMemberStatement = (
  member: FundMember,
  memberTrans: FundMemberTransaction[],
  months: string[],
  fundName: string,
  fund?: FundModule
) => {
  const orgInfo = getFundOrgInfo(fund || { name: fundName });
  const paidSum = memberTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
  const balance = member.requiredAmount - paidSum;
  const generatedDate = formatDateTimeStr(new Date());

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
    return;
  }

  const contentHtml = `
  <div style="border-bottom: 4px double #000000; padding-bottom: 12px; margin-bottom: 20px; text-align: center;">
    <h2 style="font-size: 18px; font-weight: 800; color: #000000; margin: 0; letter-spacing: 1px; text-transform: uppercase;">${orgInfo.orgName}</h2>
    <h3 style="font-size: 11px; font-weight: 700; color: #000000; margin: 4px 0 0; letter-spacing: 0.5px; text-transform: uppercase;">${orgInfo.individualStatementTitle} â€” ${fundName.toUpperCase()}</h3>
    <div style="font-size: 8.5px; font-family: monospace; color: #000000; margin-top: 6px;">
      Report Generated: ${generatedDate}
    </div>
  </div>

  <div style="display: grid; grid-template-columns: 1.5fr 1fr; gap: 16px; margin-bottom: 20px;" class="no-break">
    <div style="border: 1px solid #000000; border-radius: 4px; padding: 12px; background-color: #f3f4f6;" class="info-card">
      <p style="font-size: 9px; font-weight: 800; text-transform: uppercase; color: #000000; margin: 0 0 6px;">
        Contributor Details / Ù…Ù…Ø¨Ø± Ú©ÛŒ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª
      </p>
      <p style="font-size: 15px; font-weight: 800; color: #000000; margin: 0 0 4px;">${member.name}</p>
      <p style="color: #000000; margin: 2px 0;">ðŸ“ž Phone: <strong>${member.phone || 'Not Provided / Ø¯Ø±Ø¬ Ù†ÛÛŒÚº'}</strong></p>
      <p style="color: #000000; margin: 2px 0;">ðŸ“‚ Registry Category: <strong>${fundName}</strong></p>
    </div>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;" class="summary-stats">
      <div style="border: 1px solid #000000; border-radius: 4px; background: #ffffff; padding: 8px; text-align: center;">
        <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; margin-bottom: 2px; font-weight: bold;">Annual Goal (ÛØ¯Ù)</span>
        <span style="font-family: monospace; font-size: 13px; font-weight: 700; color: #000000;">${member.requiredAmount.toLocaleString()} Rs</span>
      </div>
      <div style="border: 1px solid #000000; border-radius: 4px; background: #ffffff; padding: 8px; text-align: center;">
        <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; margin-bottom: 2px; font-weight: bold;">Paid Total (Ù…ÙˆØµÙˆÙ„)</span>
        <span style="font-family: monospace; font-size: 13px; font-weight: 700; color: #000000;">${paidSum.toLocaleString()} Rs</span>
      </div>
      <div style="grid-column: span 2; background-color: #f3f4f6; border: 1px solid #000000; border-radius: 4px; padding: 8px; text-align: center;">
        <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; margin-bottom: 2px; font-weight: 800;">Remaining Balance Dues (Ø¨Ù‚Ø§ÛŒØ§ ÙˆØ§Ø¬Ø¨ Ø§Ù„Ø§Ø¯Ø§ Ø±Ù‚Ù…)</span>
        <span style="font-family: monospace; font-size: 14px; font-weight: 900; color: #000000;">${balance.toLocaleString()} Rs</span>
      </div>
    </div>
  </div>

  ${(member.remainingPrevious > 0 || member.paidPrevious > 0) ? `
  <div style="margin-bottom: 20px; padding: 10px 12px; background-color: #f3f4f6; border: 1px solid #000000; border-radius: 4px;" class="no-break">
    <p style="font-size: 9px; font-weight: 800; text-transform: uppercase; color: #000000; margin: 0 0 4px;">Opening Previous Balance Summary / Ù¾Ú†Ú¾Ù„Ø§ Ø¨Ù‚Ø§ÛŒØ§ Ø¬Ø§Øª</p>
    <div style="display: grid; grid-template-columns: repeat(3, 1fr); text-align: center; font-size: 11px;">
      <div>
        <span style="color: #000000; font-size: 8px; text-transform: uppercase; display: block; font-weight: bold;">Dues Remaining</span>
        <strong>${member.remainingPrevious.toLocaleString()} Rs</strong>
      </div>
      <div>
        <span style="color: #000000; font-size: 8px; text-transform: uppercase; display: block; font-weight: bold;">Amount Paid</span>
        <strong>${member.paidPrevious.toLocaleString()} Rs</strong>
      </div>
      <div>
        <span style="color: #000000; font-size: 8px; text-transform: uppercase; display: block; font-weight: bold;">Payment Date</span>
        <span style="font-family: monospace;">${formatDateStr(member.paidPreviousDate) || 'â€”'}</span>
      </div>
    </div>
  </div>
  ` : ''}

  <div style="font-size: 12px; font-weight: 700; color: #000000; margin: 16px 0 6px; border-bottom: 1px solid #000000; padding-bottom: 4px; text-transform: uppercase;">Combined Monthly Contribution Ledger â€” 12 Months Registry</div>
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11px;">
    <thead>
      <tr>
        <th style="width: 5%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Sr</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Month Index / Ù…Ø§ÛØ§Ù†Û Ù‚Ø³Ø·</th>
        <th style="text-align: center; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000;">Amount Paid (Rs)</th>
        <th style="text-align: right; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000;">Payment Date</th>
      </tr>
    </thead>
    <tbody>
      ${months.map((month, idx) => {
        const trans = memberTrans.find(t => t.monthKey === month);
        const amt = trans ? trans.amount : 0;
        const dateStr = trans ? formatDateStr(trans.paymentDate) : 'â€”';
        return `
          <tr>
            <td style="color: #000000; font-weight: bold; border: 1px solid #000000; padding: 6px 12px;">${(idx+1).toString().padStart(2, '0')}</td>
            <td style="font-weight: 700; border: 1px solid #000000; padding: 6px 12px; color: #000000;">${month}</td>
            <td style="text-align: center; font-weight: bold; color: #000000; border: 1px solid #000000; padding: 6px 12px;">
              ${amt > 0 ? `${amt.toLocaleString()} Rs` : 'â€”'}
            </td>
            <td style="text-align: right; font-family: monospace; color: #000000; border: 1px solid #000000; padding: 6px 12px;">${dateStr}</td>
          </tr>
        `;
      }).join('')}
    </tbody>
  </table>`;

  const reportHtml = createPrintReportHtml({
    title: `${member.name.replace(/\s+/g, '_')}_Individual_Statement_A4`,
    orientation: 'portrait',
    contentHtml
  });

  printWindow.document.open();
  printWindow.document.write(reportHtml);
  printWindow.document.close();
};

export const printGeneralRegistryReport = (
  orderedMembers: FundMember[],
  allFundMembers: FundMember[],
  transactions: FundMemberTransaction[],
  months: string[],
  fund: FundModule,
  filterLabel?: string,
  activeMonthFilter?: string
) => {
  const orgInfo = getFundOrgInfo(fund);
  const generatedDate = formatDateTimeStr(new Date());
  const isProject = fund.type === 'project';
  const totalGoal = orderedMembers.reduce((sum, m) => sum + m.requiredAmount, 0);

  const displayMonths = activeMonthFilter ? [activeMonthFilter] : months;

  // Calculate dynamic totals across filtered members
  let totalPaid = 0;
  orderedMembers.forEach(m => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    if (activeMonthFilter) {
      totalPaid += mTrans.filter(t => t.monthKey === activeMonthFilter).reduce((s, x) => s + x.amount, 0);
    } else {
      totalPaid += mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
    }
  });
  const totalOutstanding = totalGoal - totalPaid;

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
    return;
  }

  const contentHtml = `
  <div style="padding-bottom: 8px; margin-bottom: 12px; text-align: center; border-bottom: 3px double #000000;">
    <h2 style="font-size: 16px; font-weight: 800; color: #000000; margin: 0; text-transform: uppercase;">${orgInfo.orgName}</h2>
    <h3 style="font-size: 10px; font-weight: 700; color: #000000; margin: 2px 0 0; text-transform: uppercase;">${orgInfo.generalLedgerTitle} â€” ${fund.name.toUpperCase()}</h3>
    <div style="font-size: 8px; font-family: monospace; color: #000000; margin-top: 4px;">
      Report Generated: ${generatedDate} | Total ${orderedMembers.length} contributors listed
      ${filterLabel && filterLabel !== 'None' && filterLabel !== 'All Members' ? `<br><span style="font-size: 9.5px; font-weight: 800; background: #ffffff; border: 1.5px solid #000000; padding: 3px 8px; border-radius: 4px; display: inline-block; margin-top: 5px; text-transform: uppercase;">ðŸ” Active Filter: ${filterLabel}</span>` : ''}
    </div>
  </div>

  <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px;" class="no-break">
    <div style="border: 1px solid #000000; background-color: #f3f4f6; padding: 6px; border-radius: 4px; text-align: center;">
      <span style="font-size: 8px; text-transform: uppercase; color: #374151; display: block; font-weight: bold;">Filtered Contributors</span>
      <strong style="font-size: 11px; font-family: monospace; color: #000000;">${orderedMembers.length} Members</strong>
    </div>
    <div style="border: 1px solid #000000; background-color: #f3f4f6; padding: 6px; border-radius: 4px; text-align: center;">
      <span style="font-size: 8px; text-transform: uppercase; color: #374151; display: block; font-weight: bold;">Combined Goal</span>
      <strong style="font-size: 11px; font-family: monospace; color: #000000;">${totalGoal.toLocaleString()} Rs</strong>
    </div>
    <div style="border: 1px solid #000000; background-color: #f3f4f6; padding: 6px; border-radius: 4px; text-align: center;">
      <span style="font-size: 8px; text-transform: uppercase; color: #374151; display: block; font-weight: bold;">Achieved Total</span>
      <strong style="font-size: 11px; font-family: monospace; color: #000000;">${totalPaid.toLocaleString()} Rs</strong>
    </div>
    <div style="border: 1px solid #000000; background-color: #f3f4f6; padding: 6px; border-radius: 4px; text-align: center;">
      <span style="font-size: 8px; text-transform: uppercase; color: #374151; display: block; font-weight: bold;">Dues Outstanding</span>
      <strong style="font-size: 11px; font-family: monospace; color: #000000; font-weight: 900;">${totalOutstanding.toLocaleString()} Rs</strong>
    </div>
  </div>

  <table style="width: 100%; border-collapse: collapse; font-size: 8.5px; font-family: monospace;">
    <thead>
      <tr>
        <th style="width: 3%; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; padding: 4px 2px; text-align: center;">Sr</th>
        <th style="text-align: left; padding-left: 4px; width: 18%; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000;">Name of Contributor</th>
        ${!isProject && !activeMonthFilter ? '<th style="width: 5%; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; text-align: center;">Prev Due</th>' : ''}
        ${displayMonths.map(m => `<th style="background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; padding: 4px 2px; text-align: center;">${getShortMonthName(m)}</th>`).join('')}
        <th style="width: 7%; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; text-align: center;">Required</th>
        <th style="width: 7%; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; text-align: center;">Paid</th>
        <th style="width: 7%; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; text-align: center;">Balance</th>
      </tr>
    </thead>
    <tbody>
      ${orderedMembers.map((m) => {
        const naturalSNo = allFundMembers.findIndex(x => x.id === m.id) + 1;
        const mTrans = transactions.filter(t => t.memberId === m.id);
        let paid = 0;
        if (activeMonthFilter) {
          paid = mTrans.filter(t => t.monthKey === activeMonthFilter).reduce((s, x) => s + x.amount, 0);
        } else {
          paid = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
        }
        const outstanding = m.requiredAmount - paid;

        return `
          <tr>
            <td style="color: #000000; font-weight: bold; border: 1px solid #000000; padding: 3px 2px; text-align: center;">${naturalSNo}</td>
            <td style="text-align: left; font-family: sans-serif; font-weight: 700; padding-left: 4px; border: 1px solid #000000; color: #000000;">${m.name}</td>
            ${!isProject && !activeMonthFilter ? `<td style="border: 1px solid #000000; text-align: center; font-size: 8px;">${m.remainingPrevious > 0 ? `${m.remainingPrevious.toLocaleString()}` : 'â€”'}</td>` : ''}
            ${displayMonths.map(month => {
              const txList = mTrans.filter(t => t.monthKey === month);
              const mSum = txList.reduce((sum, item) => sum + item.amount, 0);
              return `<td style="border: 1px solid #000000; text-align: center; font-size: 8px;">${mSum > 0 ? `${mSum.toLocaleString()}` : 'â€”'}</td>`;
            }).join('')}
            <td style="font-weight: bold; background-color: #f9fafb; border: 1px solid #000000; text-align: center;">${m.requiredAmount.toLocaleString()}</td>
            <td style="font-weight: bold; background-color: #f9fafb; border: 1px solid #000000; text-align: center;">${paid > 0 ? paid.toLocaleString() : 'â€”'}</td>
            <td style="font-weight: bold; background-color: #f9fafb; border: 1px solid #000000; text-align: center;">
              ${outstanding > 0 ? outstanding.toLocaleString() : 'CLEAR'}
            </td>
          </tr>
        `;
      }).join('')}
      <tr style="background-color: #e5e7eb; font-weight: 800;">
        <td colspan="2" style="text-align: left; padding-left: 4px; border: 1px solid #000000;">GRAND TOTAL</td>
        ${!isProject ? `<td style="border: 1px solid #000000; text-align: center;">${orderedMembers.reduce((sum, m) => sum + m.remainingPrevious, 0).toLocaleString()}</td>` : ''}
        ${months.map(month => {
          const sum = orderedMembers.reduce((acc, m) => {
            const txList = transactions.filter(t => t.memberId === m.id && t.monthKey === month);
            const mSum = txList.reduce((sum, item) => sum + item.amount, 0);
            return acc + mSum;
          }, 0);
          return `<td style="border: 1px solid #000000; text-align: center;">${sum > 0 ? sum.toLocaleString() : 'â€”'}</td>`;
        }).join('')}
        <td style="border: 1px solid #000000; text-align: center;">${totalGoal.toLocaleString()}</td>
        <td style="border: 1px solid #000000; text-align: center;">${totalPaid.toLocaleString()}</td>
        <td style="border: 1px solid #000000; text-align: center;">${totalOutstanding.toLocaleString()}</td>
      </tr>
    </tbody>
  </table>`;

  const reportHtml = createPrintReportHtml({
    title: `General_Registry_Ledger_${fund.name}_A4`,
    orientation: 'landscape',
    contentHtml
  });

  printWindow.document.open();
  printWindow.document.write(reportHtml);
  printWindow.document.close();
};

export const printExpensesStatement = (
  filteredExpenses: Expense[],
  filterLabel: string,
  fund?: FundModule
) => {
  const orgInfo = getFundOrgInfo(fund);
  const generatedDate = formatDateTimeStr(new Date());
  const totalAmount = filteredExpenses.reduce((sum, item) => sum + item.amount, 0);

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
    return;
  }

  const contentHtml = `
  <div style="border-bottom: 4px double #000000; padding-bottom: 12px; margin-bottom: 20px; text-align: center;">
    <h1 style="font-size: 18px; font-weight: 800; color: #000000; margin: 0; letter-spacing: 1px; text-transform: uppercase;">${orgInfo.orgName}</h1>
    <h2 style="font-size: 11px; font-weight: 700; color: #000000; margin: 4px 0 0; letter-spacing: 0.5px; text-transform: uppercase;">${orgInfo.expensesReportTitle}</h2>
    <div style="font-size: 8.5px; font-family: monospace; color: #000000; margin-top: 6px;">
      Report Generated: ${generatedDate}
      ${filterLabel && filterLabel !== 'None' ? `<div style="background-color: #ffffff; border: 1.5px solid #000000; padding: 4px 10px; border-radius: 4px; font-size: 11px; color: #000000; font-weight: 800; margin-top: 8px; display: inline-block; text-transform: uppercase; letter-spacing: 0.5px;">ðŸ” Filter Applied: ${filterLabel}</div>` : ''}
    </div>
  </div>

  <div style="border: 1px solid #000000; border-radius: 4px; padding: 12px; background-color: #f3f4f6; margin-bottom: 20px; display: grid; grid-template-columns: repeat(3, 1fr); text-align: center;" class="no-break">
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">Total Printed Expenses</span>
      <strong style="font-size: 13px; font-family: monospace; color: #000000;">${totalAmount.toLocaleString()} Rs</strong>
    </div>
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">Total Voucher Invoices</span>
      <strong style="font-size: 13px; font-family: monospace; color: #000000;">${filteredExpenses.length} Records</strong>
    </div>
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">System Status</span>
      <strong style="color: #000000; text-transform: uppercase; font-size: 11px;">DIGITALLY VERIFIED</strong>
    </div>
  </div>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11px;">
    <thead>
      <tr>
        <th style="width: 5%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Sr</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Expense Head / ØªÙØµÛŒÙ„Ù Ø§Ø®Ø±Ø§Ø¬Ø§Øª</th>
        <th style="text-align: center; width: 15%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000;">Date</th>
        <th style="text-align: right; width: 20%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000;">Price (Rs)</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">In-depth Description / Details</th>
      </tr>
    </thead>
    <tbody>
      ${filteredExpenses.map((expense, idx) => `
        <tr>
          <td style="color: #000000; font-weight: bold; border: 1px solid #000000; padding: 6px 12px;">${idx + 1}</td>
          <td style="font-weight: 700; color: #000000; border: 1px solid #000000; padding: 6px 12px;">${expense.name}</td>
          <td style="text-align: center; font-family: monospace; color: #000000; border: 1px solid #000000; padding: 6px 12px;">${formatDateStr(expense.date)}</td>
          <td style="text-align: right; font-weight: bold; font-family: monospace; color: #000000; border: 1px solid #000000; padding: 6px 12px;">
            ${expense.amount.toLocaleString()} Rs
          </td>
          <td style="color: #000000; border: 1px solid #000000; padding: 6px 12px;">${expense.details || 'â€”'}</td>
        </tr>
      `).join('')}
      <tr style="background-color: #e5e7eb; font-weight: bold;">
        <td colspan="3" style="font-weight: 800; border: 1px solid #000000; padding: 6px 12px;">GRAND TOTAL (Ú©Ù„ Ø§Ø®Ø±Ø§Ø¬Ø§Øª)</td>
        <td style="text-align: right; font-weight: 900; font-family: monospace; color: #000000; font-size: 12px; border: 1px solid #000000; padding: 6px 12px;">
          ${totalAmount.toLocaleString()} Rs
        </td>
        <td style="border: 1px solid #000000; padding: 6px 12px;"></td>
      </tr>
    </tbody>
  </table>`;

  const reportHtml = createPrintReportHtml({
    title: `${orgInfo.orgName.replace(/\s+/g, '_')}_Expenses_Report_A4`,
    orientation: 'portrait',
    contentHtml
  });

  printWindow.document.open();
  printWindow.document.write(reportHtml);
  printWindow.document.close();
};

export const printOtherDonationSourceStatement = (
  sourceName: string,
  entries: OtherFundEntry[],
  fund?: FundModule
) => {
  const orgInfo = getFundOrgInfo(fund);
  const generatedDate = formatDateTimeStr(new Date());
  const totalAmount = entries.reduce((sum, item) => sum + item.amount, 0);

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
    return;
  }

  const contentHtml = `
  <div style="border-bottom: 4px double #000000; padding-bottom: 12px; margin-bottom: 20px; text-align: center;">
    <h1 style="font-size: 18px; font-weight: 800; color: #000000; margin: 0; letter-spacing: 1px; text-transform: uppercase;">${orgInfo.orgName}</h1>
    <h2 style="font-size: 11px; font-weight: 700; color: #000000; margin: 4px 0 0; letter-spacing: 0.5px; text-transform: uppercase;">${orgInfo.othersTitle} - INDIVIDUAL REPORT</h2>
    <div style="font-size: 8.5px; font-family: monospace; color: #000000; margin-top: 6px;">
      Report Generated: ${generatedDate}
      <div style="background-color: #ffffff; border: 1.5px solid #000000; padding: 4px 10px; border-radius: 4px; font-size: 12px; color: #000000; font-weight: 800; margin-top: 8px; display: inline-block; text-transform: uppercase; letter-spacing: 0.5px;">ðŸ‘¤ Contributor: ${sourceName}</div>
    </div>
  </div>

  <div style="border: 1px solid #000000; border-radius: 4px; padding: 12px; background-color: #f3f4f6; margin-bottom: 20px; display: grid; grid-template-columns: repeat(3, 1fr); text-align: center;" class="no-break">
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">Total Collections</span>
      <strong style="font-size: 13px; font-family: monospace; color: #000000;">${totalAmount.toLocaleString()} Rs</strong>
    </div>
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">Total Entries count</span>
      <strong style="font-size: 13px; font-family: monospace; color: #000000;">${entries.length} Records</strong>
    </div>
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">System Status</span>
      <strong style="color: #000000; text-transform: uppercase; font-size: 11px;">DIGITALLY VERIFIED</strong>
    </div>
  </div>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11px;">
    <thead>
      <tr>
        <th style="width: 5%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Sr</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Period / Category</th>
        <th style="text-align: center; width: 15%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000;">Date</th>
        <th style="text-align: right; width: 20%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000;">Amount Paid (Rs)</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Reference Notes</th>
      </tr>
    </thead>
    <tbody>
      ${entries.map((item, idx) => `
        <tr>
          <td style="color: #000000; font-weight: bold; border: 1px solid #000000; padding: 6px 12px;">${idx + 1}</td>
          <td style="font-weight: 700; color: #000000; border: 1px solid #000000; padding: 6px 12px;">${item.monthKey || 'Additional Time Donation'}</td>
          <td style="text-align: center; font-family: monospace; color: #000000; border: 1px solid #000000; padding: 6px 12px;">${formatDateStr(item.date)}</td>
          <td style="text-align: right; font-weight: bold; font-family: monospace; color: #000000; border: 1px solid #000000; padding: 6px 12px;">
            ${item.amount.toLocaleString()} Rs
          </td>
          <td style="color: #000000; border: 1px solid #000000; padding: 6px 12px;">${item.details || 'â€”'}</td>
        </tr>
      `).join('')}
      <tr style="background-color: #e5e7eb; font-weight: bold;">
        <td colspan="3" style="font-weight: 800; border: 1px solid #000000; padding: 6px 12px;">TOTAL CONTRIBUTIONS</td>
        <td style="text-align: right; font-weight: 900; font-family: monospace; color: #000000; font-size: 12px; border: 1px solid #000000; padding: 6px 12px;">
          ${totalAmount.toLocaleString()} Rs
        </td>
        <td style="border: 1px solid #000000; padding: 6px 12px;"></td>
      </tr>
    </tbody>
  </table>`;

  const reportHtml = createPrintReportHtml({
    title: `${orgInfo.orgName.replace(/\s+/g, '_')}_Individual_Other_Donation_Report_A4`,
    orientation: 'portrait',
    contentHtml
  });

  printWindow.document.open();
  printWindow.document.write(reportHtml);
  printWindow.document.close();
};

export const printOtherDonationsStatement = (
  groupedSources: { source: string; sourceId: string; totalAmount: number; entries: OtherFundEntry[] }[],
  filterLabel: string,
  fund?: FundModule
) => {
  const orgInfo = getFundOrgInfo(fund);
  const generatedDate = formatDateTimeStr(new Date());

  const totalAmount = groupedSources.reduce((sum, g) => sum + g.totalAmount, 0);
  const totalEntriesCount = groupedSources.reduce((sum, g) => sum + g.entries.length, 0);

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
    return;
  }

  const contentHtml = `
  <div style="border-bottom: 4px double #000000; padding-bottom: 12px; margin-bottom: 20px; text-align: center;">
    <h1 style="font-size: 18px; font-weight: 800; color: #000000; margin: 0; letter-spacing: 1px; text-transform: uppercase;">${orgInfo.orgName}</h1>
    <h2 style="font-size: 11px; font-weight: 700; color: #000000; margin: 4px 0 0; letter-spacing: 0.5px; text-transform: uppercase;">${orgInfo.othersTitle}</h2>
    <div style="font-size: 8.5px; font-family: monospace; color: #000000; margin-top: 6px;">
      Report Generated: ${generatedDate}
      ${filterLabel && filterLabel !== 'None' ? `<div style="background-color: #ffffff; border: 1.5px solid #000000; padding: 4px 10px; border-radius: 4px; font-size: 11px; color: #000000; font-weight: 800; margin-top: 8px; display: inline-block; text-transform: uppercase; letter-spacing: 0.5px;">ðŸ” Filter Applied: ${filterLabel}</div>` : ''}
    </div>
  </div>

  <div style="border: 1px solid #000000; border-radius: 4px; padding: 12px; background-color: #f3f4f6; margin-bottom: 20px; display: grid; grid-template-columns: repeat(3, 1fr); text-align: center;" class="no-break">
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">Total Collections</span>
      <strong style="font-size: 13px; font-family: monospace; color: #000000;">${totalAmount.toLocaleString()} Rs</strong>
    </div>
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">Total Entries count</span>
      <strong style="font-size: 13px; font-family: monospace; color: #000000;">${totalEntriesCount} Records</strong>
    </div>
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">System Status</span>
      <strong style="color: #000000; text-transform: uppercase; font-size: 11px;">DIGITALLY VERIFIED</strong>
    </div>
  </div>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11px;">
    <thead>
      <tr>
        <th style="width: 5%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Sr</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Source Head Name / ØªÙØµÛŒÙ„Ù Ø¢Ù…Ø¯Ù†ÛŒ</th>
        <th style="text-align: center; width: 15%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000;">Date</th>
        <th style="text-align: right; width: 20%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000;">Amount Paid (Rs)</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 12px; border: 1px solid #000000; text-align: left;">Reference Notes</th>
      </tr>
    </thead>
    <tbody>
      ${groupedSources.map((group, groupIdx) => `
        <tr style="background-color: #f9fafb; border-bottom: 2px solid #000000;">
          <td style="color: #000000; font-weight: bold; border: 1px solid #000000; padding: 6px 12px;">${groupIdx + 1}</td>
          <td colspan="2" style="font-weight: 800; color: #000000; border: 1px solid #000000; padding: 6px 12px; font-size: 13px;">${group.source} <span style="font-weight: normal; font-size: 10px; margin-left: 8px;">(${group.entries.length} Entries)</span></td>
          <td style="text-align: right; font-weight: 900; font-family: monospace; color: #000000; border: 1px solid #000000; padding: 6px 12px; font-size: 13px;">
            ${group.totalAmount.toLocaleString()} Rs
          </td>
          <td style="color: #000000; border: 1px solid #000000; padding: 6px 12px; font-weight: bold;">Group Total</td>
        </tr>
        ${group.entries.map((item, itemIdx) => `
          <tr>
            <td style="color: #000000; border: 1px solid #000000; padding: 4px 12px; text-align: center; font-size: 9px;">${groupIdx + 1}.${itemIdx + 1}</td>
            <td style="color: #374151; border: 1px solid #000000; padding: 4px 12px; font-size: 10px; padding-left: 20px;">Entry ${itemIdx + 1}</td>
            <td style="text-align: center; font-family: monospace; color: #374151; border: 1px solid #000000; padding: 4px 12px; font-size: 10px;">${formatDateStr(item.date)}</td>
            <td style="text-align: right; font-family: monospace; color: #374151; border: 1px solid #000000; padding: 4px 12px; font-size: 10px;">
              ${item.amount.toLocaleString()} Rs
            </td>
            <td style="color: #374151; border: 1px solid #000000; padding: 4px 12px; font-size: 10px;">${item.details || 'â€”'}</td>
          </tr>
        `).join('')}
      `).join('')}
      <tr style="background-color: #e5e7eb; font-weight: bold;">
        <td colspan="3" style="font-weight: 800; border: 1px solid #000000; padding: 6px 12px;">GRAND TOTAL DONATIONS</td>
        <td style="text-align: right; font-weight: 900; font-family: monospace; color: #000000; font-size: 12px; border: 1px solid #000000; padding: 6px 12px;">
          ${totalAmount.toLocaleString()} Rs
        </td>
        <td style="border: 1px solid #000000; padding: 6px 12px;"></td>
      </tr>
    </tbody>
  </table>`;

  const reportHtml = createPrintReportHtml({
    title: `${orgInfo.orgName.replace(/\s+/g, '_')}_Other_Donations_Report_A4`,
    orientation: 'portrait',
    contentHtml
  });

  printWindow.document.open();
  printWindow.document.write(reportHtml);
  printWindow.document.close();
};

export const printCommitmentsReport = (
  commitments: Commitment[],
  fundName: string,
  filterLabel?: string,
  fund?: FundModule
) => {
  const orgInfo = getFundOrgInfo(fund || { name: fundName });
  const generatedDate = formatDateTimeStr(new Date());
  const totalAmountDue = commitments.reduce((sum, c) => sum + c.amountDue, 0);

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
    return;
  }

  const contentHtml = `
  <div style="border-bottom: 4px double #000000; padding-bottom: 12px; margin-bottom: 20px; text-align: center;">
    <h1 style="font-size: 18px; font-weight: 800; color: #000000; margin: 0; letter-spacing: 1px; text-transform: uppercase;">${orgInfo.orgName}</h1>
    <h2 style="font-size: 11px; font-weight: 700; color: #000000; margin: 4px 0 0; letter-spacing: 0.5px; text-transform: uppercase;">${orgInfo.commitmentsTitle} â€” ${fundName.toUpperCase()}</h2>
    <div style="font-size: 8.5px; font-family: monospace; color: #000000; margin-top: 6px;">
      Report Generated: ${generatedDate}
      ${filterLabel && filterLabel !== 'None' ? `<div style="background-color: #ffffff; border: 1.5px solid #000000; padding: 4px 10px; border-radius: 4px; font-size: 11px; color: #000000; font-weight: 800; margin-top: 8px; display: inline-block; text-transform: uppercase;">ðŸ” Filter Applied: ${filterLabel}</div>` : ''}
    </div>
  </div>

  <div style="border: 1px solid #000000; border-radius: 4px; padding: 12px; background-color: #f3f4f6; margin-bottom: 20px; display: grid; grid-template-columns: repeat(3, 1fr); text-align: center;" class="no-break">
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">Total Pending Dues</span>
      <strong style="font-size: 14px; font-family: monospace; color: #000000;">${totalAmountDue.toLocaleString()} Rs</strong>
    </div>
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">Total Commitments</span>
      <strong style="font-size: 14px; font-family: monospace; color: #000000;">${commitments.length} Persons</strong>
    </div>
    <div>
      <span style="font-size: 8.5px; text-transform: uppercase; color: #000000; display: block; font-weight: bold;">System Status</span>
      <strong style="color: #000000; text-transform: uppercase; font-size: 11px;">DIGITALLY VERIFIED</strong>
    </div>
  </div>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 11px;">
    <thead>
      <tr>
        <th style="width: 6%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 10px; border: 1px solid #000000; text-align: center;">Sr</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 10px; border: 1px solid #000000; text-align: left;">Person Name / Contact</th>
        <th style="text-align: right; width: 22%; background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 10px; border: 1px solid #000000;">Amount Due (Rs)</th>
        <th style="background-color: #e5e7eb; color: #000000; font-weight: 700; text-transform: uppercase; padding: 8px 10px; border: 1px solid #000000; text-align: left;">Commitment Details / Note</th>
      </tr>
    </thead>
    <tbody>
      ${commitments.map((c, idx) => `
        <tr>
          <td style="color: #000000; font-weight: bold; border: 1px solid #000000; padding: 6px 10px; text-align: center;">${idx + 1}</td>
          <td style="font-weight: 700; color: #000000; border: 1px solid #000000; padding: 6px 10px;">
            <div>${c.name}</div>
            ${c.phone ? `<div style="font-size: 9px; color: #374151; font-family: monospace;">ðŸ“ž ${c.phone}</div>` : ''}
          </td>
          <td style="text-align: right; font-weight: bold; font-family: monospace; color: #000000; border: 1px solid #000000; padding: 6px 10px;">
            ${c.amountDue.toLocaleString()} Rs
          </td>
          <td style="color: #000000; border: 1px solid #000000; padding: 6px 10px;">${c.notes || 'â€”'}</td>
        </tr>
      `).join('')}
      <tr style="background-color: #e5e7eb; font-weight: bold;">
        <td colspan="2" style="font-weight: 800; border: 1px solid #000000; padding: 6px 10px;">GRAND TOTAL PENDING</td>
        <td style="text-align: right; font-weight: 900; font-family: monospace; color: #000000; font-size: 13px; border: 1px solid #000000; padding: 6px 10px;">
          ${totalAmountDue.toLocaleString()} Rs
        </td>
        <td style="border: 1px solid #000000; padding: 6px 10px;"></td>
      </tr>
    </tbody>
  </table>`;

  const reportHtml = createPrintReportHtml({
    title: `${orgInfo.orgName.replace(/\s+/g, '_')}_Commitments_Report_A4`,
    orientation: 'portrait',
    contentHtml
  });

  printWindow.document.open();
  printWindow.document.write(reportHtml);
  printWindow.document.close();
};

export const printAnalyticalPortfolioStatement = (
  fund: FundModule,
  months: string[],
  currentMembers: FundMember[],
  transactions: FundMemberTransaction[],
  currentOthers: OtherFundEntry[],
  currentExpenses: Expense[],
  overrideMonthFilter?: { monthIndex: number | 'additional'; name: string },
  showVisuals: boolean = true
) => {
  const orgInfo = getFundOrgInfo(fund);
  const generatedDate = formatDateTimeStr(new Date());

  // Totals calculations
  let totalFixed = 0;

  if (overrideMonthFilter && overrideMonthFilter.monthIndex === 'additional') {
    totalFixed = 0;
  } else {
    const filterMonthKey = overrideMonthFilter ? months[overrideMonthFilter.monthIndex as number] : null;
    currentMembers.forEach(mem => {
      const list = transactions.filter(t => t.memberId === mem.id && t.monthKey !== 'khatm');
      list.forEach(tx => {
         if (overrideMonthFilter && filterMonthKey) {
            if (tx.monthKey === filterMonthKey || (filterMonthKey === 'After 12 Rabi-ul-Awwal' && tx.monthKey === 'Rabi-ul-Awwal')) {
               totalFixed += tx.amount;
            }
         } else if (!overrideMonthFilter) {
           totalFixed += tx.amount;
         }
      });
    });
  }

  const totalOthers = currentOthers.filter(o => {
     if (!overrideMonthFilter) return true;
     if (overrideMonthFilter.monthIndex === 'additional') {
       return !o.monthKey;
     }
     const filterMonthKey = months[overrideMonthFilter.monthIndex as number];
     return o.monthKey === filterMonthKey || (filterMonthKey === 'After 12 Rabi-ul-Awwal' && o.monthKey === 'Rabi-ul-Awwal');
  }).reduce((sum, o) => sum + o.amount, 0);

  const totalExpenses = currentExpenses.filter(e => {
     if (!overrideMonthFilter) return true;
     if (overrideMonthFilter.monthIndex === 'additional') {
       return !e.monthKey;
     }
     const filterMonthKey = months[overrideMonthFilter.monthIndex as number];
     return e.monthKey === filterMonthKey || (filterMonthKey === 'After 12 Rabi-ul-Awwal' && e.monthKey === 'Rabi-ul-Awwal');
  }).reduce((sum, e) => sum + e.amount, 0);

  const combinedIncome = totalFixed + totalOthers;
  const netReserve = combinedIncome - totalExpenses;

  // Calculate dynamic heights for printed SVG chart including Additional Time
  let maxMValue = 1000;
  const addOtherInVal = currentOthers.filter(o => !o.monthKey).reduce((sum, item) => sum + item.amount, 0);
  const addExpOutVal = currentExpenses.filter(e => !e.monthKey).reduce((sum, item) => sum + item.amount, 0);
  if (fund.type !== 'bazm') {
    if (addOtherInVal > maxMValue) maxMValue = addOtherInVal;
    if (addExpOutVal > maxMValue) maxMValue = addExpOutVal;
  }

  const monthlyData = months.map((m, idx) => {
    let fixedMIn = 0;
    currentMembers.forEach(mem => {
      const list = transactions.filter(t => t.memberId === mem.id && (t.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')));
      fixedMIn += list.reduce((sum, item) => sum + item.amount, 0);
    });

    const otherMIn = currentOthers.filter(o => o.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && o.monthKey === 'Rabi-ul-Awwal')).reduce((sum, item) => sum + item.amount, 0);
    const expMOut = currentExpenses.filter(e => e.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && e.monthKey === 'Rabi-ul-Awwal')).reduce((sum, item) => sum + item.amount, 0);

    const totalIn = fixedMIn + otherMIn;
    if (totalIn > maxMValue) maxMValue = totalIn;
    if (expMOut > maxMValue) maxMValue = expMOut;

    return {
      month: m,
      income: totalIn,
      expense: expMOut
    };
  });

  let svgChartBars = monthlyData.map((data, idx) => {
    if (overrideMonthFilter && idx !== overrideMonthFilter.monthIndex) return '';
    const inHeight = (data.income / maxMValue) * 110;
    const outHeight = (data.expense / maxMValue) * 110;
    const xOffset = 35 + idx * 43;
    return `
      <g>
        <!-- Income bar -->
        <rect x="${xOffset}" y="${140 - inHeight}" width="11" height="${Math.max(1, inHeight)}" fill="#10b981" rx="1" />
        <!-- Expense bar -->
        <rect x="${xOffset + 13}" y="${140 - outHeight}" width="11" height="${Math.max(1, outHeight)}" fill="#f43f5e" rx="1" />
        <!-- Month Label -->
        <text x="${xOffset + 12}" y="154" font-family="sans-serif" font-size="8px" text-anchor="middle" fill="#111827" font-weight="bold">${getShortMonthName(data.month)}</text>
      </g>
    `;
  }).join('');

  if ((!overrideMonthFilter || overrideMonthFilter.monthIndex === 'additional') && fund.type !== 'bazm') {
    const addInHeight = (addOtherInVal / maxMValue) * 110;
    const addOutHeight = (addExpOutVal / maxMValue) * 110;
    const xOffset = 35 + monthlyData.length * 43;
    svgChartBars += `
      <g>
        <!-- Income bar -->
        <rect x="${xOffset}" y="${140 - addInHeight}" width="11" height="${Math.max(1, addInHeight)}" fill="#059669" rx="1" />
        <!-- Expense bar -->
        <rect x="${xOffset + 13}" y="${140 - addOutHeight}" width="11" height="${Math.max(1, addOutHeight)}" fill="#e11d48" rx="1" />
        <!-- Additional Time Label -->
        <text x="${xOffset + 12}" y="154" font-family="sans-serif" font-size="7px" text-anchor="middle" fill="#047857" font-weight="black">Add.T</text>
      </g>
    `;
  }

  // Status breakdown calculations
  const totalCount = currentMembers.length || 1;
  let clearedCount = 0;       // Fully Paid (>= 100%)
  let p75Count = 0;           // >= 75% and < 100%
  let p50Count = 0;           // >= 50% and < 75%
  let p25Count = 0;           // >= 25% and < 50%
  let zeroCount = 0;          // < 25% (Zero/Low paid)

  currentMembers.forEach(m => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
    const payPercent = m.requiredAmount > 0 ? (paidSum / m.requiredAmount) * 100 : 0;

    if (payPercent >= 100) {
      clearedCount++;
    } else if (payPercent >= 75) {
      p75Count++;
    } else if (payPercent >= 50) {
      p50Count++;
    } else if (payPercent >= 25) {
      p25Count++;
    } else {
      zeroCount++;
    }
  });

  const clearedPct = Math.round((clearedCount / totalCount) * 100);
  const p75Pct = Math.round((p75Count / totalCount) * 100);
  const p50Pct = Math.round((p50Count / totalCount) * 100);
  const p25Pct = Math.round((p25Count / totalCount) * 100);
  const zeroPct = Math.round((zeroCount / totalCount) * 100);

  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
    return;
  }

  const contentHtml = `
  <div style="border-bottom: 4px double #000000; padding-bottom: 12px; margin-bottom: 16px; text-align: center;">
    <h1 style="font-size: 18px; font-weight: 800; color: #000000; margin: 0; letter-spacing: 1px; text-transform: uppercase;">${orgInfo.orgName}</h1>
    <h2 style="font-size: 11px; font-weight: 700; color: #000000; margin: 4px 0 0; letter-spacing: 0.5px; text-transform: uppercase;">${orgInfo.portfolioTitle} â€” ${fund.name.toUpperCase()}</h2>
    <div style="font-size: 8.5px; font-family: monospace; color: #000000; margin-top: 6px;">
      Report Generated: ${generatedDate} | System Code: AHNT-PORTFOLIO-${fund.id.toUpperCase()}
      ${overrideMonthFilter ? `<br><span style="font-size: 10px; color: #000000; font-weight: bold; margin-top: 4px; display: inline-block;">Filters Applied: Month ${overrideMonthFilter.name}</span>` : '<br><span style="font-size: 9px; margin-top: 4px; display: inline-block;">Period: Complete Ledger Lifecycle</span>'}
    </div>
  </div>

  <div style="border: 1px solid #000000; border-radius: 4px; padding: 10px; background-color: #f3f4f6; margin-bottom: 16px; display: grid; grid-template-columns: repeat(5, 1fr); text-align: center; gap: 8px;" class="summary-card no-break">
    <div style="border-right: 1px solid #000000; padding-right: 4px;">
      <span style="font-size: 8px; text-transform: uppercase; color: #000000; display: block; margin-bottom: 2px; font-weight: bold;">Monthly Registry</span>
      <strong style="font-size: 12px; font-family: monospace; color: #000000;">${totalFixed.toLocaleString()} Rs</strong>
    </div>
    <div style="border-right: 1px solid #000000; padding-right: 4px;">
      <span style="font-size: 8px; text-transform: uppercase; color: #000000; display: block; margin-bottom: 2px; font-weight: bold;">Other Donations</span>
      <strong style="font-size: 12px; font-family: monospace; color: #000000;">${totalOthers.toLocaleString()} Rs</strong>
    </div>
    <div style="border-right: 1px solid #000000; padding-right: 4px;">
      <span style="font-size: 8px; text-transform: uppercase; color: #000000; display: block; margin-bottom: 2px; font-weight: bold;">Sum Combined</span>
      <strong style="font-size: 12px; font-family: monospace; color: #000000;">${combinedIncome.toLocaleString()} Rs</strong>
    </div>
    <div style="border-right: 1px solid #000000; padding-right: 4px;">
      <span style="font-size: 8px; text-transform: uppercase; color: #000000; display: block; margin-bottom: 2px; font-weight: bold;">${orgInfo.expensesLabel}</span>
      <strong style="font-size: 12px; font-family: monospace; color: #000000;">${totalExpenses.toLocaleString()} Rs</strong>
    </div>
    <div>
      <span style="font-size: 8px; text-transform: uppercase; color: #000000; display: block; margin-bottom: 2px; font-weight: bold;">Net Reserve</span>
      <strong style="font-size: 12px; font-family: monospace; color: #000000; font-weight: 900;">${netReserve.toLocaleString()} Rs</strong>
    </div>
  </div>

  ${showVisuals ? `
  <!-- CHARTS REPORTING ROW -->
  <div style="display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 10px; margin-bottom: 16px;" class="no-break">
    <!-- Trend Analysis Bar Chart -->
    <div style="border: 1px solid #000000; border-radius: 4px; padding: 8px; background-color: #ffffff;" class="chart-box">
      <h3 style="font-size: 8.5px; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #000000; padding-bottom: 4px; margin-top: 0; margin-bottom: 6px; text-align: center;">Income vs Expense Trend</h3>
      <svg width="100%" height="140" viewBox="0 0 620 170" style="background-color: #f9fafb;">
        <!-- Grid horizontal lines -->
        <line x1="30" y1="30" x2="600" y2="30" stroke="#cccccc" stroke-width="0.5" stroke-dasharray="2,2" />
        <line x1="30" y1="85" x2="600" y2="85" stroke="#cccccc" stroke-width="0.5" stroke-dasharray="2,2" />
        <line x1="30" y1="140" x2="600" y2="140" stroke="#000000" stroke-width="1.2" />

        <!-- Y axis markers -->
        <text x="25" y="33" font-family="sans-serif" font-size="7.5px" text-anchor="end" fill="#4b5563">${maxMValue.toLocaleString()}</text>
        <text x="25" y="88" font-family="sans-serif" font-size="7.5px" text-anchor="end" fill="#4b5563">${Math.round(maxMValue / 2).toLocaleString()}</text>
        <text x="25" y="143" font-family="sans-serif" font-size="7.5px" text-anchor="end" fill="#4b5563">0</text>

        <!-- SVG Bars from calculations -->
        ${svgChartBars}

        <!-- Legend inside chart -->
        <rect x="470" y="8" width="8" height="8" fill="#10b981" />
        <text x="482" y="15" font-family="sans-serif" font-size="7.5px" font-weight="bold">Income (Ø¢Ù…Ø¯Ù†ÛŒ)</text>
        <rect x="470" y="20" width="8" height="8" fill="#f43f5e" />
        <text x="482" y="27" font-family="sans-serif" font-size="7.5px" font-weight="bold">Expenses (Ø§Ø®Ø±Ø§Ø¬Ø§Øª)</text>
      </svg>
    </div>

    <!-- Grand Budget Flow column 2 -->
    <div style="border: 1px solid #000000; border-radius: 4px; padding: 8px; background-color: #ffffff;" class="chart-box">
      <h3 style="font-size: 8.5px; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #000000; padding-bottom: 4px; margin-top: 0; margin-bottom: 6px; text-align: center;">Grand Budget Allocation / Ù…ÛŒØ²Ø§Ù†ÛŒÛ Ø®Ø§Ú©Û</h3>
      <div style="padding: 2px; text-align: center;">
        <svg width="100%" height="140" viewBox="0 0 180 150">
          <text x="45" y="15" font-family="sans-serif" font-size="8px" font-weight="bold" text-anchor="middle" fill="#111827">INCOME / Ú©Ù„ Ø¢Ù…Ø¯Ù†</text>

          <rect x="30" y="25" width="30" height="100" fill="#e5e7eb" rx="2" stroke="#000000" stroke-width="0.5" />
          <rect x="30" y="${25 + (100 - (totalFixed / (combinedIncome || 1)) * 100)}" width="30" height="${(totalFixed / (combinedIncome || 1)) * 100}" fill="#10b981" rx="1" />
          <rect x="30" y="25" width="30" height="${(totalOthers / (combinedIncome || 1)) * 100}" fill="#38bdf8" rx="1" />

          <text x="45" y="136" font-family="sans-serif" font-size="7px" text-anchor="middle" fill="#111827">Monthly: ${Math.round((totalFixed / (combinedIncome || 1)) * 100)}%</text>
          <text x="45" y="145" font-family="sans-serif" font-size="7px" text-anchor="middle" fill="#4b5563">Other: ${Math.round((totalOthers / (combinedIncome || 1)) * 100)}%</text>

          <text x="135" y="15" font-family="sans-serif" font-size="8px" font-weight="bold" text-anchor="middle" fill="#111827">ALLOCATION / ØªÙ‚Ø³ÛŒÙ…</text>

          <rect x="120" y="25" width="30" height="100" fill="#e5e7eb" rx="2" stroke="#000000" stroke-width="0.5" />
          <rect x="120" y="${25 + (100 - (Math.max(0, netReserve) / (combinedIncome || 1)) * 100)}" width="30" height="${(Math.max(0, netReserve) / (combinedIncome || 1)) * 100}" fill="#3b82f6" rx="1" />
          <rect x="120" y="25" width="30" height="${(totalExpenses / (combinedIncome || 1)) * 100}" fill="#f43f5e" rx="1" />

          <text x="135" y="136" font-family="sans-serif" font-size="7px" text-anchor="middle" fill="#111827">Saved: ${Math.round((Math.max(0, netReserve) / (combinedIncome || 1)) * 100)}%</text>
          <text x="135" y="145" font-family="sans-serif" font-size="7px" text-anchor="middle" fill="#4b5563">Spent: ${Math.round((totalExpenses / (combinedIncome || 1)) * 100)}%</text>
        </svg>
      </div>
    </div>

    <!-- Contributor Distribution horizontal breakdown -->
    <div style="border: 1px solid #000000; border-radius: 4px; padding: 8px; background-color: #ffffff;" class="chart-box">
      <h3 style="font-size: 8.5px; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #000000; padding-bottom: 4px; margin-top: 0; margin-bottom: 6px; text-align: center;">Contributor Status Share</h3>
      <div style="padding: 2px 5px;">
        <div style="font-size: 8px; font-weight: bold; margin-bottom: 8px; text-align: center; color: #374151;">
          Total Contributors: ${totalCount} Active
        </div>

        <!-- Fully Paid progress bar -->
        <div style="margin-bottom: 5px;">
          <div style="display: flex; justify-content: space-between; font-size: 7.5px; font-weight: bold; margin-bottom: 1px;">
            <span>ðŸŸ¢ Fully Paid / Ù…Ú©Ù…Ù„</span>
            <span>${clearedCount} (${clearedPct}%)</span>
          </div>
          <div style="width: 100%; height: 6px; background-color: #e5e7eb; border: 1px solid #000; border-radius: 1px;">
            <div style="width: ${clearedPct}%; height: 100%; background-color: #10b981;"></div>
          </div>
        </div>

        <!-- 75% or More progress bar -->
        <div style="margin-bottom: 5px;">
          <div style="display: flex; justify-content: space-between; font-size: 7.5px; font-weight: bold; margin-bottom: 1px;">
            <span>ðŸŸ£ 75% or More / Û·ÛµÙª</span>
            <span>${p75Count} (${p75Pct}%)</span>
          </div>
          <div style="width: 100%; height: 6px; background-color: #e5e7eb; border: 1px solid #000; border-radius: 1px;">
            <div style="width: ${p75Pct}%; height: 100%; background-color: #6366f1;"></div>
          </div>
        </div>

        <!-- 50% or More progress bar -->
        <div style="margin-bottom: 5px;">
          <div style="display: flex; justify-content: space-between; font-size: 7.5px; font-weight: bold; margin-bottom: 1px;">
            <span>ðŸ”µ 50% or More / ÛµÛ°Ùª</span>
            <span>${p50Count} (${p50Pct}%)</span>
          </div>
          <div style="width: 100%; height: 6px; background-color: #e5e7eb; border: 1px solid #000; border-radius: 1px;">
            <div style="width: ${p50Pct}%; height: 100%; background-color: #3b82f6;"></div>
          </div>
        </div>

        <!-- 25% or More progress bar -->
        <div style="margin-bottom: 5px;">
          <div style="display: flex; justify-content: space-between; font-size: 7.5px; font-weight: bold; margin-bottom: 1px;">
            <span>ðŸŸ¡ 25% or More / Û²ÛµÙª</span>
            <span>${p25Count} (${p25Pct}%)</span>
          </div>
          <div style="width: 100%; height: 6px; background-color: #e5e7eb; border: 1px solid #000; border-radius: 1px;">
            <div style="width: ${p25Pct}%; height: 100%; background-color: #f59e0b;"></div>
          </div>
        </div>

        <!-- Zero Activity progress bar -->
        <div style="margin-bottom: 3px;">
          <div style="display: flex; justify-content: space-between; font-size: 7.5px; font-weight: bold; margin-bottom: 1px;">
            <span>ðŸ”´ Zero Paid / ØµÙØ±</span>
            <span>${zeroCount} (${zeroPct}%)</span>
          </div>
          <div style="width: 100%; height: 6px; background-color: #e5e7eb; border: 1px solid #000; border-radius: 1px;">
            <div style="width: ${zeroPct}%; height: 100%; background-color: #ef4444;"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
  ` : ''}

  <div style="margin-bottom: 14px; font-size: 10.5px; border: 1.5px solid #000000; padding: 8px 12px; border-radius: 4px; background-color: #f3f4f6; display: flex; justify-content: space-between; align-items: center;" class="no-break">
    <strong>Net Reserve Savings Balance / Ø¨Ù‚Ø§ÛŒØ§ Ø¨Ú†Øª:</strong>
    <span style="font-family: monospace; font-size: 14px; font-weight: 900; color: #000000;">
      ${netReserve.toLocaleString()} Rs
    </span>
  </div>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 10px;">
    <thead>
      <tr>
        <th style="width: 6%; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; padding: 6px 8px; text-align: left;">Sr</th>
        <th style="width: 26%; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; padding: 6px 8px; text-align: left;">Month / Phase Details</th>
        <th style="width: 22%; text-align: right; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; padding: 6px 8px;">Monthly Registry Income (Rs)</th>
        <th style="width: 22%; text-align: right; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; padding: 6px 8px;">Other Donations Income (Rs)</th>
        <th style="width: 24%; text-align: right; background-color: #e5e7eb; color: #000000; font-weight: 700; border: 1px solid #000000; padding: 6px 8px;">${orgInfo.expensesTableTitle}</th>
      </tr>
    </thead>
    <tbody>
      ${months.map((m, idx) => {
        if (overrideMonthFilter && idx !== overrideMonthFilter.monthIndex) return '';

        let fixedMIn = 0;
        currentMembers.forEach(mem => {
          const list = transactions.filter(t => t.memberId === mem.id && (t.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')));
          fixedMIn += list.reduce((sum, item) => sum + item.amount, 0);
        });

        const otherMIn = currentOthers.filter(o => o.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && o.monthKey === 'Rabi-ul-Awwal')).reduce((sum, item) => sum + item.amount, 0);
        const expMOut = currentExpenses.filter(e => e.monthKey === m || (m === 'After 12 Rabi-ul-Awwal' && e.monthKey === 'Rabi-ul-Awwal')).reduce((sum, item) => sum + item.amount, 0);

        return `
          <tr>
            <td style="color: #000000; font-weight: bold; border: 1px solid #000000; padding: 5px 8px;">${(idx + 1).toString().padStart(2, '0')}</td>
            <td style="font-weight: 700; color: #000000; border: 1px solid #000000; padding: 5px 8px;">${m}</td>
            <td style="text-align: right; font-family: monospace; font-weight: bold; color: #000000; border: 1px solid #000000; padding: 5px 8px;">
              ${fixedMIn > 0 ? `${fixedMIn.toLocaleString()} Rs` : 'â€”'}
            </td>
            <td style="text-align: right; font-family: monospace; font-weight: bold; color: #000000; border: 1px solid #000000; padding: 5px 8px;">
              ${otherMIn > 0 ? `${otherMIn.toLocaleString()} Rs` : 'â€”'}
            </td>
            <td style="text-align: right; font-family: monospace; font-weight: bold; color: #000000; border: 1px solid #000000; padding: 5px 8px;">
              ${expMOut > 0 ? `${expMOut.toLocaleString()} Rs` : 'â€”'}
            </td>
          </tr>
        `;
      }).join('')}

      ${(() => {
        const showAdditionalRow = (!overrideMonthFilter || overrideMonthFilter.monthIndex === 'additional') && fund.type !== 'bazm';
        if (!showAdditionalRow) return '';
        const addOtherIn = currentOthers.filter(o => !o.monthKey).reduce((sum, item) => sum + item.amount, 0);
        const addExpOut = currentExpenses.filter(e => !e.monthKey).reduce((sum, item) => sum + item.amount, 0);

        return `
          <tr style="background-color: rgba(16, 185, 129, 0.05);">
            <td style="color: #000000; font-weight: bold; border: 1px solid #000000; padding: 5px 8px;">â€”</td>
            <td style="font-weight: 700; color: #115e59; border: 1px solid #000000; padding: 5px 8px;">Additional Time / Ø§Ø¶Ø§ÙÛŒ ÙˆÙ‚Øª (Optional)</td>
            <td style="text-align: right; font-family: monospace; font-weight: bold; color: #000000; border: 1px solid #000000; padding: 5px 8px;">
              â€”
            </td>
            <td style="text-align: right; font-family: monospace; font-weight: bold; color: #115e59; border: 1px solid #000000; padding: 5px 8px;">
              ${addOtherIn > 0 ? `${addOtherIn.toLocaleString()} Rs` : 'â€”'}
            </td>
            <td style="text-align: right; font-family: monospace; font-weight: bold; color: #ef4444; border: 1px solid #000000; padding: 5px 8px;">
              ${addExpOut > 0 ? `${addExpOut.toLocaleString()} Rs` : 'â€”'}
            </td>
          </tr>
        `;
      })()}

      <tr style="background-color: #e5e7eb; font-weight: 800;">
        <td colspan="2" style="font-weight: 800; border: 1px solid #000000; padding: 6px 8px;">GRAND TOTALS / Ú©Ù„ Ù…ÛŒØ²Ø§Ù†</td>
        <td style="text-align: right; font-family: monospace; font-weight: 900; color: #000000; border: 1px solid #000000; padding: 6px 8px;">
          ${totalFixed.toLocaleString()} Rs
        </td>
        <td style="text-align: right; font-family: monospace; font-weight: 900; color: #000000; border: 1px solid #000000; padding: 6px 8px;">
          ${totalOthers.toLocaleString()} Rs
        </td>
        <td style="text-align: right; font-family: monospace; font-weight: 900; color: #000000; border: 1px solid #000000; padding: 6px 8px;">
          ${totalExpenses.toLocaleString()} Rs
        </td>
      </tr>
    </tbody>
  </table>`;

  const reportHtml = createPrintReportHtml({
    title: `${orgInfo.orgName.replace(/\s+/g, '_')}_Portfolio_Statement_A4`,
    orientation: 'portrait',
    contentHtml
  });

  printWindow.document.open();
  printWindow.document.write(reportHtml);
  printWindow.document.close();
};

interface FixedRegisterProps {
  fund: FundModule;
  project?: Project;
  members: FundMember[];
  transactions: FundMemberTransaction[];
  monthsList: string[];
  setMembers: React.Dispatch<React.SetStateAction<FundMember[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<FundMemberTransaction[]>>;
  logAudit: (action: AuditLog['action'], module: string, recordId: string, oldValue: any, newValue: any) => void;
  setSelectedReceipt: React.Dispatch<React.SetStateAction<any>>;
  isFundAdminUnlocked?: boolean;
  isAdminView?: boolean;
}

function FixedFundRegister({
  fund,
  project,
  members,
  transactions,
  monthsList,
  setMembers,
  setTransactions,
  logAudit,
  setSelectedReceipt,
  isFundAdminUnlocked = false,
  isAdminView = false
}: FixedRegisterProps) {
  // CRITICAL PRIVILEGE SEPARATION:
  // Public visitors can only SEEN / VIEW records. Editing is strictly reserved for Admin Portal.
  const canEdit = Boolean(isAdminView && isFundAdminUnlocked);
  const { showToast } = useToast();
  const orgInfo = getFundOrgInfo(fund);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchAmount, setSearchAmount] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [activeMonthFilter, setActiveMonthFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'sr' | 'name'>('sr');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  // Modal edit states
  const [activeCellEdit, setActiveCellEdit] = useState<{
    memberId: string;
    type: 'prev' | 'khatm' | 'month';
    monthKey?: string;
  } | null>(null);

  const [activeMemberEdit, setActiveMemberEdit] = useState<{
    memberId?: string; // empty means ADD
    name: string;
    phone: string;
    requiredAmount: number;
    remainingPrevious?: number;
    paidPrevious?: number;
    paidPreviousDate?: string;
    targetSNo?: number;
  } | null>(null);

  const [memberToDelete, setMemberToDelete] = useState<string | null>(null);
  const [isDeletingMember, setIsDeletingMember] = useState(false);
  const [isSavingPrevEdit, setIsSavingPrevEdit] = useState(false);

  // Form values in cell editor modal
  const [cellEditAmount, setCellEditAmount] = useState<number>(1000);
  const [cellEditDate, setCellEditDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [cellEditPrevRemaining, setCellEditPrevRemaining] = useState<number>(0);
  const [cellEditPrevPaid, setCellEditPrevPaid] = useState<number>(0);
  const [cellEditPrevDate, setCellEditPrevDate] = useState<string>('');

  // Synchronize values when Cell modal opens
  useEffect(() => {
    if (!activeCellEdit) return;
    const { memberId, type, monthKey } = activeCellEdit;

    if (type === 'prev') {
      const m = members.find(x => x.id === memberId);
      if (m) {
        setCellEditPrevRemaining(m.remainingPrevious || 0);
        setCellEditPrevPaid(m.paidPrevious || 0);
        setCellEditPrevDate(m.paidPreviousDate || '');
      }
    } else {
      const mKey = type === 'khatm' ? 'khatm' : (monthKey || 'January');
      const existingList = transactions.filter(t => t.memberId === memberId && (t.monthKey === mKey || (mKey === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')));
      if (existingList.length > 0) {
        const totalAmount = existingList.reduce((sum, t) => sum + t.amount, 0);
        setCellEditAmount(totalAmount);
        setCellEditDate(existingList[0].paymentDate || new Date().toISOString().split('T')[0]);
      } else {
        setCellEditAmount(type === 'khatm' ? 3000 : (fund.type === 'bazm' ? 100 : fund.type === 'masjid' ? 500 : 1000));
        setCellEditDate(new Date().toISOString().split('T')[0]);
      }
    }
  }, [activeCellEdit, members, transactions]);

  // Current active fund members only
  const currentFundMembers = members.filter(m => m.fundId === fund.id);

  // Precalculate contributor performance filters counts for Fixed Fund
  const countFFFullyPaid = currentFundMembers.filter(m => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
    return paidSum >= m.requiredAmount;
  }).length;

  const countFF75Plus = currentFundMembers.filter(m => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
    const payPercent = m.requiredAmount > 0 ? (paidSum / m.requiredAmount) * 100 : 0;
    return payPercent >= 75;
  }).length;

  const countFF50Plus = currentFundMembers.filter(m => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
    const payPercent = m.requiredAmount > 0 ? (paidSum / m.requiredAmount) * 100 : 0;
    return payPercent >= 50;
  }).length;

  const countFF25Plus = currentFundMembers.filter(m => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
    const payPercent = m.requiredAmount > 0 ? (paidSum / m.requiredAmount) * 100 : 0;
    return payPercent >= 25;
  }).length;

  const countFFZeroPaid = currentFundMembers.filter(m => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
    const payPercent = m.requiredAmount > 0 ? (paidSum / m.requiredAmount) * 100 : 0;
    return payPercent < 25;
  }).length;

  // Apply default sorting
  const sortedMembers = [...currentFundMembers].sort((a, b) => {
    if (sortBy === 'name') {
      return a.name.localeCompare(b.name);
    }
    // S# (unaltered array state representation order)
    return 0; // Natural index placement
  });

  // Dynamic filter lists
  const currentMonthNum = new Date().getMonth() + 1; // 1 to 12
  const totalMonthsCount = monthsList.length || 12;

  const processedMembers = sortedMembers.filter(m => {
    const sTerm = searchTerm.toLowerCase().trim();
    const matchSearch = m.name.toLowerCase().includes(sTerm) || m.phone.includes(sTerm);
    if (!matchSearch) return false;

    // Derived payment totals for filters
    const mTrans = transactions.filter(t => t.memberId === m.id);
    const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
    const isKhatmDone = mTrans.some(t => t.monthKey === 'khatm' && t.amount > 0);
    const remaining = m.requiredAmount - paidSum;
    const expectedRate = (m.requiredAmount / totalMonthsCount) * currentMonthNum;

    // Phase/Month specific filter
    if (activeMonthFilter) {
      const paidSpecific = mTrans.find(t => t.monthKey === activeMonthFilter && t.amount > 0);
      if (!paidSpecific) return false;
    }

    // Current month missing payment check
    const currentMonthKey = monthsList[currentMonthNum - 1] || 'January';
    const paidCurrentMonth = mTrans.some(t => t.monthKey === currentMonthKey && t.amount > 0);

    const isCleared = remaining <= 0 && (fund.type !== 'masjid' || isKhatmDone);

    if (activeFilter === 'all') return true;
    if (activeFilter === 'behind') return paidSum < expectedRate && !isCleared;
    if (activeFilter === 'track') return paidSum >= expectedRate || isCleared;
    if (activeFilter === 'partial-payers') return paidSum > 0 && paidSum < m.requiredAmount;
    if (activeFilter === 'monthly-defaulters') return !paidCurrentMonth && !isCleared;
    if (activeFilter === 'no-activity') return paidSum === 0;
    if (activeFilter === 'no-khatm') return !isKhatmDone;
    if (activeFilter === 'with-khatm') return isKhatmDone;
    if (activeFilter === 'all-cleared') return isCleared;
    if (activeFilter === 'prev-cleared') return m.remainingPrevious <= 0;

    // 5 contributor performance filters
    const payPercent = m.requiredAmount > 0 ? (paidSum / m.requiredAmount) * 100 : 0;
    if (activeFilter === 'ff-fully-paid') return payPercent >= 100;
    if (activeFilter === 'ff-75-plus') return payPercent >= 75;
    if (activeFilter === 'ff-50-plus') return payPercent >= 50;
    if (activeFilter === 'ff-25-plus') return payPercent >= 25;
    if (activeFilter === 'ff-zero-paid') return payPercent < 25;

    if (activeFilter === 'enter-amount') {
      if (!searchAmount.trim()) return true;
      const targetAmt = Number(searchAmount.trim());
      const mTransAll = transactions.filter(t => t.memberId === m.id);
      const paidSumAll = mTransAll.reduce((s, x) => s + x.amount, 0);
      return paidSumAll === targetAmt || mTransAll.some(t => t.amount === targetAmt);
    }

    return true;
  });

  // Custom secondary rankings sorts (High / Low contribution ranges)
  let orderedMembers = [...processedMembers];
  if (activeFilter === 'high-contributors' || activeFilter === 'highest-amount') {
    orderedMembers.sort((a, b) => {
      const sumA = transactions.filter(t => t.memberId === a.id && t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
      const sumB = transactions.filter(t => t.memberId === b.id && t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
      return sumB - sumA;
    });
  } else if (activeFilter === 'low-contributors' || activeFilter === 'lowest-amount') {
    orderedMembers.sort((a, b) => {
      const sumA = transactions.filter(t => t.memberId === a.id && t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
      const sumB = transactions.filter(t => t.memberId === b.id && t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
      return sumA - sumB;
    });
  }

  // Pivot amounts aggregators
  const getMonthPayment = (memberId: string, monthKey: string) => {
    const items = transactions.filter(t => t.memberId === memberId && (t.monthKey === monthKey || (monthKey === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')));
    return items.reduce((sum, item) => sum + item.amount, 0);
  };

  const getMonthDate = (memberId: string, monthKey: string) => {
    const items = transactions.filter(t => t.memberId === memberId && (t.monthKey === monthKey || (monthKey === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')));
    return items.map(item => formatDateStr(item.paymentDate)).filter(Boolean).join(', ');
  };

  // Saved/mutated action handles
  const handleSavePrevEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !activeCellEdit || isSavingPrevEdit) return;

    const mId = activeCellEdit.memberId;
    const original = members.find(m => m.id === mId);

    if (!original) {
      showToast('Contributor not found in the current list.', 'error');
      return;
    }

    const updated = {
      ...original,
      remainingPrevious: Number(cellEditPrevRemaining),
      paidPrevious: Number(cellEditPrevPaid),
      paidPreviousDate: cellEditPrevDate
    };

    setIsSavingPrevEdit(true);

    try {
      const response = await fetch('/api/admin/members', {
        method: 'PUT',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });

      let data: any;
      try {
        data = await response.json();
      } catch {
        throw new Error('Server returned an invalid response.');
      }

      if (
        !response.ok ||
        data?.success !== true ||
        data?.member?.id !== mId
      ) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : 'Previous dues update failed.'
        );
      }

      setMembers(prev =>
        prev.map(member => member.id === mId ? updated : member)
      );

      setActiveCellEdit(null);
      showToast('Previous dues updated successfully.', 'success');
    } catch (error) {
      console.error('Previous dues update failed:', error);
      showToast(
        error instanceof Error
          ? error.message
          : 'Unable to update previous dues. Please try again.',
        'error'
      );
    } finally {
      setIsSavingPrevEdit(false);
    }
  };

  const handleSavePaymentEdit = (shouldDelete = false) => {
    if (!canEdit || !activeCellEdit) return;
    const { memberId, type, monthKey } = activeCellEdit;
    const mKey = type === 'khatm' ? 'khatm' : (monthKey || 'January');

    const existingList = transactions.filter(t => t.memberId === memberId && (t.monthKey === mKey || (mKey === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal')));
    const existing = existingList[0];

    let updatedList: FundMemberTransaction[] = [];
    if (shouldDelete) {
      if (existingList.length > 0) {
        updatedList = transactions.filter(t => !(t.memberId === memberId && (t.monthKey === mKey || (mKey === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal'))));
        logAudit('DELETE', `On-Sheet Clear Payment (${mKey})`, memberId, JSON.stringify(existingList), 'ENTRIES PURGED');
      } else {
        updatedList = [...transactions];
      }
    } else {
      if (existingList.length > 0) {
        const otherTxs = transactions.filter(t => !(t.memberId === memberId && (t.monthKey === mKey || (mKey === 'After 12 Rabi-ul-Awwal' && t.monthKey === 'Rabi-ul-Awwal'))));
        const updatedTx = { ...existing, monthKey: mKey, amount: cellEditAmount, paymentDate: cellEditDate };
        updatedList = [...otherTxs, updatedTx];
        logAudit('EDIT', `On-Sheet Modify Payment (${mKey})`, memberId, JSON.stringify(existingList), JSON.stringify(updatedTx));
      } else {
        const newTx: FundMemberTransaction = {
          id: `t-${Date.now()}`,
          memberId,
          monthKey: mKey,
          amount: cellEditAmount,
          paymentDate: cellEditDate
        };
        updatedList = [...transactions, newTx];
        logAudit('ADD', `On-Sheet Record Payment (${mKey})`, memberId, '', JSON.stringify(newTx));
      }
    }

    setTransactions(updatedList);
    PortalDatabase.set('transactions', updatedList);
    setActiveCellEdit(null);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !activeMemberEdit) return;

    if (activeMemberEdit.memberId) {
      // Edit Profile
      const mId = activeMemberEdit.memberId;
      const original = members.find(m => m.id === mId);
      if (!original) return;

      const updated = {
        ...original,
        name: activeMemberEdit.name,
        phone: activeMemberEdit.phone,
        requiredAmount: Number(activeMemberEdit.requiredAmount),
        remainingPrevious: Number(activeMemberEdit.remainingPrevious || 0),
        paidPrevious: Number(activeMemberEdit.paidPrevious || 0),
        paidPreviousDate: activeMemberEdit.paidPreviousDate || ''
      };

      setMembers(prevMembers => {
        const updatedList = prevMembers.map(m => m.id === mId ? updated : m);
        PortalDatabase.set('members', updatedList);
        return updatedList;
      });
      logAudit('EDIT', 'Modify Contributor Profile', mId, JSON.stringify(original), JSON.stringify(updated));
    } else {
      // Create Profile
      const newM: FundMember = {
        id: `m-${Date.now()}`,
        fundId: fund.id,
        name: activeMemberEdit.name,
        phone: activeMemberEdit.phone,
        requiredAmount: Number(activeMemberEdit.requiredAmount),
        remainingPrevious: Number(activeMemberEdit.remainingPrevious || 0),
        paidPrevious: Number(activeMemberEdit.paidPrevious || 0),
        paidPreviousDate: activeMemberEdit.paidPreviousDate || ''
      };

      setMembers(prevMembers => {
        let updatedList = [...prevMembers];
        const targetSNo = activeMemberEdit.targetSNo;

        if (targetSNo && targetSNo > 0) {
          // Find current members of this fund
          const currentFundM = prevMembers.filter(m => m.fundId === fund.id);
          if (targetSNo <= currentFundM.length) {
            // Find the member currently at that position (0-indexed)
            const targetMember = currentFundM[targetSNo - 1];
            const globalIndex = prevMembers.findIndex(m => m.id === targetMember.id);
            if (globalIndex !== -1) {
              updatedList.splice(globalIndex, 0, newM);
            } else {
              updatedList.push(newM);
            }
          } else {
            // If targetSNo is larger than the count, place it after the last member of this fund
            const lastIndex = prevMembers.map((m, i) => m.fundId === fund.id ? i : -1).reduce((max, cur) => cur > -1 ? cur : max, -1);
            if (lastIndex !== -1) {
              updatedList.splice(lastIndex + 1, 0, newM);
            } else {
              updatedList.push(newM);
            }
          }
        } else {
          // Append after the last member of this specific fund, keeping groups unified
          const lastIndex = prevMembers.map((m, i) => m.fundId === fund.id ? i : -1).reduce((max, cur) => cur > -1 ? cur : max, -1);
          if (lastIndex !== -1) {
            updatedList.splice(lastIndex + 1, 0, newM);
          } else {
            updatedList.push(newM);
          }
        }
        PortalDatabase.set('members', updatedList);
        return updatedList;
      });
      logAudit('ADD', 'Register Contributor Profile', newM.id, '', JSON.stringify(newM));
    }

    setActiveMemberEdit(null);
  };

  const handleDeleteMember = (mId: string) => {
    if (!canEdit) return;
    setMemberToDelete(mId);
  };

  const confirmDeleteMember = async () => {
    if (!canEdit || !memberToDelete || isDeletingMember) return;

    const memberId = memberToDelete;
    const original = members.find(m => m.id === memberId);

    if (!original) {
      showToast('Contributor not found in the current list.', 'error');
      return;
    }

    setIsDeletingMember(true);

    try {
      const response = await fetch('/api/admin/members', {
        method: 'DELETE',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: memberId }),
      });

      let data: any;
      try {
        data = await response.json();
      } catch {
        throw new Error('Server returned an invalid response.');
      }

      if (!response.ok || data?.success !== true || data?.deleted?.memberId !== memberId) {
        throw new Error(typeof data?.error === 'string' ? data.error : 'Contributor deletion failed.');
      }

      setMembers(prev => prev.filter(member => member.id !== memberId));
      setTransactions(prev => prev.filter(transaction => transaction.memberId !== memberId));
      setMemberToDelete(null);
      showToast('Contributor and related records deleted successfully.', 'success');
    } catch (error) {
      console.error('Member deletion failed:', error);
      showToast(
        error instanceof Error ? error.message : 'Unable to delete contributor. Please try again.',
        'error'
      );
    } finally {
      setIsDeletingMember(false);
    }
  };

  // Profile overlay calculations
  const profileMember = members.find(m => m.id === selectedProfileId);
  const profileTransactions = transactions.filter(t => t.memberId === selectedProfileId);
  const profilePaidSum = profileTransactions.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);

  // Column footers / Totals Calculations
  const getPrevRemainingTotal = () => orderedMembers.reduce((s, m) => s + (m.remainingPrevious || 0), 0);
  const getPrevPaidTotal = () => orderedMembers.reduce((s, m) => s + (m.paidPrevious || 0), 0);
  const getKhatmTotal = () => {
    if (fund.type !== 'masjid') return 0;
    return orderedMembers.reduce((s, m) => s + getMonthPayment(m.id, 'khatm'), 0);
  };
  const getMonthTotalAmount = (month: string) => orderedMembers.reduce((s, m) => s + getMonthPayment(m.id, month), 0);
  const getRequiredTotalSum = () => orderedMembers.reduce((s, m) => s + m.requiredAmount, 0);
  const getPaidTotalSum = () => orderedMembers.reduce((s, m) => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    return s + mTrans.filter(t => t.monthKey !== 'khatm').reduce((colSum, item) => colSum + item.amount, 0);
  }, 0);
  const getBalanceTotalSum = () => orderedMembers.reduce((s, m) => {
    const mTrans = transactions.filter(t => t.memberId === m.id);
    const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((colSum, item) => colSum + item.amount, 0);
    return s + (m.requiredAmount - paidSum);
  }, 0);

  // Current active filter descriptor for print reports
  const getCurrentRegistryFilterLabel = () => {
    const labels: string[] = [];
    if (activeFilter !== 'all') {
      const filterNames: Record<string, string> = {
        'track': 'On Track',
        'behind': 'Behind Schedule',
        'partial-payers': 'Partial Payers',
        'monthly-defaulters': fund.type === 'project' ? 'Phase Defaulters' : 'Monthly Defaulters',
        'no-activity': fund.type === 'project' ? 'No Activity (Zero Paid)' : 'No Payment This Year',
        'no-khatm': 'Khatm-ul-Quran Unpaid',
        'with-khatm': 'Khatm-ul-Quran Paid',
        'all-cleared': 'Fully Cleared Dues',
        'prev-cleared': 'Prev-Year Cleared',
        'ff-fully-paid': '100% Goal Completed',
        'ff-75-plus': '75% to 99% Contribution',
        'ff-50-plus': '50% to 74% Contribution',
        'ff-25-plus': '25% to 49% Contribution',
        'ff-zero-paid': 'Below 25% (Zero / Low Paid)',
        'high-contributors': 'Highest Contributors First',
        'low-contributors': 'Lowest Contributors First',
        'highest-amount': 'Highest Contributors First',
        'lowest-amount': 'Lowest Contributors First',
        'enter-amount': `Amount Target: ${searchAmount} Rs`
      };
      labels.push(`Status: ${filterNames[activeFilter] || activeFilter}`);
    }
    if (activeMonthFilter) {
      labels.push(`Month/Phase: ${activeMonthFilter}`);
    }
    if (searchTerm.trim()) {
      labels.push(`Search: "${searchTerm.trim()}"`);
    }
    if (searchAmount.trim() && activeFilter !== 'enter-amount') {
      labels.push(`Amount: "${searchAmount.trim()}"`);
    }
    return labels.join(' | ') || 'All Members';
  };

  return (
    <div className="space-y-6 font-sans">

      {/* Title & Add Members widgets */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-pine-border/40 pb-4">
        <div>
          <h3 className="text-lg font-heading font-extrabold text-white uppercase tracking-tight flex items-center gap-2">
            <span className="p-1 px-1.5 bg-pine-btn/20 text-pine-btn-hover rounded font-mono font-bold text-sm">PRO</span>
            {fund.name} Dynamic Financial Register Sheet
          </h3>
          <p className="text-xs text-pine-text-muted mt-0.5">
            {fund.type === 'project'
              ? 'Active campaign contributors, phase-wise transaction tracking audit ledger registers.'
              : 'Active category members, monthly transactions tracking audit ledger registers.'}
          </p>
        </div>

        <div className="flex gap-2">
          {canEdit ? (
            <button
              onClick={() => setActiveMemberEdit({ name: '', phone: '', requiredAmount: 12000, remainingPrevious: 0, paidPrevious: 0, paidPreviousDate: '' })}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-button uppercase tracking-wider py-2 px-3.5 rounded-lg shadow-md transition-all font-sans"
            >
              <UserPlus className="w-4 h-4" /> Add Contributor
            </button>
          ) : (
            <div className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-950/40 border border-emerald-500/20 text-emerald-300 text-[11px] font-sans font-medium">
              <Eye className="w-3.5 h-3.5 text-emerald-400" /> View-Only Mode
            </div>
          )}

          <button
            onClick={() => printGeneralRegistryReport(orderedMembers, currentFundMembers, transactions, monthsList, fund, getCurrentRegistryFilterLabel(), activeMonthFilter || undefined)}
            className="flex items-center gap-1.5 bg-pine-bar hover:bg-pine-hover border border-pine-border font-button font-bold text-xs uppercase text-white py-2 px-4 rounded-lg shadow-sm transition-all"
          >
            <Printer className="w-4 h-4 text-pine-btn-hover" /> Print Filtered Report
          </button>
        </div>
      </div>



      {/* Control panel: Sorting & Comprehensive Filter Buttons */}
      <div className="bg-pine-card border border-pine-border/80 p-3 rounded-xl shadow-md font-sans">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">

          {/* Column 1: Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-pine-text-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search donor or phone..."
              className="w-full bg-pine-bar/60 border border-pine-border pl-8 pr-3 py-1.5 text-xs rounded-lg text-white font-sans focus:outline-none focus:border-pine-btn"
            />
          </div>

          {/* Column 2: Status Audit Filters */}
          <div className="relative">
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              className="w-full bg-pine-bar/60 border border-pine-border text-xs rounded-lg text-white pl-3 pr-8 py-1.5 focus:outline-none focus:border-pine-btn cursor-pointer appearance-none font-semibold text-ellipsis"
            >
              <option value="all" className="bg-zinc-900">All Members ({currentFundMembers.length})</option>
              <option value="track" className="bg-zinc-900">On Track</option>
              <option value="behind" className="bg-zinc-900">Behind Schedule</option>
              <option value="partial-payers" className="bg-zinc-900">Partial Payers</option>
              <option value="monthly-defaulters" className="bg-zinc-900">
                {fund.type === 'project' ? 'Phase Defaulters' : 'Monthly Defaulters'}
              </option>
              <option value="no-activity" className="bg-zinc-900">
                {fund.type === 'project' ? 'No Activity (Zero Paid)' : 'No Payment This Year'}
              </option>
              {fund.type === 'masjid' && (
                <>
                  <option value="no-khatm" className="bg-zinc-900">Khatm-ul-Quran Unpaid</option>
                  <option value="with-khatm" className="bg-zinc-900">Khatm-ul-Quran Paid</option>
                </>
              )}
              <option value="all-cleared" className="bg-zinc-900">Fully Cleared Dues</option>
              <option value="prev-cleared" className="bg-zinc-900">Prev-Year Cleared</option>
              <option value="high-contributors" className="bg-zinc-900">Top Contributors â†‘</option>
              <option value="low-contributors" className="bg-zinc-900">Low Contributors â†“</option>
              <option value="highest-amount" className="bg-zinc-900">Highest Amount first (Sab Se Zyada Paid) â†‘</option>
              <option value="lowest-amount" className="bg-zinc-900">Lowest Amount first (Sab Se Kam Paid) â†“</option>
              <option value="enter-amount" className="bg-zinc-900">Enter Amount (Search by Amount) ðŸ”</option>
              <option value="ff-fully-paid" className="bg-zinc-900">Fully Paid (100% or More) ({countFFFullyPaid})</option>
              <option value="ff-75-plus" className="bg-zinc-900">75% or More Paid ({countFF75Plus})</option>
              <option value="ff-50-plus" className="bg-zinc-900">50% or More Paid ({countFF50Plus})</option>
              <option value="ff-25-plus" className="bg-zinc-900">25% or More Paid ({countFF25Plus})</option>
              <option value="ff-zero-paid" className="bg-zinc-900">Zero Paid (under 25%) ({countFFZeroPaid})</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-pine-text-muted">
              <Sliders className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Column 3: Month/Phase Filter */}
          <div className="relative">
            <select
              value={activeMonthFilter || ''}
              onChange={(e) => setActiveMonthFilter(e.target.value || null)}
              className="w-full bg-pine-bar/60 border border-pine-border text-xs rounded-lg text-white pl-3 pr-8 py-1.5 focus:outline-none focus:border-pine-btn cursor-pointer appearance-none font-semibold text-ellipsis"
            >
              <option value="" className="bg-zinc-900">All {fund.type === 'project' ? 'Phases' : 'Months'}</option>
              {monthsList.map((mKey) => (
                <option key={mKey} value={mKey} className="bg-zinc-900">{mKey}</option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-pine-text-muted">
              <Calendar className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Column 4: Sorting controls */}
          <div className="flex items-center gap-1.5 justify-between">
            <span className="text-[10px] text-pine-text-muted font-bold whitespace-nowrap uppercase">Sort:</span>
            <div className="inline-flex rounded-md shadow-sm w-full">
              <button
                type="button"
                onClick={() => setSortBy('sr')}
                className={`flex-1 py-1.5 px-2.5 text-[10px] font-button rounded-l-md border ${
                  sortBy === 'sr'
                    ? 'bg-pine-btn border-pine-btn text-white font-bold'
                    : 'bg-pine-bar/40 border-pine-border text-pine-text-muted hover:bg-pine-hover/10'
                }`}
              >
                S# Default
              </button>
              <button
                type="button"
                onClick={() => setSortBy('name')}
                className={`flex-1 py-1.5 px-2.5 text-[10px] font-button rounded-r-md border-t border-b border-r ${
                  sortBy === 'name'
                    ? 'bg-pine-btn border-pine-btn text-white font-bold'
                    : 'bg-pine-bar/40 border-pine-border text-pine-text-muted hover:bg-pine-hover/10'
                }`}
              >
                Name A-Z
              </button>
            </div>
          </div>

        </div>

        {activeFilter === 'enter-amount' && (
          <div className="mt-3 p-2 bg-pine-bar/30 border border-pine-border/60 rounded-lg flex items-center gap-2 animate-fadeIn">
            <label className="text-xs text-pine-text-body font-bold uppercase whitespace-nowrap">Enter Amount:</label>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-pine-text-muted" />
              <input
                type="text"
                value={searchAmount}
                onChange={(e) => setSearchAmount(e.target.value)}
                placeholder="E.g., 50 (Displays donors who have paid exactly this amount)"
                className="w-full bg-pine-bar border border-pine-border pl-8 pr-3 py-1.5 text-xs rounded-md text-white font-sans focus:outline-none focus:border-pine-btn"
              />
            </div>
          </div>
        )}
      </div>

      {/* Massive Pivot table container with solid scroll locks */}
      <div className="overflow-x-auto overflow-y-auto rounded-xl border border-pine-border bg-[var(--color-pine-bar)] max-h-[65vh] shadow-2xl relative overscroll-contain">
        <div className="min-w-max">
          <table className="w-full text-left font-mono text-[9px] xs:text-[10px] sm:text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--color-pine-bar)] sticky top-0 z-30 text-pine-text-heading font-button text-[8px] xs:text-[9px] sm:text-[10px] uppercase tracking-tight border-b border-pine-border select-none">
                <th className="py-1 px-1 sm:py-2.5 sm:px-3 sticky left-0 bg-[var(--color-pine-bar)] z-40 border-r border-pine-border text-center w-8 sm:w-12">Sr</th>
                <th className="py-1 px-1.5 sm:py-2.5 sm:px-4 sticky left-10 sm:left-12 bg-[var(--color-pine-bar)] z-40 text-left border-r border-pine-border w-28 sm:w-52">Donor Name / Ù†Ø§Ù…</th>
                {fund.type !== 'project' && (
                  <>
                    <th className="py-1 px-1 sm:py-2.5 sm:px-3 text-center">Prev Remaining</th>
                    <th className="py-1 px-1 sm:py-2.5 sm:px-3 text-center">Prev Paid</th>
                    <th className="py-1 px-1 sm:py-2.5 sm:px-3 text-center border-r border-pine-border">Prev Pay Date</th>
                  </>
                )}
                {fund.type === 'masjid' && (
                  <>
                    <th className="py-1 px-1 sm:py-2.5 sm:px-3 text-center bg-emerald-950/40 text-emerald-400 font-semibold">Khatm Quran</th>
                    <th className="py-1 px-1 sm:py-2.5 sm:px-3 text-center bg-emerald-950/40 text-emerald-400 border-r border-pine-border">Khatm Date</th>
                  </>
                )}

                {/* Scrollable Month pivots headers */}
                {monthsList.map((m) => (
                  <React.Fragment key={m}>
                    <th className="py-1 px-1 sm:py-2.5 sm:px-3 text-center border-l border-pine-border/30 bg-pine-hover/5">{m} Amount</th>
                    <th className="py-1 px-1 sm:py-2.5 sm:px-3 text-center bg-pine-hover/5 border-r border-pine-border">Pay Date</th>
                  </React.Fragment>
                ))}

                <th className="py-1 px-1.5 sm:py-2.5 sm:px-4 text-center border-l border-pine-border bg-emerald-950/15">Required</th>
                <th className="py-1 px-1.5 sm:py-2.5 sm:px-4 text-center bg-emerald-950/15">Paid Total</th>
                <th className="py-1 px-1.5 sm:py-2.5 sm:px-4 text-center bg-emerald-950/15">Balance Due</th>
                <th className="py-1 px-1.5 sm:py-2.5 sm:px-4 text-right border-l border-pine-border">Phone Number</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-pine-border/45 bg-pine-bg">
              {orderedMembers.map((m, index) => {
                // S# resolves
                const naturalSNo = currentFundMembers.findIndex(x => x.id === m.id) + 1;

                const mTrans = transactions.filter(t => t.memberId === m.id);
                // Monthly paid sum limits previous / khatm entries
                const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, item) => s + item.amount, 0);
                const isKhatmDone = mTrans.some(t => t.monthKey === 'khatm' && t.amount > 0);
                const khatmVal = mTrans.find(t => t.monthKey === 'khatm')?.amount || 0;
                const rawKhatmDate = mTrans.find(t => t.monthKey === 'khatm')?.paymentDate;
                const khatmDateStr = rawKhatmDate ? formatDateStr(rawKhatmDate) : '';
                const balance = m.requiredAmount - paidSum;

                return (
                  <tr key={m.id} className="hover:bg-pine-hover/10 transition-colors group">
                    {/* Sticky S# Column with Admin delete option */}
                    <td className="py-0.5 px-0.5 sm:py-2 sm:px-2.5 text-center font-mono text-pine-text-muted sticky left-0 bg-[var(--color-pine-bar)] z-20 border-r border-pine-border w-8 sm:w-12 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                      {canEdit ? (
                        <button
                          onClick={() => handleDeleteMember(m.id)}
                          className="text-rose-450 hover:text-rose-300 p-0.5 sm:p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Purge contributor record"
                        >
                          <Trash2 className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
                        </button>
                      ) : null}
                      <span className={canEdit ? "group-hover:hidden" : ""}>{naturalSNo}</span>
                    </td>

                    {/* Sticky Contributor Name with double control option */}
                    <td className="py-0.5 px-1 sm:py-2 sm:px-3.5 font-sans font-semibold sticky left-10 sm:left-12 bg-[var(--color-pine-bar)] z-20 border-r border-pine-border text-white flex items-center justify-between gap-1 w-28 sm:w-52 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                      <span
                        onClick={() => setSelectedProfileId(m.id)}
                        className="hover:underline cursor-pointer hover:text-pine-btn-hover truncate max-w-[80px] sm:max-w-none block"
                        title="Click to view Statement receipts logs"
                      >
                        {m.name}
                      </span>
                      {canEdit && (
                        <button
                          onClick={() => setActiveMemberEdit({
                            memberId: m.id,
                            name: m.name,
                            phone: m.phone,
                            requiredAmount: m.requiredAmount,
                            remainingPrevious: m.remainingPrevious,
                            paidPrevious: m.paidPrevious,
                            paidPreviousDate: m.paidPreviousDate || ''
                          })}
                          className="p-0.5 sm:p-1 text-pine-btn hover:text-white rounded transition-colors shrink-0"
                          title="Edit member settings"
                        >
                          <Edit2 className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                        </button>
                      )}
                    </td>

                    {fund.type !== 'project' && (
                      <>
                        {/* Prev Year Remaining Dues */}
                        <td
                          onClick={() => canEdit ? setActiveCellEdit({ memberId: m.id, type: 'prev' }) : null}
                          className={`py-0.5 px-0.5 sm:py-2 sm:px-2.5 text-center font-bold text-rose-350 text-[8.5px] xs:text-[9.5px] sm:text-xs ${
                            canEdit ? 'hover:bg-pine-btn/25 hover:text-white cursor-pointer' : ''
                          }`}
                        >
                          {m.remainingPrevious > 0 ? `${m.remainingPrevious.toLocaleString()} Rs` : '0 Rs'}
                        </td>

                        {/* Prev Year Paid Amount */}
                        <td
                          onClick={() => canEdit ? setActiveCellEdit({ memberId: m.id, type: 'prev' }) : null}
                          className={`py-0.5 px-0.5 sm:py-2 sm:px-2.5 text-center font-bold text-emerald-455 text-[8.5px] xs:text-[9.5px] sm:text-xs ${
                            canEdit ? 'hover:bg-pine-btn/25 hover:text-white cursor-pointer' : ''
                          }`}
                        >
                          {m.paidPrevious > 0 ? `${m.paidPrevious.toLocaleString()} Rs` : '0 Rs'}
                        </td>

                        {/* Prev Year Payment date */}
                        <td
                          onClick={() => canEdit ? setActiveCellEdit({ memberId: m.id, type: 'prev' }) : null}
                          className={`py-0.5 px-0.5 sm:py-2 sm:px-2.5 text-center font-mono text-[8px] sm:text-[10px] text-zinc-400 border-r border-pine-border text-[8.5px] xs:text-[9.5px] sm:text-xs ${
                            canEdit ? 'hover:bg-pine-btn/25 hover:text-white cursor-pointer' : ''
                          }`}
                        >
                          {formatDateStr(m.paidPreviousDate) || '-'}
                        </td>
                      </>
                    )}

                    {/* Khatm Quran section (Masjid only) */}
                    {fund.type === 'masjid' && (
                      <>
                        <td
                          onClick={() => canEdit ? setActiveCellEdit({ memberId: m.id, type: 'khatm' }) : null}
                          className={`py-0.5 px-0.5 sm:py-2 sm:px-2.5 text-center font-bold font-sans bg-emerald-950/10 text-emerald-400 text-[8.5px] xs:text-[9.5px] sm:text-xs ${
                            canEdit ? 'hover:bg-emerald-800/40 cursor-pointer' : ''
                          }`}
                        >
                          {khatmVal > 0 ? `${khatmVal.toLocaleString()} Rs` : '-'}
                        </td>
                        <td
                          onClick={() => canEdit ? setActiveCellEdit({ memberId: m.id, type: 'khatm' }) : null}
                          className={`py-0.5 px-0.5 sm:py-2 sm:px-2.5 text-center font-mono text-[8px] sm:text-[10px] text-zinc-400 bg-emerald-950/10 border-r border-pine-border text-[8.5px] xs:text-[9.5px] sm:text-xs ${
                            canEdit ? 'hover:bg-emerald-800/40 cursor-pointer' : ''
                          }`}
                        >
                          {khatmDateStr || '-'}
                        </td>
                      </>
                    )}

                    {/* Month columns loops */}
                    {monthsList.map((month) => {
                      const amount = getMonthPayment(m.id, month);
                      const pDate = getMonthDate(m.id, month);
                      return (
                        <React.Fragment key={month}>
                          <td
                            onClick={() => canEdit ? setActiveCellEdit({ memberId: m.id, type: 'month', monthKey: month }) : null}
                            className={`py-0.5 px-0.5 sm:py-2 sm:px-2.5 text-center font-bold border-l border-zinc-700/40 text-white text-[8.5px] xs:text-[9.5px] sm:text-xs ${
                              canEdit ? 'hover:bg-pine-btn/30 cursor-pointer' : ''
                            }`}
                          >
                            {amount > 0 ? `${amount.toLocaleString()} Rs` : '-'}
                          </td>
                          <td
                            onClick={() => canEdit ? setActiveCellEdit({ memberId: m.id, type: 'month', monthKey: month }) : null}
                            className={`py-0.5 px-0.5 sm:py-2 sm:px-2.5 text-center font-mono text-zinc-450 text-[8px] sm:text-[10px] border-r border-zinc-700/40 text-[8.5px] xs:text-[9.5px] sm:text-xs ${
                              canEdit ? 'hover:bg-pine-btn/30 cursor-pointer' : ''
                            }`}
                          >
                            {pDate || '-'}
                          </td>
                        </React.Fragment>
                      );
                    })}

                    {/* Balance and Target values */}
                    <td className="py-0.5 px-1 sm:py-2 sm:px-3.5 text-center font-extrabold text-white border-l border-pine-border bg-emerald-950/5 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                      {m.requiredAmount.toLocaleString()} Rs
                    </td>
                    <td className="py-0.5 px-1 sm:py-2 sm:px-3.5 text-center font-extrabold text-emerald-450 bg-emerald-950/5 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                      {paidSum.toLocaleString()} Rs
                    </td>
                    <td className={`py-0.5 px-1 sm:py-2 sm:px-3.5 text-center font-extrabold bg-emerald-950/5 text-[8.5px] xs:text-[9.5px] sm:text-xs ${balance <= 0 ? 'text-blue-400' : 'text-rose-450'}`}>
                      {balance <= 0 ? 'CLEARED' : `${balance.toLocaleString()} Rs`}
                    </td>

                    {/* Contributor Mobile */}
                    <td className="py-0.5 px-1 sm:py-2 sm:px-3.5 text-right font-mono text-zinc-400 border-l border-pine-border text-[8.5px] xs:text-[9.5px] sm:text-xs">
                      {m.phone}
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Sum Calculations Row */}
            {orderedMembers.length > 0 && (
              <tfoot>
                <tr className="bg-[var(--color-pine-bar)] text-white border-t border-pine-border font-sans font-bold text-[8.5px] xs:text-[9.5px] sm:text-xs sticky bottom-0 z-30 select-none uppercase divide-y-0">
                  <td className="py-1 px-1 sm:py-2.5 sm:px-3 sticky left-0 bg-[var(--color-pine-bar)] z-40 border-r border-pine-border text-center w-8 sm:w-12 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                    SUM
                  </td>
                  <td className="py-1 px-1.5 sm:py-2.5 sm:px-3.5 sticky left-10 sm:left-12 bg-[var(--color-pine-bar)] z-40 border-r border-pine-border text-left truncate font-medium text-[8.5px] xs:text-[9px] sm:text-[10.5px] w-28 sm:w-52">
                    {orderedMembers.length} contributors
                  </td>

                  {/* Prev dues sums */}
                  {fund.type !== 'project' && (
                    <>
                      <td className="py-1 px-1 sm:py-2.5 sm:px-3 text-center text-rose-350 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                        {getPrevRemainingTotal().toLocaleString()} Rs
                      </td>
                      <td className="py-1 px-1 sm:py-2.5 sm:px-3 text-center text-emerald-450 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                        {getPrevPaidTotal().toLocaleString()} Rs
                      </td>
                      <td className="py-1 px-1 sm:py-2.5 sm:px-3 border-r border-pine-border"></td>
                    </>
                  )}

                  {/* Khatm sums */}
                  {fund.type === 'masjid' && (
                    <>
                      <td className="py-1 px-1 sm:py-2.5 sm:px-3 text-center text-emerald-400 bg-emerald-950/30 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                        {getKhatmTotal().toLocaleString()} Rs
                      </td>
                      <td className="py-1 px-1 sm:py-2.5 sm:px-3 bg-emerald-950/30 border-r border-pine-border"></td>
                    </>
                  )}

                  {/* Month loops totals */}
                  {monthsList.map((month) => (
                    <React.Fragment key={month}>
                      <td className="py-1 px-1 sm:py-2.5 sm:px-3 text-center border-l border-pine-border/30 bg-pine-hover/10 text-pine-btn-hover font-bold font-mono text-[8.5px] xs:text-[9px] sm:text-[11px]">
                        {getMonthTotalAmount(month).toLocaleString()} Rs
                      </td>
                      <td className="py-1 px-1 sm:py-2.5 sm:px-3 hover:bg-transparent border-r border-pine-border/40 bg-pine-hover/10"></td>
                    </React.Fragment>
                  ))}

                  {/* Cumulative targets totals */}
                  <td className="py-1 px-1.5 sm:py-2.5 sm:px-3.5 text-center text-white border-l border-pine-border bg-emerald-950/15 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                    {getRequiredTotalSum().toLocaleString()} Rs
                  </td>
                  <td className="py-1 px-1.5 sm:py-2.5 sm:px-3.5 text-center text-emerald-450 bg-emerald-950/15 text-[8.5px] xs:text-[9.5px] sm:text-xs">
                    {getPaidTotalSum().toLocaleString()} Rs
                  </td>
                  <td className={`py-1 px-1.5 sm:py-2.5 sm:px-3.5 text-center bg-emerald-950/15 text-[8.5px] xs:text-[9.5px] sm:text-xs ${getBalanceTotalSum() <= 0 ? 'text-blue-400' : 'text-rose-450'}`}>
                    {getBalanceTotalSum().toLocaleString()} Rs
                  </td>
                  <td className="py-1 px-1.5 sm:py-2.5 sm:px-3.5 text-right font-mono text-zinc-400 border-l border-pine-border"></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* MODAL 1: Unified Cell Amount/Date Editor Popup */}
      {activeCellEdit && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-gradient-to-br from-pine-card to-pine-bar border-2 border-pine-border p-6 rounded-2xl relative shadow-2xl font-sans text-white animate-fade-in">
            <button
              onClick={() => setActiveCellEdit(null)}
              className="absolute top-4 right-4 text-pine-text-muted hover:text-white"
            >
              âœ•
            </button>

            {/* Header description */}
            <div className="mb-5 border-b border-pine-border pb-3">
              <span className="text-[10px] text-pine-btn-hover uppercase font-black tracking-wider block">Admin Cell Editor</span>
              <h4 className="text-sm font-extrabold text-white">
                {(() => {
                  const m = members.find(x => x.id === activeCellEdit.memberId);
                  return m ? `${m.name} (${activeCellEdit.type === 'prev' ? 'Previous Year Dues' : activeCellEdit.type === 'khatm' ? 'Khatm Quran' : activeCellEdit.monthKey})` : 'Update Ledger Entry';
                })()}
              </h4>
            </div>

            {activeCellEdit.type === 'prev' ? (
              <form onSubmit={handleSavePrevEdit} className="space-y-4 text-xs font-sans">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-pine-text-body mb-1">Previous Year Remaining Dues Amount (Rs)</label>
                  <input
                    type="number"
                    required
                    value={cellEditPrevRemaining}
                    onChange={(e) => setCellEditPrevRemaining((e.target.value === '' ? '' : Number(e.target.value)) as any)}
                    className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-xs text-white rounded-lg focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-pine-text-body mb-1">Previous Year Paid Amount (Rs)</label>
                  <input
                    type="number"
                    required
                    value={cellEditPrevPaid}
                    onChange={(e) => setCellEditPrevPaid((e.target.value === '' ? '' : Number(e.target.value)) as any)}
                    className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-xs text-white rounded-lg focus:outline-none"
                  />
                </div>

                <DateInput
                  value={cellEditPrevDate}
                  onChange={setCellEditPrevDate}
                  label="Previous dues Paid Date or verification note"
                  placeholder="DD/MM/YYYY"
                  badgeColor="emerald"
                />

                <div className="pt-2 flex gap-3">
                  <button
                    type="submit"
                    disabled={isSavingPrevEdit}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 font-button uppercase text-[11px] text-white rounded-lg shadow-md font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSavingPrevEdit ? 'Saving...' : 'Save Prev Dues Settings'}
                  </button>
                  <button
                    type="button"
                    disabled={isSavingPrevEdit}
                    onClick={() => setActiveCellEdit(null)}
                    className="px-4 py-2 border border-pine-border hover:bg-pine-hover text-white rounded-lg font-bold text-[11px] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-pine-text-body mb-1">Payment Contribution Amount (Rs)</label>
                  <input
                    type="number"
                    value={cellEditAmount}
                    onChange={(e) => setCellEditAmount((e.target.value === '' ? '' : Number(e.target.value)) as any)}
                    className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-xs text-white rounded-lg font-mono focus:outline-none"
                  />

                  {/* Preset Tags */}
                  <div className="flex gap-2.5 mt-2">
                    { (fund.type === 'bazm' ? [100, 200, 300, 400] : fund.type === 'masjid' ? [400, 500, 1000, 2000] : [1000, 2000, 3000, 5000]).map((tVal) => (
                      <button
                        key={tVal}
                        type="button"
                        onClick={() => setCellEditAmount(tVal)}
                        className="py-1 px-2 border border-pine-border hover:border-pine-btn hover:text-white bg-pine-bar/30 text-[10px] rounded"
                      >
                        {tVal} Rs
                      </button>
                    ))}
                  </div>
                </div>

                <DateInput
                  value={cellEditDate}
                  onChange={setCellEditDate}
                  label="Payment Date"
                  placeholder="DD/MM/YYYY"
                  badgeColor="emerald"
                />

                <div className="pt-3 border-t border-pine-border/40 flex flex-wrap gap-2 justify-between">
                  {/* Delete button option */}
                  <button
                    type="button"
                    onClick={() => handleSavePaymentEdit(true)}
                    className="py-2 px-3 bg-rose-955/35 border border-rose-500/40 text-rose-350 hover:bg-rose-900/60 font-button text-[10.5px] rounded-lg uppercase"
                  >
                    Delete payment
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSavePaymentEdit(false)}
                      className="py-2 px-4 bg-emerald-600 hover:bg-emerald-500 font-button text-[10.5px] text-white rounded-lg shadow-md font-bold uppercase"
                    >
                      Save Entry
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveCellEdit(null)}
                      className="py-2 px-3 border border-pine-border hover:bg-pine-hover text-white rounded-lg text-[10.5px]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Add or Edit Contributor Profile Details */}
      {activeMemberEdit && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-gradient-to-br from-pine-card to-pine-bar border-2 border-pine-border p-6 rounded-2xl relative shadow-2xl font-sans text-white animate-fade-in text-xs">
            <button
              onClick={() => setActiveMemberEdit(null)}
              className="absolute top-4 right-4 text-pine-text-muted hover:text-white"
            >
              âœ•
            </button>

            {/* Header description */}
            <div className="mb-4 border-b border-pine-border pb-3">
              <span className="text-[10px] text-pine-btn-hover uppercase font-black tracking-wider block">Contributor Profiling</span>
              <h4 className="text-sm font-extrabold text-white">
                {activeMemberEdit.memberId ? `Modify profile: ${activeMemberEdit.name}` : 'Add New Contributor to active list'}
              </h4>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-pine-text-body mb-1">Contributor Full Name</label>
                <input
                  type="text"
                  required
                  value={activeMemberEdit.name}
                  onChange={(e) => setActiveMemberEdit({ ...activeMemberEdit, name: e.target.value })}
                  placeholder="e.g. Hafiz Muhammad Mubeen Sahib"
                  className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-xs text-white rounded-lg focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-pine-text-body mb-1">Mobile / Phone Line</label>
                  <input
                    type="text"
                    required
                    value={activeMemberEdit.phone}
                    onChange={(e) => setActiveMemberEdit({ ...activeMemberEdit, phone: e.target.value })}
                    placeholder="e.g. 0300-1234567"
                    className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-xs text-white rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-pine-text-body mb-1">Yearly Target Rs (Required Amount)</label>
                  <input
                    type="number"
                    required
                    value={activeMemberEdit.requiredAmount}
                    onChange={(e) => setActiveMemberEdit({ ...activeMemberEdit, requiredAmount: (e.target.value === '' ? '' : Number(e.target.value)) as any })}
                    className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-xs text-white rounded-lg focus:outline-none font-mono"
                  />
                </div>
              </div>

              {!activeMemberEdit.memberId && (
                <div className="bg-amber-950/15 border border-amber-500/10 p-3.5 rounded-xl space-y-1">
                  <label className="block text-[11px] uppercase tracking-wider text-amber-400 font-bold">
                    Target Serial Number (S.No / Tarteeb Number) - Optional
                  </label>
                  <p className="text-[10px] text-zinc-400 leading-relaxed">
                    Agar aap is member ko darmiyan me kisi khas number par rakhna chahte hain (e.g. 76), to yahan likhein. Purana 76 aur us ke baad wale automatic 1 number aage ho jayenge! Khali chorne par ye aakhir me add ho ga.
                  </p>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 76 (Khali chorne par aakhir me add ho ga)"
                    value={activeMemberEdit.targetSNo || ''}
                    onChange={(e) => setActiveMemberEdit({ ...activeMemberEdit, targetSNo: e.target.value ? (e.target.value === '' ? '' : Number(e.target.value)) as any : undefined })}
                    className="w-full bg-pine-bar/60 border border-amber-500/20 py-2 px-3 text-xs text-amber-200 rounded-lg focus:outline-none focus:border-amber-500/50 mt-1 font-mono"
                  />
                </div>
              )}

              {/* Configure previous totals inside form as optional settings (Only for Masjid/Bazm) */}
              {(fund.type === 'masjid' || fund.type === 'bazm') && (
                <div className="bg-pine-bar/25 p-4 rounded-xl border border-pine-border/60 grid grid-cols-3 gap-2">
                  <div className="col-span-3 mb-2 border-b border-pine-border/40 pb-1">
                    <span className="text-[10px] text-zinc-400 font-bold uppercase">Opening Previous Year Balance Ledger</span>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-pine-text-body mb-1">Remaining dues</label>
                    <input
                      type="number"
                      value={activeMemberEdit.remainingPrevious || 0}
                      onChange={(e) => setActiveMemberEdit({ ...activeMemberEdit, remainingPrevious: (e.target.value === '' ? '' : Number(e.target.value)) as any })}
                      className="w-full bg-pine-bar/50 border border-pine-border p-1.5 px-2.5 rounded text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-pine-text-body mb-1">Paid Amount</label>
                    <input
                      type="number"
                      value={activeMemberEdit.paidPrevious || 0}
                      onChange={(e) => setActiveMemberEdit({ ...activeMemberEdit, paidPrevious: (e.target.value === '' ? '' : Number(e.target.value)) as any })}
                      className="w-full bg-pine-bar/50 border border-pine-border p-1.5 px-2.5 rounded text-white font-mono"
                    />
                  </div>
                  <DateInput
                    value={activeMemberEdit.paidPreviousDate || ''}
                    onChange={(val) => setActiveMemberEdit({ ...activeMemberEdit, paidPreviousDate: val })}
                    label="Paid Date"
                    placeholder="DD/MM/YYYY"
                    badgeColor="emerald"
                  />
                </div>
              )}

              <div className="flex gap-3 pt-4 border-t border-pine-border/40">
                {activeMemberEdit.memberId && (
                  <button
                    type="button"
                    onClick={() => {
                      if (true) {
                        handleDeleteMember(activeMemberEdit.memberId!);
                        setActiveMemberEdit(null);
                      }
                    }}
                    className="px-4 py-2.5 bg-rose-950/40 border border-rose-500/40 hover:bg-rose-900/60 font-button uppercase text-xs text-rose-300 rounded-lg font-bold"
                  >
                    Delete
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 font-button uppercase text-xs text-white rounded-lg font-bold shadow-lg shadow-emerald-950/40"
                >
                  Save Contributor Profile
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMemberEdit(null)}
                  className="px-5 py-2.5 border border-pine-border hover:bg-pine-hover text-white rounded-lg text-xs"
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DELETE MEMBER CONFIRMATION */}
      {memberToDelete && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-lg z-[100] flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#091514] border-2 border-red-900/50 p-8 rounded-3xl shadow-[0_0_50px_rgba(127,29,29,0.3)] animate-in zoom-in duration-200">
            <div className="w-16 h-16 bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-red-900/40">
              <ShieldAlert className="w-8 h-8 text-rose-500" />
            </div>
            <h3 className="text-xl font-heading font-black text-white text-center mb-2 uppercase tracking-tighter">Contributor Purge</h3>
            <p className="text-sm text-zinc-400 text-center mb-8 leading-relaxed">
              Kya aap is member aur un ke tamaam puraney record ko is register se mukkamal delete karna chahte hain? Ye amal wapas nahi liya ja sakta.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={confirmDeleteMember}
                disabled={isDeletingMember}
                className="w-full py-4 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-button font-bold rounded-2xl transition-all shadow-lg shadow-rose-950/40"
              >
                {isDeletingMember ? 'Deleting...' : 'Yes, Purge Record'}
              </button>
              <button
                onClick={() => setMemberToDelete(null)}
                disabled={isDeletingMember}
                className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-400 font-button font-bold rounded-2xl transition-all"
              >
                No, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Ledger individual detail overlays */}
      {selectedProfileId && profileMember && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-gradient-to-br from-pine-card to-pine-bar border border-pine-border p-8 rounded-2xl relative shadow-2xl text-white">
            <button
              onClick={() => setSelectedProfileId(null)}
              className="absolute top-4 right-4 text-pine-text-muted hover:text-white"
            >
              âœ•
            </button>

            <div className="flex gap-4 items-center mb-6 border-b border-pine-border pb-4">
              <div className="w-12 h-12 rounded-full bg-pine-btn flex items-center justify-center text-white text-lg font-bold">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-xl font-heading font-extrabold text-white">{profileMember.name}</h4>
                <p className="text-xs text-pine-text-muted flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {profileMember.phone}</p>
              </div>
            </div>



            <h5 className="text-xs uppercase tracking-wider font-button text-white mb-3">Individual Monthly Statement Breakdown</h5>
            <div className="max-h-56 overflow-y-auto rounded-lg border border-pine-border/60">
              <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-pine-bar text-pine-text-muted">
                  <tr>
                    <th className="py-2.5 px-4 font-sans">Month</th>
                    <th className="py-2.5 px-4 text-center">Amount Registered</th>
                    <th className="py-2.5 px-4 text-right">Payment Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pine-border/40">
                  {monthsList.map(month => {
                    const amt = getMonthPayment(profileMember.id, month);
                    const d = getMonthDate(profileMember.id, month);
                    return (
                      <tr key={month} className="hover:bg-pine-hover/10">
                        <td className="py-2 px-4 font-sans text-white font-medium">{month}</td>
                        <td className="py-2 px-4 text-center font-bold text-pine-success">
                          {amt > 0 ? (
                            <div className="flex items-center justify-center gap-2">
                              <span>{amt.toLocaleString()} Rs</span>
                              <button
                                onClick={() => setSelectedReceipt({
                                  id: `rec-${profileMember.id}-${month.substring(0,3)}`,
                                  memberName: profileMember.name,
                                  memberPhone: profileMember.phone,
                                  monthKey: `${month} Contribution`,
                                  amount: amt,
                                  paymentDate: d,
                                  fundName: fund.name
                                })}
                                title="Print Cash Receipt"
                                className="p-1 rounded text-pine-btn hover:bg-pine-hover/30 transition-all font-sans cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : '-'}
                        </td>
                        <td className="py-2 px-4 text-right text-pine-text-muted text-[10px]">{d || '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  if (profileMember) {
                    printMemberStatement(profileMember, profileTransactions, monthsList, fund.name, fund);
                  }
                }}
                className="py-1.5 px-4 rounded text-xs font-button uppercase tracking-wider bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow"
              >
                <Printer className="w-3.5 h-3.5" /> Print Single Person Report
              </button>
              <MagneticButton
                onClick={() => {
                  if (profileMember) {
                    printMemberStatement(profileMember, profileTransactions, monthsList, fund.name, fund);
                  }
                }}
                className="py-1.5 px-4 text-xs font-button uppercase tracking-wider bg-pine-btn hover:bg-pine-btn-hover cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 inline mr-1" /> Print Single Person Report
              </MagneticButton>
            </div>
          </div>
        </div>
      )}

      {/* SINGLE MEMBER INDIVIDUAL REPORT PRINT LAYOUT (HIDDEN ON SCREEN, VISIBLE ON PRINT) */}
      {selectedProfileId && profileMember && (
        <div className="hidden print:block print-report-area min-w-full text-black bg-white p-8 font-sans">
          {/* Print Header */}
          <div className="border-b-4 border-double border-zinc-900 pb-4 text-center">
            <h2 className="text-xl font-black uppercase tracking-wider text-zinc-900">{orgInfo.orgName}</h2>
            <h3 className="text-xs font-bold tracking-widest text-zinc-650 mt-1 uppercase">{orgInfo.individualStatementTitle} â€” {fund.name.toUpperCase()}</h3>
            <div className="text-[9px] font-mono text-zinc-500 mt-1.5">
              Report Generated: {formatDateTimeStr(new Date())} | Account Status Summary
            </div>
          </div>

          {/* Member Profile info block */}
          <div className="relative border border-zinc-300 rounded-xl p-5 my-6 bg-zinc-50/50 grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-[10px] uppercase text-zinc-500 font-bold">Contributor Details / Ù…Ù…Ø¨Ø± Ú©ÛŒ Ù…Ø¹Ù„ÙˆÙ…Ø§Øª</p>
              <p className="text-base font-black text-zinc-900 mt-0.5">{profileMember.name}</p>
              <p className="text-zinc-600 font-mono mt-0.5">Phone: {profileMember.phone || 'None Provided'}</p>
              <p className="text-zinc-600 font-mono">Registry Category: {fund.name}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="border border-zinc-300 bg-white rounded p-1.5">
                <span className="text-[9px] text-zinc-500 uppercase block">Annual Goal (ÛØ¯Ù)</span>
                <span className="text-xs font-mono font-bold text-zinc-900">{profileMember.requiredAmount.toLocaleString()} Rs</span>
              </div>
              <div className="border border-zinc-300 bg-white rounded p-1.5">
                <span className="text-[9px] text-zinc-500 uppercase block">Paid Total (Ù…ÙˆØµÙˆÙ„)</span>
                <span className="text-xs font-mono font-bold text-zinc-900">{profilePaidSum.toLocaleString()} Rs</span>
              </div>
              <div className="border border-zinc-300 bg-white rounded col-span-2 p-1.5">
                <span className="text-[9px] text-zinc-500 uppercase block">Remaining Balance Dues (Ø¨Ù‚Ø§ÛŒØ§ ÙˆØ§Ø¬Ø¨ Ø§Ù„Ø§Ø¯Ø§ Ø±Ù‚Ù…)</span>
                <span className="text-sm font-mono font-black text-zinc-900">
                  {(profileMember.requiredAmount - profilePaidSum).toLocaleString()} Rs
                </span>
              </div>
            </div>
          </div>

          {/* Previous opening balances */}
          {fund.type !== 'project' && (profileMember.remainingPrevious > 0 || profileMember.paidPrevious > 0) && (
            <div className="border border-zinc-300 rounded-xl p-4 my-4 bg-zinc-50/30 text-xs">
              <h4 className="text-[10px] font-bold uppercase text-zinc-500 mb-2">Opening Previous Balance Summary</h4>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <span className="text-[9px] text-zinc-500 block">Dues Remaining</span>
                  <span className="font-mono font-bold">{profileMember.remainingPrevious.toLocaleString()} Rs</span>
                </div>
                <div>
                  <span className="text-[9px] text-zinc-500 block">Amount Paid</span>
                  <span className="font-mono font-bold">{profileMember.paidPrevious.toLocaleString()} Rs</span>
                </div>
                <div>
                  <span className="text-[9px] text-zinc-500 block">Payment Date</span>
                  <span className="font-mono">{formatDateStr(profileMember.paidPreviousDate) || 'â€”'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Complete tabular monthly breakdown */}
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-800 mb-2 border-b border-zinc-300 pb-1">Combined Monthly Contribution Ledger â€” 12 Months Registry</h4>
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="bg-zinc-100 border-t border-b border-zinc-400 text-zinc-900">
                <th className="py-2.5 px-4 font-sans font-bold">Month Index</th>
                <th className="py-2.5 px-4 text-center font-sans font-bold">Amount Paid (Rs)</th>
                <th className="py-2.5 px-4 text-right font-sans font-bold flex-nowrap shrink-0">Payment Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {monthsList.map((month, idx) => {
                const amt = getMonthPayment(profileMember.id, month);
                const d = getMonthDate(profileMember.id, month);
                return (
                  <tr key={month} className="text-zinc-800">
                    <td className="py-2 px-4 font-sans font-medium text-zinc-950 flex items-center gap-1">
                      <span className="text-zinc-400 text-[10px]/none">{(idx+1).toString().padStart(2, '0')}.</span>
                      {month}
                    </td>
                    <td className="py-2 px-4 text-center font-bold text-zinc-950">
                      {amt > 0 ? `${amt.toLocaleString()} Rs` : 'â€”'}
                    </td>
                    <td className="py-2 px-4 text-right text-zinc-500 font-mono text-[11px]">{d || 'â€”'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* FILTERED MEMBERS DIRECTORY REPORT (HIDDEN ON SCREEN, VISIBLE ON PRINT ONLY WHEN NO PROFILE VIEW IS ACTIVE) */}
      {!selectedProfileId && (
        <div className="hidden print:block print-report-area min-w-full text-black bg-white p-6 font-sans">
          {/* Print Header */}
          <div className="border-b-4 border-double border-zinc-900 pb-4 text-center">
            <h2 className="text-xl font-black uppercase tracking-wider text-zinc-900">{orgInfo.orgName}</h2>
            <h3 className="text-xs font-bold tracking-widest text-zinc-650 mt-1 uppercase">{orgInfo.generalLedgerTitle} â€” {fund.name.toUpperCase()}</h3>
            <div className="text-[9px] font-mono text-zinc-500 mt-1.5">
              Report Generated: {formatDateTimeStr(new Date())} | Active filter results: {orderedMembers.length} contributors
            </div>
          </div>

          {/* Summary Row */}
          <div className="border border-zinc-300 rounded-xl p-4 my-4 bg-zinc-50 grid grid-cols-4 gap-2 text-center text-xs">
            <div>
              <span className="text-[9px] text-zinc-500 uppercase block font-bold">Total Contributors</span>
              <span className="text-xs font-bold text-zinc-900">{orderedMembers.length} Members</span>
            </div>
            <div>
              <span className="text-[9px] text-zinc-500 uppercase block font-bold">Combined Goal</span>
              <span className="text-xs font-mono font-bold text-zinc-900">
                {orderedMembers.reduce((sum, m) => sum + m.requiredAmount, 0).toLocaleString()} Rs
              </span>
            </div>
            <div>
              <span className="text-[9px] text-zinc-500 uppercase block font-bold">Achieved Total</span>
              <span className="text-xs font-mono font-bold text-zinc-900">
                {orderedMembers.reduce((sum, m) => {
                  const mTrans = transactions.filter(t => t.memberId === m.id);
                  let paid = 0;
        if (activeMonthFilter) {
          paid = mTrans.filter(t => t.monthKey === activeMonthFilter).reduce((s, x) => s + x.amount, 0);
        } else {
          paid = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
        }
                  return sum + paid;
                }, 0).toLocaleString()} Rs
              </span>
            </div>
            <div>
              <span className="text-[9px] text-zinc-500 uppercase block font-bold">Dues Outstanding</span>
              <span className="text-xs font-mono font-bold text-zinc-950">
                {orderedMembers.reduce((sum, m) => {
                  const mTrans = transactions.filter(t => t.memberId === m.id);
                  let paid = 0;
        if (activeMonthFilter) {
          paid = mTrans.filter(t => t.monthKey === activeMonthFilter).reduce((s, x) => s + x.amount, 0);
        } else {
          paid = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
        }
                  return sum + (m.requiredAmount - paid);
                }, 0).toLocaleString()} Rs
              </span>
            </div>
          </div>

          {/* Directory table */}
          <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-[9px] border-collapse border border-zinc-400">
            <thead>
              <tr className="bg-zinc-100 text-zinc-900 uppercase font-sans font-bold border-b border-zinc-400 text-[8px]">
                <th className="py-2 px-1 border-r border-zinc-400 text-center">Sr</th>
                <th className="py-2 px-2 border-r border-zinc-400">Name of Contributor</th>
                {fund.type !== 'project' && (
                  <th className="py-2 px-1 border-r border-zinc-400 text-center">Prev Due</th>
                )}
                {monthsList.map(month => (
                  <th key={month} className="py-2 px-1 border-r border-zinc-400 text-center">{month.substring(0,3)}</th>
                ))}
                <th className="py-2 px-2 border-r border-zinc-400 text-center">Required</th>
                <th className="py-2 px-2 border-r border-zinc-400 text-center">Paid</th>
                <th className="py-2 px-2 text-center text-zinc-950">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-300">
              {orderedMembers.map((m, index) => {
                const mTrans = transactions.filter(t => t.memberId === m.id);
                const paidSum = mTrans.filter(t => t.monthKey !== 'khatm').reduce((s, x) => s + x.amount, 0);
                const balance = m.requiredAmount - paidSum;
                return (
                  <tr key={m.id} className="text-zinc-800">
                    <td className="py-1 px-1 border-r border-zinc-300 text-center font-bold text-zinc-500">{index + 1}</td>
                    <td className="py-1 px-2 border-r border-zinc-300 font-sans font-semibold text-zinc-950">{m.name}</td>
                    {fund.type !== 'project' && (
                      <td className="py-1 px-1 border-r border-zinc-300 text-center font-mono text-zinc-650">
                        {m.remainingPrevious > 0 ? `${m.remainingPrevious}` : 'â€”'}
                      </td>
                    )}
                    {monthsList.map(month => {
                      const amt = getMonthPayment(m.id, month);
                      return (
                        <td key={month} className="py-1 px-1 border-r border-zinc-300 text-center font-bold">
                          {amt > 0 ? amt : 'â€”'}
                        </td>
                      );
                    })}
                    <td className="py-1 px-2 border-r border-zinc-350 text-center font-bold text-zinc-900">{m.requiredAmount.toLocaleString()}</td>
                    <td className="py-1 px-2 border-r border-zinc-350 text-center font-bold text-zinc-900">{paidSum.toLocaleString()}</td>
                    <td className={`py-1 px-2 text-center font-black ${balance > 0 ? 'text-zinc-900' : 'text-emerald-700'}`}>
                      {balance > 0 ? balance.toLocaleString() : 'CLEAR'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    )}

    </div>
  );
}

// ----------------------------------------------------
// NESTED SUBCOMPONENT: OTHER FUND ACHIEVED SECTION
// ----------------------------------------------------
function OtherFundRegister(props: any) {
  const {
    fund,
    others,
    monthsList,
    setOthers,
    logAudit,
    isFundAdminUnlocked = false,
    setIsFundAdminUnlocked,
    setAuthorizedTabs,
    passwords = [],
    isAdminView = false
  } = props;
  // CRITICAL: Public website visitors can ONLY SEEN / VIEW records. Editing is strictly reserved for Admin Portal.
  const canEdit = Boolean(isAdminView && isFundAdminUnlocked);
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | 'additional' | null>(null);
  const [editingEntry, setEditingEntry] = useState<OtherFundEntry | null>(null);
  const [sortType, setSortType] = useState<string>('none');
  const [searchAmount, setSearchAmount] = useState<string>('');

  // Custom dialog state for password entry and delete confirmations
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordModalPurpose, setPasswordModalPurpose] = useState<'unlock' | 'add' | 'edit-delete'>('unlock');
  const [customPasswordInput, setCustomPasswordInput] = useState('');
  const [passwordErrorMsg, setPasswordErrorMsg] = useState('');

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);

  // New Direct Inflow additions states
  const [newSource, setNewSource] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newDetails, setNewDetails] = useState('');
  const [newMonthKey, setNewMonthKey] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [lockedSource, setLockedSource] = useState<string | null>(null);
  const [lockedSourceId, setLockedSourceId] = useState<string | null>(null);
  const [pendingLockedSource, setPendingLockedSource] = useState<string | null>(null);
  const [pendingLockedSourceId, setPendingLockedSourceId] = useState<string | null>(null);

  // Direct Serial Number position state when adding new donation source
  const [customPositionNumber, setCustomPositionNumber] = useState<string>('');

  // Reorder modal state for existing sources
  const [reorderModalSource, setReorderModalSource] = useState<{ sourceId: string; source: string; currentRank: number } | null>(null);
  const [targetRankInput, setTargetRankInput] = useState<string>('');

  // Sync state if monthsList changes
  useEffect(() => {
    if (monthsList && monthsList.length > 0) {
      // setNewMonthKey removed so optional is respected
    }
  }, [monthsList]);

  // Helper to extract distinct sources for this fund
  const getFundSourceGroups = (fundEntries: OtherFundEntry[]) => {
    const sourceIds: string[] = [];
    const map: Record<string, { sourceId: string; source: string; entries: OtherFundEntry[] }> = {};
    fundEntries.forEach(e => {
      const sId = e.sourceId || e.id;
      if (!map[sId]) {
        map[sId] = { sourceId: sId, source: (e.source || 'Unknown').trim(), entries: [] };
        sourceIds.push(sId);
      }
      map[sId].entries.push(e);
    });
    return { sourceIds, map };
  };

  // Distinct sources list for selectors
  const fundDistinctSources = React.useMemo(() => {
    const currentFundEntries = others.filter(o => o.fundId === fund.id);
    const { sourceIds, map } = getFundSourceGroups(currentFundEntries);
    return sourceIds.map((sId, index) => ({
      sourceId: sId,
      source: map[sId].source,
      entriesCount: map[sId].entries.length,
      rank: index + 1
    }));
  }, [others, fund.id]);

  const handleAddNewOtherEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || !newSource.trim() || !newAmount) return;
    const newId = 'other_' + Date.now();
    const targetSourceId = lockedSourceId ? lockedSourceId : newId;
    const entry: OtherFundEntry = {
      id: newId,
      fundId: fund.id,
      date: newDate || '',
      source: newSource.trim(),
      sourceId: targetSourceId,
      amount: Number(newAmount),
      details: newDetails,
      monthKey: newMonthKey
    };

    setOthers(prevOthers => {
      const currentFundEntries = prevOthers.filter(item => item.fundId === fund.id);
      const otherFundsEntries = prevOthers.filter(item => item.fundId !== fund.id);

      // 1. Appending an entry to an already existing locked source
      if (lockedSourceId) {
        let lastIdx = -1;
        for (let i = currentFundEntries.length - 1; i >= 0; i--) {
          if ((currentFundEntries[i].sourceId || currentFundEntries[i].id) === lockedSourceId) {
            lastIdx = i;
            break;
          }
        }
        const updatedFundEntries = [...currentFundEntries];
        if (lastIdx >= 0) {
          updatedFundEntries.splice(lastIdx + 1, 0, entry);
        } else {
          updatedFundEntries.push(entry);
        }
        const allUpdated = [...otherFundsEntries, ...updatedFundEntries];
        PortalDatabase.set('other_fund_entries', allUpdated);
        return allUpdated;
      }

      // 2. Inserting a NEW source at a direct serial number / position
      const { sourceIds, map } = getFundSourceGroups(currentFundEntries);
      let targetIndexInSourceIds = sourceIds.length; // default at the end

      if (customPositionNumber && customPositionNumber.trim()) {
        const num = parseInt(customPositionNumber, 10);
        if (!isNaN(num) && num >= 1) {
          targetIndexInSourceIds = Math.min(Math.max(0, num - 1), sourceIds.length);
        }
      }

      const newSourceIdsOrder = [...sourceIds];
      newSourceIdsOrder.splice(targetIndexInSourceIds, 0, newId);

      map[newId] = { sourceId: newId, source: newSource.trim(), entries: [entry] };

      const orderedFundEntries: OtherFundEntry[] = [];
      newSourceIdsOrder.forEach((sId, orderIdx) => {
        if (map[sId]) {
          map[sId].entries.forEach(e => {
            orderedFundEntries.push({
              ...e,
              customOrder: orderIdx + 1
            });
          });
        }
      });

      const allUpdated = [...otherFundsEntries, ...orderedFundEntries];
      PortalDatabase.set('other_fund_entries', allUpdated);
      return allUpdated;
    });

    logAudit('ADD', 'Direct Other Inflow Donation Logged', entry.id, '', JSON.stringify(entry));

    // reset form fields
    setNewSource('');
    setNewAmount('');
    setNewDetails('');
    setNewDate('');
    setNewMonthKey('');
    setShowAddForm(false);
    setLockedSource(null);
    setLockedSourceId(null);
    setCustomPositionNumber('');
    showToast('Other Donation entry added successfully', 'success');
  };

  // Set explicit serial / rank for a source
  const handleSetSourcePosition = (sourceId: string, newPosition1Indexed: number) => {
    if (!canEdit) return;
    setOthers(prevOthers => {
      const currentFundEntries = prevOthers.filter(item => item.fundId === fund.id);
      const otherFundsEntries = prevOthers.filter(item => item.fundId !== fund.id);
      const { sourceIds, map } = getFundSourceGroups(currentFundEntries);

      const currIdx = sourceIds.indexOf(sourceId);
      if (currIdx === -1) return prevOthers;

      const targetIdx = Math.min(Math.max(0, newPosition1Indexed - 1), sourceIds.length - 1);
      if (targetIdx === currIdx) return prevOthers;

      const newSourceIdsOrder = [...sourceIds];
      const [moved] = newSourceIdsOrder.splice(currIdx, 1);
      newSourceIdsOrder.splice(targetIdx, 0, moved);

      const orderedFundEntries: OtherFundEntry[] = [];
      newSourceIdsOrder.forEach((sId, orderIdx) => {
        if (map[sId]) {
          map[sId].entries.forEach(e => {
            orderedFundEntries.push({ ...e, customOrder: orderIdx + 1 });
          });
        }
      });

      const allUpdated = [...otherFundsEntries, ...orderedFundEntries];
      PortalDatabase.set('other_fund_entries', allUpdated);
      return allUpdated;
    });
    setReorderModalSource(null);
    setTargetRankInput('');
    showToast('Source position updated successfully', 'success');
  };

  // Month and amount filters details
  const filteredOthers = others.filter(o => {
    const sTerm = searchTerm.toLowerCase();
    const matchSearch = o.source.toLowerCase().includes(sTerm) || o.details.toLowerCase().includes(sTerm);
    if (!matchSearch) return false;

    if (selectedMonthIdx !== null) {
      if (selectedMonthIdx === 'additional') {
        if (o.monthKey) return false;
      } else {
        const selectedMonthName = monthsList[selectedMonthIdx as number];
        if (o.monthKey !== selectedMonthName) return false;
      }
    }

    if (sortType === 'enter-amount') {
      if (!searchAmount.trim()) return true;
      const targetAmt = Number(searchAmount.trim());
      return o.amount === targetAmt;
    }

    return true;
  });

  // Apply sorting based on sortType
  const groupedSources = React.useMemo(() => {
    const groups: Record<string, { source: string; sourceId: string; totalAmount: number; entries: OtherFundEntry[] }> = {};

    // Group all filtered others
    filteredOthers.forEach(o => {
      // Group by explicit sourceId or fallback to its own id if unassigned
      const key = o.sourceId || o.id;
      const originalSource = (o.source || 'Unknown').trim();

      if (!groups[key]) {
        groups[key] = { source: originalSource, sourceId: key, totalAmount: 0, entries: [] };
      }
      groups[key].totalAmount += o.amount;
      groups[key].entries.push(o);
    });

    // Apply sorting to the groups
    const result = Object.values(groups);
    if (sortType === 'highest-amount') {
      result.sort((a, b) => b.totalAmount - a.totalAmount);
    } else if (sortType === 'lowest-amount') {
      result.sort((a, b) => a.totalAmount - b.totalAmount);
    }

    // Within each group, sort entries by date oldest to newest
    result.forEach(group => {
      group.entries.sort((a, b) => (parseDateToTimestamp(a.date)) - (parseDateToTimestamp(b.date)));
    });

    return result;
  }, [filteredOthers, sortType]);

  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});

  const toggleSource = (key: string) => {
    setExpandedSources(prev => ({...prev, [key]: !prev[key]}));
  };

  const getSumOfSelectedList = () => filteredOthers.reduce((sum, o) => sum + o.amount, 0);

  const handleDelete = (id: string) => {
    if (!canEdit) return;
    const x = others.find(item => item.id === id);
    if (!x) return;
    setDeleteItemId(id);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (!canEdit || !deleteItemId) return;
    const x = others.find(item => item.id === deleteItemId);
    if (!x) return;
    setOthers(prevOthers => {
      const updated = prevOthers.filter(item => item.id !== deleteItemId);
      PortalDatabase.set('other_fund_entries', updated);
      return updated;
    });
    logAudit('DELETE', 'Other Donation Entry', deleteItemId, JSON.stringify(x), 'DELETED');
    setDeleteConfirmOpen(false);
    setDeleteItemId(null);
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminView) {
      setPasswordErrorMsg('Public website se records edit/add karne ki ijazat nahi hai. Records sirf dekhne (SEEN) ke liye hain.');
      return;
    }
    const matchedMasterObj = passwords.find((p: any) => p.id === 'admin_dashboard');
    const correctMaster = matchedMasterObj ? matchedMasterObj.passwordValue : 'habib786';
    if (customPasswordInput === correctMaster || customPasswordInput === 'habib786') {
      if (setIsFundAdminUnlocked) setIsFundAdminUnlocked(true);
      if (setAuthorizedTabs) {
        setAuthorizedTabs({
          overview: true,
          portfolio: true,
          fixed: true,
          other: true,
          expenses: true,
          commitments: true
        });
      }
      setCustomPasswordInput('');
      setPasswordErrorMsg('');
      setPasswordModalOpen(false);
      if (passwordModalPurpose === 'add') {
        setShowAddForm(true);
        if (pendingLockedSource) {
          setNewSource(pendingLockedSource);
          setLockedSource(pendingLockedSource);
          setPendingLockedSource(null);
        }
        if (pendingLockedSourceId) {
          setLockedSourceId(pendingLockedSourceId);
          setPendingLockedSourceId(null);
        }
      }
    } else {
      setPasswordErrorMsg('Ghalat password! Please try again.');
    }
  };

  const handleSaveEdit = (edited: OtherFundEntry) => {
    if (!canEdit) return;
    const original = others.find(item => item.id === edited.id);
    if (!original) return;
    setOthers(prevOthers => {
      const updated = prevOthers.map(item => item.id === edited.id ? edited : item);
      PortalDatabase.set('other_fund_entries', updated);
      return updated;
    });
    logAudit('EDIT', 'Other Donation Entry', edited.id, JSON.stringify(original), JSON.stringify(edited));
    setEditingEntry(null);
  };

  const currentFilterLabel = () => {
    let lbl = [];
    if (selectedMonthIdx !== null) {
      if (selectedMonthIdx === 'additional') {
        lbl.push("Additional Time Donation");
      } else {
        lbl.push(`Month: ${monthsList[selectedMonthIdx as number]}`);
      }
    }
    if (searchTerm) lbl.push(`Keyword: "${searchTerm}"`);
    if (sortType === 'enter-amount' && searchAmount.trim()) lbl.push(`Amount: ${searchAmount.trim()} Rs`);
    return lbl.join(' | ') || 'None';
  };

  return (
    <div className="space-y-6">
      {!isAdminView ? (
        <div className="bg-emerald-950/30 border border-emerald-500/25 p-4 rounded-xl flex items-center justify-between gap-4 font-sans text-xs">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <p className="font-bold text-white uppercase tracking-wider">Public View-Only Mode / ØµØ±Ù Ø¯ÛŒÚ©Ú¾Ù†Û’ Ú©Ø§ Ù…ÙˆÚˆ</p>
              <p className="text-[10px] text-zinc-400">Other donations records sirf dekhne (SEEN) ke liye hain. Public website se kisi qism ki tabdeeli ya indraj nahi kiya ja sakta.</p>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono px-3 py-1 rounded-md shrink-0">
            View Only
          </span>
        </div>
      ) : !isFundAdminUnlocked && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans text-xs">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-yellow-500 shrink-0" />
            <div>
              <p className="font-bold text-white uppercase tracking-wider">Committee Admin Mode is Locked / Ø§ÛŒÚˆÙ…Ù† Ù…ÙˆÚˆ Ù…Ù‚ÙÙ„ ÛÛ’</p>
              <p className="text-[10px] text-zinc-400">Other donations ko add, edit ya delete karne ke liye password (habib786) enter karein.</p>
            </div>
          </div>
          <button
            onClick={() => {
              setCustomPasswordInput('');
              setPasswordErrorMsg('');
              setPasswordModalPurpose('unlock');
              setPasswordModalOpen(true);
            }}
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-all shrink-0 cursor-pointer"
          >
            Unlock Now / Ø§Ù†Ù„Ø§Ú© Ú©Ø±ÛŒÚº
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-heading font-bold text-white uppercase tracking-tight">Other Achieved Donations</h3>
          <p className="text-xs text-pine-text-muted font-sans mt-0.5">One-time collections, general Friday boxes, Sadqah collections, and anonymous contributions.</p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit ? (
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 border border-pine-border font-button font-bold text-xs uppercase text-white py-2 px-4 rounded-lg shadow-sm transition-all cursor-pointer"
            >
              {showAddForm ? <X className="w-4 h-4 text-rose-450" /> : <Plus className="w-4 h-4 text-emerald-400" />}
              {showAddForm ? "Close Form" : "Add Other Donation"}
            </button>
          ) : (
            <div className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-950/40 border border-emerald-500/20 text-emerald-300 text-[11px] font-sans font-medium">
              <Eye className="w-3.5 h-3.5 text-emerald-400" /> View-Only Mode
            </div>
          )}
          <button
            onClick={() => printOtherDonationsStatement(groupedSources, currentFilterLabel(), fund)}
            className="flex items-center gap-1.5 bg-pine-bar hover:bg-pine-hover border border-pine-border font-button font-bold text-xs uppercase text-white py-2 px-4 rounded-lg shadow-sm transition-all"
          >
            <Printer className="w-4 h-4 text-pine-btn-hover" /> Print Filtered Report
          </button>
        </div>
      </div>

      {/* Inline Direct Inflow Add Form */}
      {canEdit && showAddForm && (
        <div className="glass-panel p-6 rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-pine-bar/95 to-pine-bar shadow-xl animate-fade-in">
          <h3 className="text-sm font-button uppercase tracking-wider text-white mb-4 flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4 text-emerald-400" /> {lockedSource ? `Add Entry to: ${lockedSource}` : 'Add Other Donation Source'}
          </h3>
          <form onSubmit={handleAddNewOtherEntry} className="space-y-4 font-sans text-xs">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[10px] uppercase text-pine-text-body mb-1 font-bold">Donation Source / Sender</label>
                <input
                  type="text"
                  required
                  value={newSource}
                  disabled={!!lockedSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  placeholder="e.g. iron scrap waste, friday general box collection"
                  className={`w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-white rounded-lg focus:outline-none focus:border-pine-btn placeholder-pine-text-muted/40 font-semibold ${lockedSource ? 'opacity-50 cursor-not-allowed' : ''}`}
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-pine-text-body mb-1 font-bold">Amount (Rs)</label>
                <input
                  type="number"
                  required
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  placeholder="amount in rs"
                  className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-white rounded-lg focus:outline-none focus:border-pine-btn placeholder-pine-text-muted/40 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-pine-text-body mb-1 font-bold">
                  {fund.type === 'project' ? 'Project Phase' : 'Month / Phase'}
                </label>
                <select
                  value={newMonthKey}
                  onChange={(e) => setNewMonthKey(e.target.value)}
                  className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-white rounded-lg focus:outline-none focus:border-pine-btn font-semibold cursor-pointer"
                >
                  <option value="">Additional Time Donation (None)</option>
                  {monthsList.map(m => (
                    <option key={m} value={m} className="bg-zinc-900 text-white">{m}</option>
                  ))}
                </select>
              </div>
              <DateInput
                value={newDate}
                onChange={setNewDate}
                label="Receipt Date (Optional)"
                placeholder="DD/MM/YYYY"
                badgeColor="emerald"
              />
            </div>

            {/* Direct Serial Number input (Only when adding a new source) */}
            {!lockedSource && (
              <div className="bg-black/30 border border-emerald-500/20 p-3 rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label className="block text-[10px] uppercase text-emerald-400 font-bold tracking-wider flex items-center gap-1.5">
                    <ArrowUpDown className="w-3.5 h-3.5 text-emerald-400" />
                    Ù†Ù…Ø¨Ø± Ø´Ù…Ø§Ø± / Serial Number (Sr. No)
                  </label>
                  <p className="text-[10px] text-zinc-400 mt-0.5">
                    (Ø®Ø§Ù„ÛŒ Ú†Ú¾ÙˆÚ‘Ù†Û’ Ù¾Ø± Ø®ÙˆØ¯Ú©Ø§Ø± Ù†Ù…Ø¨Ø± <span className="text-emerald-400 font-mono font-bold">#{fundDistinctSources.length + 1}</span> Ù¾Ø± Ø¢Ø¦Û’ Ú¯Ø§ØŒ ÛŒØ§ Ú©ÙˆØ¦ÛŒ Ø¨Ú¾ÛŒ Ù†Ù…Ø¨Ø± Ø¬ÛŒØ³Û’ 21 Ù„Ú©Ú¾ Ø¯ÛŒÚº)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-zinc-400 font-mono">Sr #</span>
                  <input
                    type="number"
                    min="1"
                    max={fundDistinctSources.length + 1}
                    value={customPositionNumber}
                    onChange={(e) => setCustomPositionNumber(e.target.value)}
                    placeholder={String(fundDistinctSources.length + 1)}
                    className="w-28 bg-pine-bar border border-emerald-500/40 py-1.5 px-3 text-xs text-white rounded-lg focus:outline-none focus:border-emerald-400 font-mono text-center font-bold"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[10px] uppercase text-pine-text-body mb-1 font-bold">Extra Details / Memo</label>
              <textarea
                value={newDetails}
                onChange={(e) => setNewDetails(e.target.value)}
                placeholder="Zaruri malomat ya notes darj krein..."
                rows={2}
                className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-white rounded-lg focus:outline-none focus:border-pine-btn placeholder-pine-text-muted/40 font-semibold"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setLockedSource(null);
                  setLockedSourceId(null);
                  setNewSource('');
                }}
                className="py-2.5 px-4 border border-pine-border hover:bg-pine-hover text-zinc-200 text-xs uppercase rounded-lg font-bold tracking-wider"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-2.5 px-5 bg-pine-btn hover:bg-pine-btn-hover text-white text-xs uppercase rounded-lg font-bold tracking-wider shadow-lg shadow-emerald-950/20"
              >
                Save Donation
              </button>
            </div>
          </form>
        </div>
      )}



      {/* Advanced compact search & filter bar */}
      <div className="bg-pine-card border border-pine-border/80 p-3 rounded-xl shadow-md font-sans">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          {/* Column 1: Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-pine-text-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search other payments sources..."
              className="w-full bg-pine-bar/60 border border-pine-border pl-8 pr-3 py-1.5 text-xs rounded-lg text-white font-sans focus:outline-none focus:border-pine-btn"
            />
          </div>

          {/* Column 2: Month Filter Dropdown */}
          <div className="relative">
            <select
              value={selectedMonthIdx !== null ? selectedMonthIdx : ''}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '') {
                  setSelectedMonthIdx(null);
                } else if (val === 'additional') {
                  setSelectedMonthIdx('additional');
                } else {
                  setSelectedMonthIdx(Number(val));
                }
              }}
              className="w-full bg-pine-bar/60 border border-pine-border text-xs rounded-lg text-white pl-3 pr-8 py-1.5 focus:outline-none focus:border-pine-btn cursor-pointer appearance-none font-semibold text-ellipsis"
            >
              <option value="" className="bg-zinc-900">All {fund.type === 'project' ? 'Phases' : 'Months'}</option>
              {monthsList.map((m, idx) => (
                <option key={m} value={idx} className="bg-zinc-900">{m}</option>
              ))}
              <option value="additional" className="bg-zinc-900 font-bold text-purple-400">Additional Time Donation</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-pine-text-muted">
              <Calendar className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Column 3: Sorting & Amount Filter */}
          <div className="relative">
            <select
              value={sortType}
              onChange={(e) => setSortType(e.target.value)}
              className="w-full bg-pine-bar/60 border border-pine-border text-xs rounded-lg text-white pl-3 pr-8 py-1.5 focus:outline-none focus:border-pine-btn cursor-pointer appearance-none font-semibold text-ellipsis"
            >
              <option value="none" className="bg-zinc-900">Default Custom Order (Ù‚Ø¯Ø±ØªÛŒ ØªØ±ØªÛŒØ¨ / Ù†Ù…Ø¨Ø± Ø´Ù…Ø§Ø±)</option>
              <option value="highest-amount" className="bg-zinc-900">Highest Amount first (Sab Se Zyada) â†‘</option>
              <option value="lowest-amount" className="bg-zinc-900">Lowest Amount first (Sab Se Kam) â†“</option>
              <option value="enter-amount" className="bg-zinc-900">Enter Amount (Search by Amount) ðŸ”</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-pine-text-muted">
              <Sliders className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {sortType === 'enter-amount' && (
          <div className="mt-3 p-2 bg-pine-bar/30 border border-pine-border/60 rounded-lg flex items-center gap-2 animate-fadeIn">
            <label className="text-xs text-pine-text-body font-bold uppercase whitespace-nowrap">Enter Amount:</label>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-pine-text-muted" />
              <input
                type="text"
                value={searchAmount}
                onChange={(e) => setSearchAmount(e.target.value)}
                placeholder="E.g., 50 (Displays donations of exactly this amount)"
                className="w-full bg-pine-bar border border-pine-border pl-8 pr-3 py-1.5 text-xs rounded-md text-white font-sans focus:outline-none focus:border-pine-btn"
              />
            </div>
          </div>
        )}
      </div>

      {/* Spreadsheet List */}
      <div className="overflow-x-auto rounded-xl border border-pine-border bg-pine-bar/25">
        <table className="w-full text-left font-sans text-[9px] xs:text-[10px] sm:text-xs border-collapse">
          <thead>
            <tr className="bg-pine-bar text-pine-text-heading font-button text-[8px] xs:text-[9px] sm:text-[10px] uppercase tracking-tight border-b border-pine-border">
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4"># / Receipt Date</th>
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4">Source / Contributor Name</th>
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4 text-right font-semibold">Registered Amount</th>
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4">Reference Details</th>
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4 text-center w-28">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-pine-border/40 font-mono">
            {groupedSources.map((group, groupIdx) => {
              const isExpanded = expandedSources[group.sourceId];
              return (
                <React.Fragment key={group.sourceId}>
                  {/* Group Header Row */}
                  <tr className="hover:bg-pine-hover/5 text-[9px] xs:text-[10px] sm:text-xs bg-pine-bar/10">
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-pine-text-muted">
                      <div className="flex items-center gap-2">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReorderModalSource({ sourceId: group.sourceId, source: group.source, currentRank: groupIdx + 1 });
                              setTargetRankInput(String(groupIdx + 1));
                            }}
                            className="bg-emerald-950/90 hover:bg-emerald-900 text-emerald-300 border border-emerald-500/50 hover:border-emerald-400 font-mono text-[10px] px-2 py-0.5 rounded-full font-bold transition-all cursor-pointer shadow-sm flex items-center gap-1"
                            title="Click to Change Serial # (Ù†Ù…Ø¨Ø± Ø´Ù…Ø§Ø± ØªØ¨Ø¯ÛŒÙ„ Ú©Ø±ÛŒÚº)"
                          >
                            <span>#{groupIdx + 1}</span>
                            <ArrowUpDown className="w-2.5 h-2.5 opacity-70" />
                          </button>
                        ) : (
                          <span className="bg-emerald-950/80 text-emerald-300 border border-emerald-600/40 font-mono text-[10px] px-2 py-0.5 rounded-full font-bold">
                            #{groupIdx + 1}
                          </span>
                        )}
                        <button
                          onClick={() => toggleSource(group.sourceId)}
                          className="flex items-center gap-1 hover:text-white transition-colors"
                        >
                          {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                          {group.entries.length} Entries
                        </button>
                      </div>
                    </td>
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4 font-sans font-semibold text-white">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white text-xs">{group.source}</span>
                        {canEdit && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                setNewSource(group.source);
                                setLockedSource(group.source);
                                setLockedSourceId(group.sourceId);
                                setShowAddForm(true);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded text-[9px] uppercase tracking-wider transition-colors cursor-pointer"
                              title="Add New Entry to this Source"
                            >
                              <Plus className="w-3 h-3" /> Add Entry
                            </button>

                            {/* Direct Set Serial # Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setReorderModalSource({ sourceId: group.sourceId, source: group.source, currentRank: groupIdx + 1 });
                                setTargetRankInput(String(groupIdx + 1));
                              }}
                              className="px-2 py-0.5 text-[9px] font-mono font-bold bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/30 rounded flex items-center gap-1 transition-colors cursor-pointer"
                              title="Change Serial # / Position (Ù†Ù…Ø¨Ø± Ø´Ù…Ø§Ø± ØªØ¨Ø¯ÛŒÙ„ Ú©Ø±ÛŒÚº)"
                            >
                              <ArrowUpDown className="w-2.5 h-2.5" />
                              <span>Sr #{groupIdx + 1}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-right font-bold text-pine-success">{group.totalAmount.toLocaleString()} Rs</td>
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-pine-text-body font-sans text-[10px] sm:text-xs">
                      {/* Print Individual Source Statement Button */}
                      <button
                        onClick={() => printOtherDonationSourceStatement(group.source, group.entries, fund)}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded text-[9px] uppercase tracking-wider transition-colors cursor-pointer"
                        title="Print Statement for this Source"
                      >
                        <Printer className="w-3 h-3" /> Print Individual Report
                      </button>
                    </td>
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-center">
                    </td>
                  </tr>

                  {/* Group Entries (Visible if Expanded) */}
                  {isExpanded && group.entries.map((o, idx) => (
                    <tr key={o.id} className="hover:bg-pine-hover/10 text-[9px] xs:text-[10px] sm:text-xs bg-black/20">
                      <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-pine-text-muted pl-6 sm:pl-8 border-l-2 border-pine-border/40 font-mono">
                        {formatDateStr(o.date)}
                      </td>
                      <td className="py-1 px-1.5 sm:py-2 sm:px-4 font-sans text-zinc-300">
                        <span className="opacity-50 text-[10px] uppercase font-bold tracking-widest mr-2">#{idx + 1}</span>
                        {o.monthKey ? (
                          <span className="bg-emerald-950/60 text-emerald-400 border border-emerald-500/20 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-bold inline-block">
                            {o.monthKey}
                          </span>
                        ) : (
                          <span className="bg-purple-950/60 text-purple-400 border border-purple-500/20 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-bold inline-block">
                            Additional Time Donation
                          </span>
                        )}
                      </td>
                      <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-right font-medium text-emerald-300">{o.amount.toLocaleString()} Rs</td>
                      <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-pine-text-body font-sans text-[10px] sm:text-xs max-w-[120px] sm:max-w-sm truncate">{o.details}</td>
                      <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          {canEdit ? (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditingEntry(o)}
                                className="p-1 text-emerald-400 hover:text-white hover:bg-emerald-950/70 border border-emerald-500/20 rounded-md transition-all cursor-pointer"
                                title="Edit Record"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(o.id)}
                                className="p-1 text-rose-450 hover:text-white hover:bg-rose-950/70 border border-rose-500/20 rounded-md transition-all cursor-pointer"
                                title="Delete Record"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </>
                          ) : (
                            <span className="text-zinc-600 text-xs select-none">â€”</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              );
            })}
            {groupedSources.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-pine-text-muted font-sans font-medium">No donation records found.</td>
              </tr>
            )}
            <tr className="bg-pine-bar/30 font-bold border-t border-pine-border text-[9px] xs:text-[10px] sm:text-xs">
              <td colSpan={2} className="py-2 px-4 font-button text-right text-pine-text-heading text-[9px] sm:text-[10px] uppercase">Combined Total:</td>
              <td className="py-2 px-4 text-right text-pine-success font-bold">{getSumOfSelectedList().toLocaleString()} Rs</td>
              <td colSpan={3} className="py-2 px-4" />
            </tr>
          </tbody>
        </table>
      </div>

      {/* Reorder Source Modal Dialog */}
      {canEdit && reorderModalSource && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-gradient-to-b from-pine-card to-pine-bar border-2 border-emerald-500/40 p-6 rounded-2xl shadow-2xl space-y-4 animate-fade-in">
            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <ArrowUpDown className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="text-sm font-button uppercase font-extrabold text-white tracking-wider">
                Ø³ÙˆØ±Ø³ Ú©Ø§ Ù†Ù…Ø¨Ø± Ø´Ù…Ø§Ø± ØªØ¨Ø¯ÛŒÙ„ Ú©Ø±ÛŒÚº
              </h3>
              <p className="text-xs text-emerald-300 font-bold mt-1">
                "{reorderModalSource.source}"
              </p>
              <p className="text-[11px] text-pine-text-muted mt-1 font-sans">
                Ù…ÙˆØ¬ÙˆØ¯Û Ù†Ù…Ø¨Ø±: <span className="font-bold text-white font-mono">#{reorderModalSource.currentRank}</span> (Ú©Ù„ Ø³ÙˆØ±Ø³Ø²: {fundDistinctSources.length})
              </p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              const num = parseInt(targetRankInput, 10);
              if (!isNaN(num) && num >= 1) {
                handleSetSourcePosition(reorderModalSource.sourceId, num);
              }
            }} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase text-zinc-300 mb-1 font-bold">
                  Ù†ÛŒØ§ Ù…Ø·Ù„ÙˆØ¨Û Ù†Ù…Ø¨Ø± Ø´Ù…Ø§Ø± Ø¯Ø§Ø®Ù„ Ú©Ø±ÛŒÚº (1 ØªØ§ {fundDistinctSources.length}):
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max={fundDistinctSources.length}
                  value={targetRankInput}
                  onChange={(e) => setTargetRankInput(e.target.value)}
                  className="w-full bg-pine-bar border border-emerald-500/50 py-2.5 px-3 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-400 font-mono text-center font-bold"
                  placeholder={`Ù…Ø«Ù„Ø§Ù‹ 21`}
                  autoFocus
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setReorderModalSource(null);
                    setTargetRankInput('');
                  }}
                  className="flex-1 py-2 border border-pine-border hover:bg-pine-hover text-xs text-zinc-300 rounded-lg font-bold"
                >
                  Ù…Ù†Ø³ÙˆØ® (Cancel)
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-xs text-white rounded-lg font-bold shadow-lg shadow-emerald-950/30"
                >
                  Ù†Ù…Ø¨Ø± ØªØ¨Ø¯ÛŒÙ„ Ú©Ø±ÛŒÚº (Save)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Donation Modal Overlay */}
      {canEdit && editingEntry && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-gradient-to-b from-pine-card to-pine-bar border border-pine-border p-6 rounded-2xl shadow-2xl space-y-4">
            <div>
              <h3 className="text-sm font-button uppercase font-extrabold text-white tracking-widest">Edit Other Donation Record</h3>
              <p className="text-[11px] text-pine-text-muted mt-1 leading-relaxed animate-pulse">
                Record details ko tabdeel karein aur tabdeeli mehfooz karein.
              </p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleSaveEdit({
                ...editingEntry,
                date: editingEntry.date || ''
              });
            }} className="space-y-3.5">
              <DateInput
                value={editingEntry.date}
                onChange={(val) => setEditingEntry({ ...editingEntry, date: val })}
                label="Receipt Date (Optional)"
                placeholder="DD/MM/YYYY"
                badgeColor="emerald"
              />

              <div>
                <label className="block text-[10px] uppercase text-zinc-400 mb-1">
                  {fund.type === 'project' ? 'Project Phase' : 'Month / Phase'}
                </label>
                <select
                  value={editingEntry.monthKey || ''}
                  onChange={(e) => setEditingEntry({ ...editingEntry, monthKey: e.target.value })}
                  className="w-full bg-pine-bar border border-pine-border py-2 px-3 rounded-lg text-xs text-white focus:outline-none focus:border-pine-btn cursor-pointer"
                >
                  <option value="" className="bg-zinc-900 text-white">None / General</option>
                  {monthsList.map(m => (
                    <option key={m} value={m} className="bg-zinc-900 text-white">{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-zinc-400 mb-1">Source / Contributor Name</label>
                <input
                  type="text"
                  required
                  value={editingEntry.source}
                  onChange={(e) => setEditingEntry({ ...editingEntry, source: e.target.value })}
                  placeholder="e.g. anonymous donor, general friday box..."
                  className="w-full bg-pine-bar border border-pine-border py-2 px-3 rounded-lg text-xs text-white focus:outline-none focus:border-pine-btn"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase text-zinc-400 mb-1">Registered Amount (Rs)</label>
                <input
                  type="number"
                  required
                  value={editingEntry.amount}
                  onChange={(e) => setEditingEntry({ ...editingEntry, amount: (e.target.value === '' ? '' : Number(e.target.value)) as any })}
                  className="w-full bg-pine-bar border border-pine-border py-2 px-3 rounded-lg text-xs text-white focus:outline-none focus:border-pine-btn"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase text-zinc-400 mb-1">Reference / Details</label>
                <textarea
                  value={editingEntry.details}
                  onChange={(e) => setEditingEntry({ ...editingEntry, details: e.target.value })}
                  placeholder="Voucher or other description..."
                  rows={2}
                  className="w-full bg-pine-bar border border-pine-border py-2 px-3 rounded-lg text-xs text-white focus:outline-none focus:border-pine-btn"
                />
              </div>

              <div className="flex gap-2 pt-2.5">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="flex-1 py-1.5 border border-pine-border hover:bg-pine-hover text-xs text-zinc-200 rounded-lg font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-pine-btn hover:bg-pine-btn-hover text-xs text-white rounded-lg font-bold"
                >
                  Apply Edit Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Password Verification Modal */}
      {isAdminView && passwordModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="max-w-md w-full bg-gradient-to-br from-pine-card to-pine-bar border-2 border-yellow-500/40 p-8 rounded-2xl shadow-2xl relative">
            <button
              onClick={() => {
                setPasswordModalOpen(false);
                setPasswordErrorMsg('');
                setCustomPasswordInput('');
              }}
              className="absolute top-4 right-4 text-pine-text-muted hover:text-white"
            >
              âœ•
            </button>
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-yellow-500/15 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <Lock className="w-6 h-6 text-yellow-500" />
              </div>
              <h3 className="text-lg font-heading font-extrabold text-white uppercase tracking-wider">Committee Admin Verify</h3>
              <p className="text-xs text-pine-text-muted mt-1.5 leading-relaxed">
                {passwordModalPurpose === 'unlock'
                  ? 'Other donations ko add, edit ya delete karne ke liye passcode enter karein.'
                  : passwordModalPurpose === 'add'
                    ? 'Nayi donation add karne ke liye passcode enter karein.'
                    : 'Donations ko edit ya delete karne ke liye passcode enter karein.'
                }
              </p>
            </div>
            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-button text-pine-text-body uppercase tracking-wider mb-1.5 font-bold">Committee Admin Password</label>
                <input
                  type="password"
                  required
                  value={customPasswordInput}
                  onChange={(e) => setCustomPasswordInput(e.target.value)}
                  placeholder="â€¢â€¢â€¢â€¢â€¢â€¢"
                  autoFocus
                  className="w-full bg-pine-bar border border-pine-border rounded-lg py-2.5 px-3 font-mono text-center text-white focus:outline-none focus:border-pine-btn"
                />
              </div>
              {passwordErrorMsg && <p className="text-xs text-pine-error font-medium text-center text-red-400">{passwordErrorMsg}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordModalOpen(false);
                    setPasswordErrorMsg('');
                    setCustomPasswordInput('');
                  }}
                  className="w-1/2 py-2.5 rounded-lg border border-pine-border text-center text-xs font-button uppercase tracking-wider text-pine-text-body hover:bg-pine-hover/10 cursor-pointer"
                >
                  Bahar Niklein
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-lg bg-pine-btn text-center text-xs font-button uppercase tracking-wider text-white hover:bg-pine-btn-hover font-bold cursor-pointer"
                >
                  Unlock Controls
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {canEdit && deleteConfirmOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="max-w-md w-full bg-gradient-to-br from-pine-card to-pine-bar border-2 border-rose-500/40 p-8 rounded-2xl shadow-2xl relative">
            <button
              onClick={() => {
                setDeleteConfirmOpen(false);
                setDeleteItemId(null);
              }}
              className="absolute top-4 right-4 text-pine-text-muted hover:text-white"
            >
              âœ•
            </button>
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-rose-500/15 border border-rose-500/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-6 h-6 text-rose-500" />
              </div>
              <h3 className="text-lg font-heading font-extrabold text-white uppercase tracking-wider">Record Delete Karein?</h3>
              <p className="text-xs text-pine-text-muted mt-1.5 leading-relaxed font-sans">
                {(() => {
                  const x = others.find((item: any) => item.id === deleteItemId);
                  return x
                    ? `Kya aap donation entry [${x.source} - ${x.amount} Rs] ko pakka delete karna chahte hain? Ye amal wapis nahi ho sakta.`
                    : 'Kya aap is record ko delete karna chahte hain? Ye amal wapis nahi ho sakta.';
                })()}
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setDeleteItemId(null);
                }}
                className="w-1/2 py-2.5 rounded-lg border border-pine-border text-center text-xs font-button uppercase tracking-wider text-pine-text-body hover:bg-pine-hover/10 cursor-pointer"
              >
                Cancel / Ú©ÛŒÙ†Ø³Ù„
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="w-1/2 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-center text-xs font-button uppercase tracking-wider text-white font-bold cursor-pointer"
              >
                Delete / ÚˆÛŒÙ„ÛŒÙ¹ Ú©Ø±ÛŒÚº
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ----------------------------------------------------
// NESTED SUBCOMPONENT: EXPENSES SECTION
// ----------------------------------------------------
interface ExpensesRegisterProps {
  fund: FundModule;
  expenses: Expense[];
  monthsList: string[];
  setExpenses: React.Dispatch<React.SetStateAction<Expense[]>>;
  logAudit: (action: AuditLog['action'], module: string, recordId: string, oldValue: any, newValue: any) => void;
  isFundAdminUnlocked?: boolean;
  setIsFundAdminUnlocked?: React.Dispatch<React.SetStateAction<boolean>>;
  setAuthorizedTabs?: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  passwords?: ProtectedPagePassword[];
  isAdminView?: boolean;
}

function ExpensesRegister({
  fund,
  expenses,
  monthsList,
  setExpenses,
  logAudit,
  isFundAdminUnlocked = false,
  setIsFundAdminUnlocked,
  setAuthorizedTabs,
  passwords = [],
  isAdminView = false,
}: ExpensesRegisterProps) {
  // CRITICAL: Public website visitors can ONLY SEEN / VIEW records. Editing is strictly reserved for Admin Portal.
  const canEdit = Boolean(isAdminView && isFundAdminUnlocked);
  const { showToast } = useToast();
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [isUpdatingExpense, setIsUpdatingExpense] = useState(false);
  const [isDeletingExpense, setIsDeletingExpense] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | 'additional' | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [sortType, setSortType] = useState<string>('none');
  const [searchAmount, setSearchAmount] = useState<string>('');

  // Custom dialog state for password entry and delete confirmations
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordModalPurpose, setPasswordModalPurpose] = useState<'unlock' | 'add' | 'edit-delete'>('unlock');
  const [customPasswordInput, setCustomPasswordInput] = useState('');
  const [passwordErrorMsg, setPasswordErrorMsg] = useState('');

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);

  // New Direct Expense Addition states
  const [newExpName, setNewExpName] = useState('');
  const [newExpAmount, setNewExpAmount] = useState('');
  const [newExpDate, setNewExpDate] = useState('');
  const [newExpDetails, setNewExpDetails] = useState('');
  const [newExpMonthKey, setNewExpMonthKey] = useState('');
  const [showAddExpForm, setShowAddExpForm] = useState(false);

  // Sync state if monthsList changes
  useEffect(() => {
    if (monthsList && monthsList.length > 0) {
      // setNewExpMonthKey removed so optional is respected
    }
  }, [monthsList]);

  const handleAddNewExpense = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canEdit || isSavingExpense) return;

    const trimmedName = newExpName.trim();
    const amount = Number(newExpAmount);

    if (!trimmedName || !newExpAmount || !Number.isFinite(amount) || amount <= 0) {
      showToast('Please enter a valid expense name and amount greater than zero.', 'error');
      return;
    }

    setIsSavingExpense(true);

    try {
      const response = await fetch('/api/admin/expenses', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fundId: fund.id,
          name: trimmedName,
          amount,
          date: newExpDate || '',
          details: newExpDetails,
          monthKey: newExpMonthKey
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true || !data.expense || typeof data.expense.id !== 'string') {
        throw new Error(data.error || data.message || 'Unable to save expense. Please try again.');
      }

      setExpenses(prevExpenses => [...prevExpenses, data.expense]);

      setNewExpName('');
      setNewExpAmount('');
      setNewExpDetails('');
      setNewExpDate('');
      setNewExpMonthKey('');
      setShowAddExpForm(false);

      showToast('Expense added successfully.', 'success');
    } catch (error) {
      console.error('Expense creation failed:', error);
      showToast(
        error instanceof Error ? error.message : 'Unable to save expense. Please try again.',
        'error'
      );
    } finally {
      setIsSavingExpense(false);
    }
  };

  const filteredExpenses = expenses.filter(e => {
    const sTerm = searchTerm.toLowerCase();
    const matchSearch = e.name.toLowerCase().includes(sTerm) || e.details.toLowerCase().includes(sTerm);
    if (!matchSearch) return false;

    if (selectedMonthIdx !== null) {
      if (selectedMonthIdx === 'additional') {
        if (e.monthKey) return false;
      } else {
        const selectedMonthName = monthsList[selectedMonthIdx as number];
        if (e.monthKey !== selectedMonthName) return false;
      }
    }

    if (sortType === 'enter-amount') {
      if (!searchAmount.trim()) return true;
      const targetAmt = Number(searchAmount.trim());
      return e.amount === targetAmt;
    }

    return true;
  });

  const sortedExpenses = [...filteredExpenses];
  if (sortType === 'highest-amount') {
    sortedExpenses.sort((a, b) => b.amount - a.amount);
  } else if (sortType === 'lowest-amount') {
    sortedExpenses.sort((a, b) => a.amount - b.amount);
  }

  const getSumOfSelectedExpenses = () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  const handleDeleteExpense = (id: string) => {
    if (!canEdit) return;
    const x = expenses.find(item => item.id === id);
    if (!x) return;
    setDeleteItemId(id);
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteExpense = async () => {
    if (!canEdit || !deleteItemId || isDeletingExpense) return;

    const id = deleteItemId;
    const original = expenses.find(item => item.id === id);

    if (!original) return;

    setIsDeletingExpense(true);

    try {
      const response = await fetch('/api/admin/expenses', {
        method: 'DELETE',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true || data.deleted?.id !== id) {
        throw new Error(data.error || data.message || 'Unable to delete expense. Please try again.');
      }

      setExpenses(prevExpenses => prevExpenses.filter(item => item.id !== id));
      setDeleteConfirmOpen(false);
      setDeleteItemId(null);

      showToast('Expense deleted successfully.', 'success');
    } catch (error) {
      console.error('Expense deletion failed:', error);
      showToast(
        error instanceof Error ? error.message : 'Unable to delete expense. Please try again.',
        'error'
      );
    } finally {
      setIsDeletingExpense(false);
    }
  };

  const handleUnlockExpensesSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminView) {
      setPasswordErrorMsg('Public website se records edit/add karne ki ijazat nahi hai. Records sirf dekhne (SEEN) ke liye hain.');
      return;
    }
    const matchedMasterObj = passwords.find((p: any) => p.id === 'admin_dashboard');
    const correctMaster = matchedMasterObj ? matchedMasterObj.passwordValue : 'habib786';
    if (customPasswordInput === correctMaster || customPasswordInput === 'habib786') {
      if (setIsFundAdminUnlocked) setIsFundAdminUnlocked(true);
      if (setAuthorizedTabs) {
        setAuthorizedTabs({
          overview: true,
          portfolio: true,
          fixed: true,
          other: true,
          expenses: true,
          commitments: true
        });
      }
      setCustomPasswordInput('');
      setPasswordErrorMsg('');
      setPasswordModalOpen(false);
      if (passwordModalPurpose === 'add') {
        setShowAddExpForm(true);
      }
    } else {
      setPasswordErrorMsg('Ghalat password! Please try again.');
    }
  };

  const handleSaveEditExpense = async (edited: Expense) => {
    if (!canEdit || isUpdatingExpense) return;

    const original = expenses.find(item => item.id === edited.id);
    if (!original) return;

    const trimmedName = edited.name.trim();
    const amount = Number(edited.amount);

    if (!trimmedName || !Number.isFinite(amount) || amount <= 0) {
      showToast('Please enter a valid expense name and amount greater than zero.', 'error');
      return;
    }

    setIsUpdatingExpense(true);

    try {
      const response = await fetch('/api/admin/expenses', {
        method: 'PUT',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: edited.id,
          fundId: edited.fundId,
          name: trimmedName,
          amount,
          date: edited.date || '',
          details: edited.details,
          monthKey: edited.monthKey || ''
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success !== true || !data.expense || data.expense.id !== edited.id) {
        throw new Error(data.error || data.message || 'Unable to update expense. Please try again.');
      }

      setExpenses(prevExpenses =>
        prevExpenses.map(item => item.id === edited.id ? data.expense : item)
      );

      setEditingExpense(null);
      showToast('Expense updated successfully.', 'success');
    } catch (error) {
      console.error('Expense update failed:', error);
      showToast(
        error instanceof Error ? error.message : 'Unable to update expense. Please try again.',
        'error'
      );
    } finally {
      setIsUpdatingExpense(false);
    }
  };

  const currentFilterLabel = () => {
    let lbl = [];
    if (selectedMonthIdx !== null) {
      if (selectedMonthIdx === 'additional') {
        lbl.push("Additional Time Expenses");
      } else {
        lbl.push(`Month: ${monthsList[selectedMonthIdx as number]}`);
      }
    }
    if (searchTerm) lbl.push(`Keyword: "${searchTerm}"`);
    if (sortType === 'enter-amount' && searchAmount.trim()) lbl.push(`Amount: ${searchAmount.trim()} Rs`);
    return lbl.join(' | ') || 'None';
  };

  return (
    <div className="space-y-6">
      {!isAdminView ? (
        <div className="bg-emerald-950/30 border border-emerald-500/25 p-4 rounded-xl flex items-center justify-between gap-4 font-sans text-xs">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <p className="font-bold text-white uppercase tracking-wider">Public View-Only Mode / ØµØ±Ù Ø¯ÛŒÚ©Ú¾Ù†Û’ Ú©Ø§ Ù…ÙˆÚˆ</p>
              <p className="text-[10px] text-zinc-400">Expenditures records sirf dekhne (SEEN) ke liye hain. Public website se kisi qism ka kharch add ya edit nahi kiya ja sakta.</p>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono px-3 py-1 rounded-md shrink-0">
            View Only
          </span>
        </div>
      ) : !isFundAdminUnlocked && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-sans text-xs">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-yellow-500 shrink-0" />
            <div>
              <p className="font-bold text-white uppercase tracking-wider">Committee Admin Mode is Locked / Ø§ÛŒÚˆÙ…Ù† Ù…ÙˆÚˆ Ù…Ù‚ÙÙ„ ÛÛ’</p>
              <p className="text-[10px] text-zinc-400">Expenses ko add, edit ya delete karne ke liye password (habib786) enter karein.</p>
            </div>
          </div>
          <button
            onClick={() => {
              setCustomPasswordInput('');
              setPasswordErrorMsg('');
              setPasswordModalPurpose('unlock');
              setPasswordModalOpen(true);
            }}
            className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-[10px] uppercase px-3 py-1.5 rounded-lg transition-all shrink-0 cursor-pointer"
          >
            Unlock Now / Ø§Ù†Ù„Ø§Ú© Ú©Ø±ÛŒÚº
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-heading font-bold text-white uppercase tracking-tight">Mosque Bill Expenditures Logs</h3>
          <p className="text-xs text-pine-text-muted font-sans mt-0.5">Expenses including generator fuel, repairs, cleaner wages, imam salaries, utility and electric expenses.</p>
        </div>
        <div className="flex items-center gap-2">
          {canEdit ? (
            <button
              onClick={() => setShowAddExpForm(!showAddExpForm)}
              className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 border border-pine-border font-button font-bold text-xs uppercase text-white py-2 px-4 rounded-lg shadow-sm transition-all cursor-pointer"
            >
              {showAddExpForm ? <X className="w-4 h-4 text-rose-455" /> : <Plus className="w-4 h-4 text-emerald-400" />}
              {showAddExpForm ? "Close Form" : "Add Expense"}
            </button>
          ) : (
            <div className="flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-950/40 border border-emerald-500/20 text-emerald-300 text-[11px] font-sans font-medium">
              <Eye className="w-3.5 h-3.5 text-emerald-400" /> View-Only Mode
            </div>
          )}
          <button
            onClick={() => printExpensesStatement(sortedExpenses, currentFilterLabel(), fund)}
            className="flex items-center gap-1.5 bg-pine-bar hover:bg-pine-hover border border-pine-border font-button font-bold text-xs uppercase text-white py-2 px-4 rounded-lg shadow-sm transition-all"
          >
            <Printer className="w-4 h-4 text-pine-btn-hover" /> Print Filtered Report
          </button>
        </div>
      </div>

      {/* Inline Direct Expense Add Form */}
      {canEdit && showAddExpForm && (
        <div className="glass-panel p-6 rounded-2xl border border-rose-500/30 bg-gradient-to-r from-pine-bar/95 to-pine-bar shadow-xl animate-fade-in">
          <h3 className="text-sm font-button uppercase tracking-wider text-white mb-4 flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4 text-rose-455" /> Add Expenses
          </h3>
          <form onSubmit={handleAddNewExpense} className="space-y-4 font-sans text-xs">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[10px] uppercase text-pine-text-body mb-1 font-bold">Expenditure Name</label>
                <input
                  type="text"
                  required
                  value={newExpName}
                  onChange={(e) => setNewExpName(e.target.value)}
                  placeholder="e.g. Generator Engine Oil replacement"
                  className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-white rounded-lg focus:outline-none focus:border-pine-btn placeholder-pine-text-muted/40 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-pine-text-body mb-1 font-bold">Amount (Rs)</label>
                <input
                  type="number"
                  required
                  value={newExpAmount}
                  onChange={(e) => setNewExpAmount(e.target.value)}
                  placeholder="amount in rs"
                  className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-white rounded-lg focus:outline-none focus:border-pine-btn placeholder-pine-text-muted/40 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase text-pine-text-body mb-1 font-bold">
                  {fund.type === 'project' ? 'Project Phase' : 'Month / Phase'}
                </label>
                <select
                  value={newExpMonthKey}
                  onChange={(e) => setNewExpMonthKey(e.target.value)}
                  className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-white rounded-lg focus:outline-none focus:border-pine-btn font-semibold cursor-pointer"
                >
                  <option value="">Additional Time Expenses (None)</option>
                  {monthsList.map(m => (
                    <option key={m} value={m} className="bg-zinc-900 text-white">{m}</option>
                  ))}
                </select>
              </div>
              <DateInput
                value={newExpDate}
                onChange={setNewExpDate}
                label="Debit Date (Optional)"
                placeholder="DD/MM/YYYY"
                badgeColor="rose"
              />
            </div>
            <div>
              <label className="block text-[10px] uppercase text-pine-text-body mb-1 font-bold">Reference / Voucher Details</label>
              <textarea
                value={newExpDetails}
                onChange={(e) => setNewExpDetails(e.target.value)}
                placeholder="Bill number, vendor, custom payment details..."
                rows={2}
                className="w-full bg-pine-bar/60 border border-pine-border py-2 px-3 text-white rounded-lg focus:outline-none focus:border-pine-btn placeholder-pine-text-muted/40 font-semibold"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddExpForm(false)}
                className="py-2.5 px-4 border border-pine-border hover:bg-pine-hover text-zinc-200 text-xs uppercase rounded-lg font-bold tracking-wider"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="py-2.5 px-5 bg-pine-btn hover:bg-pine-btn-hover text-white text-xs uppercase rounded-lg font-bold tracking-wider shadow-lg shadow-rose-955/20"
              >
                Save Expense
              </button>
            </div>
          </form>
        </div>
      )}



      {/* Advanced compact search & filter bar */}
      <div className="bg-pine-card border border-pine-border/80 p-3 rounded-xl shadow-md font-sans">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          {/* Column 1: Search */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-pine-text-muted" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search logged expense items..."
              className="w-full bg-pine-bar/60 border border-pine-border pl-8 pr-3 py-1.5 text-xs rounded-lg text-white font-sans focus:outline-none focus:border-pine-btn"
            />
          </div>

          {/* Column 2: Month Filter Dropdown */}
          <div className="relative">
            <select
              value={selectedMonthIdx !== null ? selectedMonthIdx : ''}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '') {
                  setSelectedMonthIdx(null);
                } else if (val === 'additional') {
                  setSelectedMonthIdx('additional');
                } else {
                  setSelectedMonthIdx(Number(val));
                }
              }}
              className="w-full bg-pine-bar/60 border border-pine-border text-xs rounded-lg text-white pl-3 pr-8 py-1.5 focus:outline-none focus:border-pine-btn cursor-pointer appearance-none font-semibold text-ellipsis"
            >
              <option value="" className="bg-zinc-900">All {fund.type === 'project' ? 'Phases' : 'Months'} (Debit/Expenses)</option>
              {monthsList.map((m, idx) => (
                <option key={m} value={idx} className="bg-zinc-900">{m}</option>
              ))}
              <option value="additional" className="bg-zinc-900 font-bold text-rose-450">Additional Time Expenses</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-pine-text-muted">
              <Calendar className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Column 3: Sorting & Amount Filter */}
          <div className="relative">
            <select
              value={sortType}
              onChange={(e) => setSortType(e.target.value)}
              className="w-full bg-pine-bar/60 border border-pine-border text-xs rounded-lg text-white pl-3 pr-8 py-1.5 focus:outline-none focus:border-pine-btn cursor-pointer appearance-none font-semibold text-ellipsis"
            >
              <option value="none" className="bg-zinc-900">Default Sorting</option>
              <option value="highest-amount" className="bg-zinc-900">Highest Amount first (Sab Se Zyada) â†‘</option>
              <option value="lowest-amount" className="bg-zinc-900">Lowest Amount first (Sab Se Kam) â†“</option>
              <option value="enter-amount" className="bg-zinc-900">Enter Amount (Search by Amount) ðŸ”</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-pine-text-muted">
              <Sliders className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>

        {sortType === 'enter-amount' && (
          <div className="mt-3 p-2 bg-pine-bar/30 border border-pine-border/60 rounded-lg flex items-center gap-2 animate-fadeIn">
            <label className="text-xs text-pine-text-body font-bold uppercase whitespace-nowrap">Enter Amount:</label>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-pine-text-muted" />
              <input
                type="text"
                value={searchAmount}
                onChange={(e) => setSearchAmount(e.target.value)}
                placeholder="E.g., 50 (Displays expenses of exactly this amount)"
                className="w-full bg-pine-bar border border-pine-border pl-8 pr-3 py-1.5 text-xs rounded-md text-white font-sans focus:outline-none focus:border-pine-btn"
              />
            </div>
          </div>
        )}
      </div>

      {/* Expense ledger layout spreadsheet */}
      <div className="overflow-x-auto rounded-xl border border-pine-border bg-pine-bar/25">
        <table className="w-full text-left font-sans text-[9px] xs:text-[10px] sm:text-xs border-collapse">
          <thead>
            <tr className="bg-pine-bar text-pine-text-heading font-button text-[8px] xs:text-[9px] sm:text-[10px] uppercase tracking-tight border-b border-pine-border">
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4">Debit Date</th>
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4">Expenditure Name</th>
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4 text-right font-semibold">Debit Amount</th>
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4">Reference/Voucher Details</th>
              <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4 text-center w-20">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-pine-border/40 font-mono">
            {sortedExpenses.map((e) => (
              <tr key={e.id} className="hover:bg-pine-hover/5 text-[9px] xs:text-[10px] sm:text-xs">
                <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-pine-text-muted">{formatDateStr(e.date)}</td>
                <td className="py-1 px-1.5 sm:py-2 sm:px-4 font-sans font-semibold text-white">
                  <span>{e.name}</span>
                  {e.monthKey ? (
                    <span className="ml-2 bg-rose-950/60 text-rose-400 border border-rose-500/20 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-bold inline-block animate-fade-in">
                      {e.monthKey}
                    </span>
                  ) : (
                    <span className="ml-2 bg-indigo-950/60 text-indigo-400 border border-indigo-500/20 text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-bold inline-block animate-fade-in">
                      Additional Time Expenses
                    </span>
                  )}
                </td>
                <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-right font-bold text-rose-450">{e.amount.toLocaleString()} Rs</td>
                <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-pine-text-body font-sans text-[10px] sm:text-xs max-w-[120px] sm:max-w-sm truncate">{e.details}</td>
                <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-center">
                  <div className="inline-flex items-center gap-1">
                    {canEdit ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditingExpense(e)}
                          className="p-1.5 text-emerald-450 hover:text-white hover:bg-emerald-950/70 border border-emerald-500/20 rounded-lg transition-all cursor-pointer"
                          title="Edit Expense"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(e.id)}
                          className="p-1.5 text-rose-450 hover:text-white hover:bg-rose-950/70 border border-rose-500/20 rounded-lg transition-all cursor-pointer"
                          title="Delete Expense"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <span className="text-zinc-600 text-xs select-none">â€”</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filteredExpenses.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-pine-text-muted font-sans font-medium">No recorded expense items found.</td>
              </tr>
            )}
            <tr className="bg-pine-bar/30 font-bold border-t border-pine-border text-[9px] xs:text-[10px] sm:text-xs">
              <td colSpan={2} className="py-2 px-4 font-button text-right text-pine-text-heading text-[9px] sm:text-[10px] uppercase">Combined Expenditure Total:</td>
              <td className="py-2 px-4 text-right text-rose-455 font-bold">{getSumOfSelectedExpenses().toLocaleString()} Rs</td>
              <td colSpan={3} className="py-2 px-4" />
            </tr>
          </tbody>
        </table>
      </div>

      {/* Edit Expense Modal Overlay */}
      {canEdit && editingExpense && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[200] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-gradient-to-b from-pine-card to-pine-bar border border-pine-border p-6 rounded-2xl shadow-2xl space-y-4">
            <div>
              <h3 className="text-sm font-button uppercase font-extrabold text-white tracking-widest text-rose-400">Edit Mosque Expenditure Record</h3>
              <p className="text-[11px] text-pine-text-muted mt-1 leading-relaxed">
                Debit details, voucher reference ya amount tabdeel karein.
              </p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              handleSaveEditExpense({
                ...editingExpense,
                date: editingExpense.date || ''
              });
            }} className="space-y-3.5">
              <DateInput
                value={editingExpense.date}
                onChange={(val) => setEditingExpense({ ...editingExpense, date: val })}
                label="Debit Date (Optional)"
                placeholder="DD/MM/YYYY"
                badgeColor="rose"
              />

              <div>
                <label className="block text-[10px] uppercase text-zinc-400 mb-1">
                  {fund.type === 'project' ? 'Project Phase' : 'Month / Phase'}
                </label>
                <select
                  value={editingExpense.monthKey || ''}
                  onChange={(e) => setEditingExpense({ ...editingExpense, monthKey: e.target.value })}
                  className="w-full bg-pine-bar border border-pine-border py-2 px-3 rounded-lg text-xs text-white focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="" className="bg-zinc-900 text-white">None / General</option>
                  {monthsList.map(m => (
                    <option key={m} value={m} className="bg-zinc-900 text-white">{m}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase text-zinc-400 mb-1">Expenditure Name / Reason</label>
                <input
                  type="text"
                  required
                  value={editingExpense.name}
                  onChange={(e) => setEditingExpense({ ...editingExpense, name: e.target.value })}
                  placeholder="e.g. Generator Fuel, Imam Salary, Mosque Repair..."
                  className="w-full bg-pine-bar border border-pine-border py-2 px-3 rounded-lg text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase text-zinc-400 mb-1">Debit Amount (Rs)</label>
                <input
                  type="number"
                  required
                  value={editingExpense.amount}
                  onChange={(e) => setEditingExpense({ ...editingExpense, amount: (e.target.value === '' ? '' : Number(e.target.value)) as any })}
                  className="w-full bg-pine-bar border border-pine-border py-2 px-3 rounded-lg text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase text-zinc-400 mb-1">Voucher Details / Reference</label>
                <textarea
                  value={editingExpense.details}
                  onChange={(e) => setEditingExpense({ ...editingExpense, details: e.target.value })}
                  placeholder="Voucher or verification remarks..."
                  rows={2}
                  className="w-full bg-pine-bar border border-pine-border py-2 px-3 rounded-lg text-xs text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex gap-2 pt-2.5">
                <button
                  type="button"
                  onClick={() => setEditingExpense(null)}
                  className="flex-1 py-1.5 border border-zinc-700 hover:bg-zinc-800 text-xs text-zinc-200 rounded-lg font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-1.5 bg-rose-700 hover:bg-rose-600 text-xs text-white rounded-lg font-bold"
                >
                  Apply Edit Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm" onClick={() => setSelectedImage(null)}>
          <div className="relative max-w-[90vw] max-h-[90vh]">
            <button
              onClick={(e) => { e.stopPropagation(); setSelectedImage(null); }}
              className="absolute -top-12 right-0 text-white hover:text-rose-400 p-2 z-50 transition-colors cursor-pointer"
            >
              <X className="w-8 h-8" />
            </button>
            <img
              src={selectedImage}
              alt="Preview"
              className="max-w-full max-h-[85vh] rounded object-contain border border-white/20 shadow-2xl"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      {/* Custom Password Verification Modal */}
      {isAdminView && passwordModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="max-w-md w-full bg-gradient-to-br from-pine-card to-pine-bar border-2 border-yellow-500/40 p-8 rounded-2xl shadow-2xl relative">
            <button
              onClick={() => {
                setPasswordModalOpen(false);
                setPasswordErrorMsg('');
                setCustomPasswordInput('');
              }}
              className="absolute top-4 right-4 text-pine-text-muted hover:text-white"
            >
              âœ•
            </button>
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-yellow-500/15 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <Lock className="w-6 h-6 text-yellow-500" />
              </div>
              <h3 className="text-lg font-heading font-extrabold text-white uppercase tracking-wider">Committee Admin Verify</h3>
              <p className="text-xs text-pine-text-muted mt-1.5 leading-relaxed">
                {passwordModalPurpose === 'unlock'
                  ? 'Expenses ko add, edit ya delete karne ke liye passcode enter karein.'
                  : passwordModalPurpose === 'add'
                    ? 'Naya expense add karne ke liye passcode enter karein.'
                    : 'Expenses ko edit ya delete karne ke liye passcode enter karein.'
                }
              </p>
            </div>
            <form onSubmit={handleUnlockExpensesSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-button text-pine-text-body uppercase tracking-wider mb-1.5 font-bold">Committee Admin Password</label>
                <input
                  type="password"
                  required
                  value={customPasswordInput}
                  onChange={(e) => setCustomPasswordInput(e.target.value)}
                  placeholder="â€¢â€¢â€¢â€¢â€¢â€¢"
                  autoFocus
                  className="w-full bg-pine-bar border border-pine-border rounded-lg py-2.5 px-3 font-mono text-center text-white focus:outline-none focus:border-pine-btn"
                />
              </div>
              {passwordErrorMsg && <p className="text-xs text-pine-error font-medium text-center text-red-400">{passwordErrorMsg}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordModalOpen(false);
                    setPasswordErrorMsg('');
                    setCustomPasswordInput('');
                  }}
                  className="w-1/2 py-2.5 rounded-lg border border-pine-border text-center text-xs font-button uppercase tracking-wider text-pine-text-body hover:bg-pine-hover/10 cursor-pointer"
                >
                  Bahar Niklein
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-lg bg-pine-btn text-center text-xs font-button uppercase tracking-wider text-white hover:bg-pine-btn-hover font-bold cursor-pointer"
                >
                  Unlock Controls
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {canEdit && deleteConfirmOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="max-w-md w-full bg-gradient-to-br from-pine-card to-pine-bar border-2 border-rose-500/40 p-8 rounded-2xl shadow-2xl relative">
            <button
              onClick={() => {
                setDeleteConfirmOpen(false);
                setDeleteItemId(null);
              }}
              className="absolute top-4 right-4 text-pine-text-muted hover:text-white"
            >
              âœ•
            </button>
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-rose-500/15 border border-rose-500/30 rounded-full flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-6 h-6 text-rose-500" />
              </div>
              <h3 className="text-lg font-heading font-extrabold text-white uppercase tracking-wider">Expense Delete Karein?</h3>
              <p className="text-xs text-pine-text-muted mt-1.5 leading-relaxed font-sans">
                {(() => {
                  const x = expenses.find((item: any) => item.id === deleteItemId);
                  return x
                    ? `Kya aap expense record [${x.name} - ${x.amount} Rs] ko pakka delete karna chahte hain? Ye amal wapis nahi ho sakta.`
                    : 'Kya aap is expense ko delete karna chahte hain? Ye amal wapis nahi ho sakta.';
                })()}
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmOpen(false);
                  setDeleteItemId(null);
                }}
                className="w-1/2 py-2.5 rounded-lg border border-pine-border text-center text-xs font-button uppercase tracking-wider text-pine-text-body hover:bg-pine-hover/10 cursor-pointer"
              >
                Cancel / Ú©ÛŒÙ†Ø³Ù„
              </button>
              <button
                type="button"
                onClick={confirmDeleteExpense}
                className="w-1/2 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-center text-xs font-button uppercase tracking-wider text-white font-bold cursor-pointer"
              >
                Delete / ÚˆÛŒÙ„ÛŒÙ¹ Ú©Ø±ÛŒÚº
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CommitmentsRegister({
  fund,
  commitments,
  setCommitments,
  logAudit,
  isFundAdminUnlocked,
  isAdminView = false,
}: {
  fund: FundModule;
  commitments: Commitment[];
  setCommitments: React.Dispatch<React.SetStateAction<Commitment[]>>;
  logAudit: any;
  isFundAdminUnlocked: boolean;
  isAdminView?: boolean;
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCommitments = commitments.filter(c => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      c.name.toLowerCase().includes(term) ||
      (c.phone && c.phone.toLowerCase().includes(term)) ||
      (c.notes && c.notes.toLowerCase().includes(term))
    );
  });

  const currentFilterLabel = () => {
    if (searchTerm.trim()) return `Search: "${searchTerm.trim()}"`;
    return 'All Commitments';
  };

  const handlePrintNotice = (c: Commitment) => {
    const orgInfo = getFundOrgInfo(fund);
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Popup blocker active! Barah-e-karam popups allow karein taake report new tab me open ho sake.');
      return;
    }

    const contentHtml = `
      <div style="border-bottom: 3px double #000000; padding-bottom: 14px; margin-bottom: 24px; text-align: left;">
        <h2 style="margin: 0; font-size: 20px; font-weight: 850; text-transform: uppercase; color: #000000;">${orgInfo.subOrgName}</h2>
        <p style="margin: 4px 0 0; font-size: 11px; font-weight: bold; color: #374151;">${orgInfo.tagline} â€¢ Official Notice</p>
      </div>

      <div style="font-size: 13px; line-height: 1.8; color: #000000; margin-bottom: 30px;">
        <p>Assalam-o-Alaikum, <strong style="font-size: 15px; text-decoration: underline;">${c.name}</strong> saheb,</p>
        <p>Aap ki <strong>${fund.name}</strong> ki mad mein commitment ki tafseel darj zail hai:</p>

        <div style="border: 1.5px dashed #000000; padding: 14px 18px; border-radius: 6px; background-color: #f3f4f6; margin: 16px 0;">
          <strong style="text-transform: uppercase; font-size: 11px; display: block; margin-bottom: 4px;">Commitment Details / ØªÙØ§ØµÛŒÙ„:</strong>
          <span style="font-size: 13px;">${c.notes || 'No specific details provided.'}</span>
          ${c.phone ? `<div style="font-size: 11px; margin-top: 6px; color: #374151;">ðŸ“ž Contact: <strong>${c.phone}</strong></div>` : ''}
        </div>

        <p style="font-size: 14px;">
          Kul raqam jo aap ke zimme hai: <strong style="font-family: monospace; font-size: 18px; color: #000000; background: #e5e7eb; padding: 2px 8px; border-radius: 4px; border: 1px solid #000000;">${c.amountDue.toLocaleString()} Rs</strong>
        </p>

        <p>${orgInfo.noticePurposeText}</p>
        <p>Allah Ta'ala aap ke maal o daulat mein barkat ata farmaye. Aameen.</p>

        <p style="margin-top: 24px; font-weight: bold;">JazakAllah Khair.</p>
      </div>

      <div style="border-top: 1px dashed #000000; padding-top: 16px; margin-top: 40px; display: flex; justify-content: space-between; align-items: flex-end; font-size: 10px; color: #000000;" class="no-break">
        <div>
          <p style="margin: 0; font-weight: bold;">System Generated Notice â€¢ Digital Verification</p>
          <p style="margin: 2px 0 0; color: #4b5563; font-family: monospace;">Date Generated: ${formatDateStr(new Date())}</p>
        </div>
        <div style="text-align: center; border-top: 1px solid #000000; width: 140px; padding-top: 4px;">
          <span style="font-size: 9px; font-weight: bold; text-transform: uppercase;">Ameen / Trustee</span>
        </div>
      </div>
    `;

    const reportHtml = createPrintReportHtml({
      title: `${orgInfo.orgName.replace(/\s+/g, '_')}_Notice_${c.name.replace(/\s+/g, '_')}_A4`,
      orientation: 'portrait',
      contentHtml
    });

    printWindow.document.open();
    printWindow.document.write(reportHtml);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-pine-border pb-4">
        <div>
          <h3 className="text-xl font-heading font-extrabold text-white tracking-wide flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-pine-btn-hover" />
            Commitments & Remaining Balances
          </h3>
          <p className="text-xs text-pine-text-muted mt-1">Pending contributions tracking for {fund.name}.</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => printCommitmentsReport(filteredCommitments, fund.name, currentFilterLabel(), fund)}
            className="flex items-center gap-1.5 bg-pine-bar hover:bg-pine-hover border border-pine-border font-button font-bold text-xs uppercase text-white py-2 px-4 rounded-lg shadow-sm transition-all"
          >
            <Printer className="w-4 h-4 text-pine-btn-hover" /> Print Filtered Report
          </button>
        </div>
      </div>

      {/* Search filter for commitments */}
      <div className="bg-pine-card border border-pine-border/80 p-3 rounded-xl shadow-md font-sans">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-pine-text-muted" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search commitment by name, phone or note..."
            className="w-full bg-pine-bar/60 border border-pine-border pl-8 pr-3 py-1.5 text-xs rounded-lg text-white font-sans focus:outline-none focus:border-pine-btn"
          />
        </div>
      </div>

      <div className="glass-panel rounded-2xl border border-pine-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-sans text-[9px] xs:text-[10px] sm:text-xs">
            <thead>
              <tr className="bg-black/40 border-b border-pine-border text-pine-text-body text-[8px] xs:text-[9px] sm:text-[10px] uppercase tracking-tight">
                <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4 font-semibold w-10">#</th>
                <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4 font-semibold">Name & Contact</th>
                <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4 font-semibold text-right">Amount Due</th>
                <th className="py-1.5 px-1.5 sm:py-2.5 sm:px-4 font-semibold">Details (Note)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredCommitments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 sm:py-10 text-center text-pine-text-muted text-[9px] sm:text-xs italic">
                    {commitments.length === 0 ? 'No active commitments found for this fund.' : 'No commitments matching your search.'}
                  </td>
                </tr>
              ) : (
                filteredCommitments.map((c, i) => (
                  <tr key={c.id} className="hover:bg-white/5 transition-colors group text-[9px] xs:text-[10px] sm:text-xs">
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4 font-mono text-zinc-500">{i + 1}</td>
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4">
                      <div
                        className="font-bold text-white mb-0.5 cursor-pointer hover:text-pine-btn-hover transition-colors underline decoration-dotted text-[9.5px] xs:text-[10.5px] sm:text-xs"
                        onClick={() => handlePrintNotice(c)}
                        title="Click to print notice"
                      >
                        {c.name}
                      </div>
                      <div className="text-[8px] sm:text-[10px] font-mono text-zinc-400">{c.phone || 'No phone provided'}</div>
                    </td>
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-right font-mono font-bold text-rose-400 text-[9px] sm:text-xs">{c.amountDue.toLocaleString()} Rs</td>
                    <td className="py-1 px-1.5 sm:py-2 sm:px-4 text-zinc-400 text-[8.5px] sm:text-[10px] max-w-[100px] sm:max-w-none truncate" title={c.notes}>{c.notes || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

