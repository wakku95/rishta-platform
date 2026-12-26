import React, { useEffect, useState } from 'react';
import { 
  ShieldCheck, ShieldAlert, CheckCircle2, XCircle, 
  Eye, RefreshCw, FileText, Search, AlertCircle, ExternalLink, Trash2,
  Link as LinkIcon, Clock, Copy, Check, UserCheck, PhoneCall, AlertTriangle, Sparkles, Camera
} from 'lucide-react';
import { adminApi } from '../../api/admin';
import Button from '../../components/ui/Button';
import useAuth from '../../hooks/useAuth';
import AdminPhotoWatermarkModal from '../../components/admin/AdminPhotoWatermarkModal';

export default function AdminVerificationsTab() {
  const { user: currentAdmin } = useAuth();
  const isSuperAdmin = currentAdmin?.role === 'admin';

  const [activeSection, setActiveSection] = useState('registered'); // 'registered' | 'magic_links'
  const [watermarkModalData, setWatermarkModalData] = useState(null);
  
  // Registered users state
  const [verifications, setVerifications] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');

  // Magic verification links state
  const [magicLinks, setMagicLinks] = useState([]);
  const [magicPagination, setMagicPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [magicStatusFilter, setMagicStatusFilter] = useState('');
  const [magicSearch, setMagicSearch] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  // Common UI state
  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [message, setMessage] = useState(null);

  // Detail / Review Modal
  const [selectedItem, setSelectedItem] = useState(null);
  const [modalType, setModalType] = useState('registered'); // 'registered' | 'magic_link'
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);

  // Document Preview State
  const [activeDoc, setActiveDoc] = useState(null); // { url, mime, side, label }
  const [docLoading, setDocLoading] = useState(null); // 'front' | 'back' | 'selfie' | null
  const [docError, setDocError] = useState(null);

  // Side-by-Side Face Comparison State
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [compareDocs, setCompareDocs] = useState({ front: null, selfie: null });
  const [compareLoading, setCompareLoading] = useState(false);

  // Storage Purge State
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [purgeDays, setPurgeDays] = useState(30);
  const [purging, setPurging] = useState(false);

  // Administrative DOB correction state
  const [editingDobId, setEditingDobId] = useState(null);
  const [dobInput, setDobInput] = useState('');
  const [dobSaving, setDobSaving] = useState(false);

  // CNIC / NICOP / Passport entry & duplicate override state during verification approval
  const [cnicInput, setCnicInput] = useState('');
  const [idTypeInput, setIdTypeInput] = useState('cnic'); // 'cnic' | 'passport'
  const [allowRelinkDeleted, setAllowRelinkDeleted] = useState(false);
  const [allowGuardianMultiLink, setAllowGuardianMultiLink] = useState(false);
  const [approveError, setApproveError] = useState('');
  const [approveErrorCode, setApproveErrorCode] = useState('');

  // Guardian CNIC DOB plausibility helper (Admin review aid only)
  const [guardianDobInput, setGuardianDobInput] = useState('');
  const [switchingHolder, setSwitchingHolder] = useState(false);
  const [holderRelationPick, setHolderRelationPick] = useState('father');

  const handleSwitchHolderType = async (targetHolderType, relationOverride = null) => {
    if (!selectedItem?.id) return;
    const rel = targetHolderType === 'guardian' ? (relationOverride || holderRelationPick || 'father') : null;
    const confirmLabel =
      targetHolderType === 'candidate'
        ? 'Candidate (Self)'
        : `Parent / Guardian (${rel.toUpperCase()})`;

    if (!window.confirm(`Switch this identity verification holder type to "${confirmLabel}"?`)) {
      return;
    }

    setSwitchingHolder(true);
    try {
      const res = await adminApi.updateVerificationHolderType(selectedItem.id, {
        holder_type: targetHolderType,
        guardian_relation: rel,
      });
      const updated = res.data || {};
      setSelectedItem((prev) => ({
        ...prev,
        ...updated,
        holder_type: updated.holder_type || targetHolderType,
        guardian_relation: updated.guardian_relation ?? rel,
      }));
      setMessage({ type: 'success', text: res.message || `Holder type switched to ${confirmLabel}.` });
      fetchVerifications(pagination.current_page);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to switch holder type.');
    } finally {
      setSwitchingHolder(false);
    }
  };

  const calculateAge = (dobString) => {
    if (!dobString) return null;
    const dob = new Date(dobString);
    if (isNaN(dob.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age;
  };

  const evaluateGuardianAgeGap = (guardianDobStr, candidateDobStr, relationRaw) => {
    if (!guardianDobStr) return null;
    const guardianAge = calculateAge(guardianDobStr);
    const candidateAge = calculateAge(candidateDobStr);
    if (guardianAge === null) return null;
    if (candidateAge === null) {
      return {
        level: 'warning',
        badge: 'Candidate DOB Missing',
        guardianAge,
        candidateAge: null,
        diff: null,
        detail: `Guardian age is ${guardianAge} yrs, but candidate profile DOB is missing.`,
      };
    }

    const diff = guardianAge - candidateAge;
    const relation = (relationRaw || 'guardian').toLowerCase();

    if (guardianAge < 18) {
      return {
        level: 'danger',
        badge: 'Unrealistic / Underage Guardian',
        guardianAge,
        candidateAge,
        diff,
        detail: `Guardian on CNIC is ${guardianAge} yrs old (must be 18+). Reject or re-check CNIC.`,
      };
    }

    if (relation === 'father' || relation === 'mother') {
      const label = relation === 'father' ? 'Father' : 'Mother';
      if (diff >= 18 && diff <= 60) {
        return {
          level: 'ok',
          badge: 'Realistic',
          guardianAge,
          candidateAge,
          diff,
          detail: `${label} (${guardianAge} yrs) is ${diff} yrs older than candidate (${candidateAge} yrs).`,
        };
      }
      if (diff >= 15 && diff < 18) {
        return {
          level: 'warning',
          badge: 'Borderline — Double Check',
          guardianAge,
          candidateAge,
          diff,
          detail: `${label} (${guardianAge} yrs) is only ${diff} yrs older than candidate (${candidateAge} yrs).`,
        };
      }
      if (diff > 60) {
        return {
          level: 'warning',
          badge: 'Unusual Gap — Double Check',
          guardianAge,
          candidateAge,
          diff,
          detail: `${label} (${guardianAge} yrs) is ${diff} yrs older than candidate (${candidateAge} yrs). Verify CNIC DOB carefully.`,
        };
      }
      return {
        level: 'danger',
        badge: 'Unrealistic / Red Flag',
        guardianAge,
        candidateAge,
        diff,
        detail:
          diff < 0
            ? `${label} (${guardianAge} yrs) is ${Math.abs(diff)} yrs YOUNGER than candidate (${candidateAge} yrs)!`
            : `${label} (${guardianAge} yrs) is only ${diff} yrs older than candidate (${candidateAge} yrs) — unrealistic parent-child gap.`,
      };
    }

    if (relation === 'brother' || relation === 'sister') {
      const absDiff = Math.abs(diff);
      const label = relation === 'brother' ? 'Brother' : 'Sister';
      if (absDiff <= 25) {
        return {
          level: 'ok',
          badge: 'Realistic Sibling Gap',
          guardianAge,
          candidateAge,
          diff,
          detail: `${label} (${guardianAge} yrs) and candidate (${candidateAge} yrs) have a ${absDiff} yr difference.`,
        };
      }
      return {
        level: 'warning',
        badge: 'Large Sibling Gap — Double Check',
        guardianAge,
        candidateAge,
        diff,
        detail: `${label} (${guardianAge} yrs) and candidate (${candidateAge} yrs) have a ${absDiff} yr difference. Verify manually.`,
      };
    }

    if (diff >= 10) {
      return {
        level: 'ok',
        badge: 'Realistic',
        guardianAge,
        candidateAge,
        diff,
        detail: `Guardian (${guardianAge} yrs) is ${diff} yrs older than candidate (${candidateAge} yrs).`,
      };
    }
    return {
      level: 'warning',
      badge: 'Close / Reverse Age — Double Check',
      guardianAge,
      candidateAge,
      diff,
      detail:
        diff >= 0
          ? `Guardian (${guardianAge} yrs) is only ${diff} yrs older than candidate (${candidateAge} yrs).`
          : `Guardian (${guardianAge} yrs) is ${Math.abs(diff)} yrs younger than candidate (${candidateAge} yrs).`,
    };
  };

  const closeReviewModal = () => {
    if (activeDoc?.url) {
      URL.revokeObjectURL(activeDoc.url);
    }
    if (compareDocs.front?.url) {
      URL.revokeObjectURL(compareDocs.front.url);
    }
    if (compareDocs.selfie?.url) {
      URL.revokeObjectURL(compareDocs.selfie.url);
    }
    setCompareDocs({ front: null, selfie: null });
    setIsCompareMode(false);
    setActiveDoc(null);
    setDocLoading(null);
    setDocError(null);
    setSelectedItem(null);
    setShowRejectForm(false);
    setRejectReason('');
    setEditingDobId(null);
    setDobInput('');
    setCnicInput('');
    setIdTypeInput('cnic');
    setAllowRelinkDeleted(false);
    setAllowGuardianMultiLink(false);
    setApproveError('');
    setApproveErrorCode('');
    setGuardianDobInput('');
  };

  const handleSaveVerificationDob = async () => {
    if (!dobInput) {
      alert('Please select a valid date of birth.');
      return;
    }
    if (!window.confirm(`Update candidate's Date of Birth to ${dobInput} based on CNIC verification document?`)) {
      return;
    }
    setDobSaving(true);
    try {
      const res = await adminApi.updateProfileField(editingDobId, 'date_of_birth', dobInput);
      const updatedDob = res.data?.date_of_birth || dobInput;
      setSelectedItem(prev => ({
        ...prev,
        user: {
          ...prev.user,
          profile: {
            ...prev.user?.profile,
            date_of_birth: updatedDob,
          }
        }
      }));
      setEditingDobId(null);
      setMessage({ type: 'success', text: `Candidate Date of Birth updated to ${updatedDob}.` });
      fetchVerifications(pagination.current_page);
    } catch (err) {
      alert(err.response?.data?.message || err.response?.data?.errors?.value?.[0] || 'Failed to update date of birth.');
    } finally {
      setDobSaving(false);
    }
  };

  const handleLoadDoc = async (item, side, label, isMagicLink = false) => {
    if (!item) return;
    setIsCompareMode(false);
    setDocLoading(side);
    setDocError(null);
    try {
      const response = isMagicLink
        ? await adminApi.getVerificationLinkDocBlob(item.id, side)
        : await adminApi.getDocumentBlob(item.id, side);
        
      const mime = response.headers['content-type'] || 'application/octet-stream';
      const blob = new Blob([response.data], { type: mime });
      const url = URL.createObjectURL(blob);

      if (activeDoc?.url) {
        URL.revokeObjectURL(activeDoc.url);
      }
      setActiveDoc({ url, mime, side, label });
    } catch (err) {
      setDocError(err.response?.data?.message || 'Failed to load document.');
    } finally {
      setDocLoading(null);
    }
  };

  const handleLoadCompare = async (item, isMagicLink = false) => {
    if (!item) return;
    setIsCompareMode(true);
    setCompareLoading(true);
    setDocError(null);
    try {
      const [frontRes, selfieRes] = await Promise.all([
        isMagicLink
          ? adminApi.getVerificationLinkDocBlob(item.id, 'front')
          : adminApi.getDocumentBlob(item.id, 'front'),
        isMagicLink
          ? adminApi.getVerificationLinkDocBlob(item.id, 'selfie')
          : adminApi.getDocumentBlob(item.id, 'selfie'),
      ]);

      const frontMime = frontRes.headers['content-type'] || 'image/jpeg';
      const selfieMime = selfieRes.headers['content-type'] || 'image/jpeg';

      const frontBlob = new Blob([frontRes.data], { type: frontMime });
      const selfieBlob = new Blob([selfieRes.data], { type: selfieMime });

      if (compareDocs.front?.url) URL.revokeObjectURL(compareDocs.front.url);
      if (compareDocs.selfie?.url) URL.revokeObjectURL(compareDocs.selfie.url);

      setCompareDocs({
        front: { url: URL.createObjectURL(frontBlob), mime: frontMime },
        selfie: { url: URL.createObjectURL(selfieBlob), mime: selfieMime },
      });
    } catch (err) {
      console.error('Failed to load compare images:', err);
      setDocError(err.response?.data?.message || 'Failed to load side-by-side comparison images.');
    } finally {
      setCompareLoading(false);
    }
  };

  const openReviewModal = (item, type = 'registered') => {
    setSelectedItem(item);
    setModalType(type);
    setIdTypeInput(item?.user?.cnic_record?.cnic_masked?.startsWith('PASS:') ? 'passport' : 'cnic');
    setShowRejectForm(false);
    setRejectReason('');
    setGuardianDobInput('');
    setIsCompareMode(false);
    if (compareDocs.front?.url) URL.revokeObjectURL(compareDocs.front.url);
    if (compareDocs.selfie?.url) URL.revokeObjectURL(compareDocs.selfie.url);
    setCompareDocs({ front: null, selfie: null });

    const hasSelfie = Boolean(item.live_selfie_path || item.has_live_selfie);
    const hasFront = Boolean(item.document_front_path);

    // If candidate submitted both live selfie and front side document, default to Side-by-Side comparison!
    if (hasSelfie && hasFront && !item.documents_purged_at) {
      handleLoadCompare(item, type === 'magic_link');
      return;
    }

    if (type === 'magic_link') {
      if (item.document_front_path) {
        handleLoadDoc(item, 'front', 'Document Front Side', true);
      } else if (item.document_back_path) {
        handleLoadDoc(item, 'back', 'Document Back Side', true);
      } else if (item.live_selfie_path) {
        handleLoadDoc(item, 'selfie', 'Live Front Camera Selfie', true);
      }
    } else {
      if (!item.documents_purged_at && (item.document_front_path || item.document_back_path || item.live_selfie_path)) {
        if (item.document_front_path) {
          const defaultLabel = item.type === 'identity' ? 'CNIC Front Side' : (item.document_name || 'Education Certificate');
          handleLoadDoc(item, 'front', defaultLabel, false);
        } else if (item.live_selfie_path) {
          handleLoadDoc(item, 'selfie', 'Live Front Camera Selfie', false);
        }
      }
    }
  };

  const handlePurge = async (e) => {
    e.preventDefault();
    setPurging(true);
    setMessage(null);
    try {
      const res = await adminApi.purgeDocuments(Number(purgeDays));
      setMessage({ type: 'success', text: res.message });
      setShowPurgeModal(false);
      fetchVerifications(pagination.current_page);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Purge failed.' });
    } finally {
      setPurging(false);
    }
  };

  const fetchVerifications = async (page = 1) => {
    setLoading(true);
    try {
      const data = await adminApi.getVerifications({
        page,
        type: typeFilter || undefined,
        status: statusFilter || undefined,
        search: search || undefined,
      });
      setVerifications(data.data || []);
      setPagination({
        current_page: data.current_page,
        last_page: data.last_page,
        total: data.total,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMagicLinks = async (page = 1) => {
    setLoading(true);
    try {
      const data = await adminApi.getVerificationLinks({
        page,
        status: magicStatusFilter || undefined,
        search: magicSearch || undefined,
      });
      setMagicLinks(data.data || []);
      setMagicPagination({
        current_page: data.current_page,
        last_page: data.last_page,
        total: data.total,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'registered') {
      fetchVerifications(1);
    } else {
      fetchMagicLinks(1);
    }
  }, [activeSection, typeFilter, statusFilter, magicStatusFilter]);

  const handleApprove = async (id) => {
    if (!window.confirm('Approve this verification submission?')) return;
    setActionLoadingId(id);
    setMessage(null);
    setApproveError('');
    setApproveErrorCode('');
    const payload = {};
    if (cnicInput.trim()) {
      payload.cnic_number = cnicInput.trim();
      payload.id_type = idTypeInput;
      payload.allow_relink_deleted = allowRelinkDeleted;
      payload.allow_guardian_multi_link = allowGuardianMultiLink;
    }
    try {
      if (modalType === 'magic_link') {
        const res = await adminApi.approveVerificationLink(id, payload);
        setMessage({ type: 'success', text: res.message || 'Candidate verification approved successfully.' });
        closeReviewModal();
        fetchMagicLinks(magicPagination.current_page);
      } else {
        const res = await adminApi.approveVerification(id, payload);
        setMessage({ type: 'success', text: res.message });
        closeReviewModal();
        fetchVerifications(pagination.current_page);
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Approval failed.';
      setApproveError(errMsg);
      setApproveErrorCode(err.response?.data?.error_code || '');
      setMessage({ type: 'error', text: errMsg });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (!rejectReason || rejectReason.length < 5) {
      alert('Please provide a reason of at least 5 characters.');
      return;
    }

    setActionLoadingId(selectedItem.id);
    setMessage(null);
    try {
      if (modalType === 'magic_link') {
        const res = await adminApi.rejectVerificationLink(selectedItem.id, rejectReason);
        setMessage({ type: 'success', text: (res.message || 'Candidate verification rejected.') + ' (Status updated to Rejected)' });
        closeReviewModal();
        fetchMagicLinks(magicPagination.current_page);
      } else {
        const res = await adminApi.rejectVerification(selectedItem.id, rejectReason);
        setMessage({ type: 'success', text: (res.message || 'Verification marked as rejected.') + ' (Moved from Pending to Rejected status)' });
        closeReviewModal();
        fetchVerifications(pagination.current_page);
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Rejection failed.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteMagicLink = async (id) => {
    if (!window.confirm("Are you sure you want to delete this verification request? This will permanently remove the link and any uploaded document files. The candidate profile itself will NOT be affected.")) return;
    setActionLoadingId(id);
    setMessage(null);
    try {
      const res = await adminApi.deleteVerificationLink(id);
      setMessage({ type: 'success', text: res.message || 'Verification link deleted successfully.' });
      if (selectedItem?.id === id) {
        closeReviewModal();
      }
      fetchMagicLinks(magicPagination.current_page);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to delete verification request.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteRegistered = async (id) => {
    if (!window.confirm("Are you sure you want to delete this verification record? This will permanently remove the record and any uploaded document files. The user account and profile will NOT be affected.")) return;
    setActionLoadingId(id);
    setMessage(null);
    try {
      const res = await adminApi.deleteVerification(id);
      setMessage({ type: 'success', text: res.message || 'Verification record deleted successfully.' });
      if (selectedItem?.id === id) {
        closeReviewModal();
      }
      fetchVerifications(pagination.current_page);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to delete verification record.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const copyMagicLink = (linkItem) => {
    const fullUrl = `${window.location.origin}/verify-doc/${linkItem.token}`;
    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopiedId(linkItem.id);
      setTimeout(() => setCopiedId(null), 2500);
    });
  };

  const renderStatusBadge = (status) => {
    if (status === 'approved') {
      return <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Approved</span>;
    }
    if (status === 'rejected') {
      return <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-rose-500/20 text-rose-400 border border-rose-500/30">Rejected</span>;
    }
    if (status === 'submitted') {
      return <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1 w-max"><CheckCircle2 className="w-3 h-3" /> Submitted</span>;
    }
    if (status === 'expired') {
      return <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-slate-500/20 text-slate-400 border border-slate-500/30">Expired</span>;
    }
    return <span className="px-2.5 py-0.5 rounded text-xs font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">Pending</span>;
  };

  const formatDocType = (type) => {
    switch (type) {
      case 'photo':
        return { label: '📸 Matrimonial Photo', badgeColor: 'bg-magenta-500/15 text-magenta-300 border-magenta-500/30' };
      case 'salary_slip':
        return { label: 'Salary Slip / Income', badgeColor: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' };
      case 'degree':
        return { label: 'Educational Degree', badgeColor: 'bg-purple-500/15 text-purple-300 border-purple-500/30' };
      case 'other':
        return { label: 'Other Document', badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
      case 'cnic':
      default:
        return { label: 'CNIC / National ID', badgeColor: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-Navigation Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-2 bg-navy-900/70 border border-white/10 rounded-2xl">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSection('registered')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'registered'
                ? 'bg-gradient-to-r from-magenta-600 to-pink-600 text-white shadow-lg shadow-magenta-500/25'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Registered Users (In-App Submissions)</span>
            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-white/20">
              {pagination.total || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('magic_links')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'magic_links'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-500/25'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <LinkIcon className="w-4 h-4" />
            <span>Candidate Magic Links (WhatsApp Submissions)</span>
            <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-white/20">
              {magicPagination.total || 0}
            </span>
          </button>
        </div>

        {isSuperAdmin && activeSection === 'registered' && (
          <Button
            size="sm"
            variant="secondary"
            icon={Trash2}
            onClick={() => setShowPurgeModal(true)}
            className="border-rose-500/30 text-rose-300 hover:bg-rose-500/10 text-xs"
          >
            Purge Storage
          </Button>
        )}
      </div>

      {message && (
        <div className={`p-4 rounded-xl text-sm font-medium ${
          message.type === 'success' ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300' : 'bg-rose-500/15 border border-rose-500/30 text-rose-300'
        }`}>
          {message.text}
        </div>
      )}

      {/* SECTION 1: REGISTERED USERS */}
      {activeSection === 'registered' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <form onSubmit={(e) => { e.preventDefault(); fetchVerifications(1); }} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search user name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-navy-800/90 border border-slate-700/80 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-magenta-500"
                />
              </div>
              <Button type="submit" size="sm" variant="primary">Search</Button>
            </form>

            <div className="flex items-center gap-3">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 bg-navy-800/90 border border-slate-700/80 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-magenta-500"
              >
                <option value="">All Types</option>
                <option value="identity">Identity (CNIC)</option>
                <option value="education">Education</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-navy-800/90 border border-slate-700/80 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-magenta-500"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>

              <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => fetchVerifications(pagination.current_page)} isLoading={loading}>
                Refresh
              </Button>
            </div>
          </div>

          {/* Registered Verifications Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-navy-800/60 shadow-sm">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-navy-900/80 text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-white/10">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Submitted</th>
                  <th className="px-5 py-3.5">Reviewer</th>
                  <th className="px-5 py-3.5 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {verifications.length > 0 ? (
                  verifications.map((v) => (
                    <tr key={v.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-white">{v.user?.name || 'User'}</div>
                        <div className="text-xs text-slate-400 font-mono">{v.user?.email}</div>
                      </td>
                      <td className="px-5 py-3.5 capitalize font-semibold text-white">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{v.type === 'identity' ? 'Identity (CNIC)' : 'Education'}</span>
                          {v.type === 'identity' && v.holder_type === 'guardian' && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                              Guardian ID{v.guardian_relation ? ` (${v.guardian_relation})` : ''}
                            </span>
                          )}
                          {(v.live_selfie_path || v.has_live_selfie) && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-magenta-500/20 text-magenta-300 border border-magenta-500/30">
                              <Camera className="w-2.5 h-2.5" /> Live Selfie
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">{renderStatusBadge(v.status)}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-400">
                        {v.submitted_at ? new Date(v.submitted_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-300">
                        {v.reviewer ? v.reviewer.name : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Eye}
                          onClick={() => openReviewModal(v, 'registered')}
                        >
                          Review
                        </Button>

                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRegistered(v.id)}
                            title="Delete verification record"
                            disabled={actionLoadingId === v.id}
                            className="p-1.5 rounded-lg bg-navy-700 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition inline-flex items-center justify-center border border-white/10"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-5 py-8 text-center text-slate-500 text-sm">
                      {loading ? 'Loading verifications...' : 'No verification requests found.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {pagination.last_page > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Showing page {pagination.current_page} of {pagination.last_page}</span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pagination.current_page <= 1}
                  onClick={() => fetchVerifications(pagination.current_page - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={pagination.current_page >= pagination.last_page}
                  onClick={() => fetchVerifications(pagination.current_page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: CANDIDATE MAGIC LINKS (WHATSAPP VERIFICATIONS) */}
      {activeSection === 'magic_links' && (
        <div className="space-y-4">
          {/* Info Notice */}
          <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-800/40 text-xs text-cyan-200 flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <LinkIcon className="w-4 h-4 text-cyan-400 flex-shrink-0" />
              <span>
                These are single-use document verification links generated from <strong>Matchmaker Engine</strong> and sent via WhatsApp to candidates. Candidates upload their CNIC or documents directly without needing an account.
              </span>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            <form onSubmit={(e) => { e.preventDefault(); fetchMagicLinks(1); }} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search candidate code, name or phone..."
                  value={magicSearch}
                  onChange={(e) => setMagicSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-navy-800/90 border border-slate-700/80 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <Button type="submit" size="sm" variant="primary">Search</Button>
            </form>

            <div className="flex items-center gap-3">
              <select
                value={magicStatusFilter}
                onChange={(e) => setMagicStatusFilter(e.target.value)}
                className="px-3 py-2 bg-navy-800/90 border border-slate-700/80 rounded-xl text-sm text-slate-300 focus:outline-none focus:border-cyan-500"
              >
                <option value="">All Statuses</option>
                <option value="submitted">Submitted (Needs Review)</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending (Waiting on Candidate)</option>
                <option value="rejected">Rejected</option>
              </select>

              <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => fetchMagicLinks(magicPagination.current_page)} isLoading={loading}>
                Refresh
              </Button>
            </div>
          </div>

          {/* Magic Links Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-navy-800/60 shadow-sm">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-navy-900/80 text-xs font-semibold uppercase tracking-wider text-slate-400 border-b border-white/10">
                <tr>
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-5 py-3.5">Phone / Contact</th>
                  <th className="px-5 py-3.5">Doc Type</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Photos Submitted</th>
                  <th className="px-5 py-3.5">Reviewer</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {magicLinks.length > 0 ? (
                  magicLinks.map((link) => {
                    const hasPhotos = !!(link.document_front_path || link.document_back_path || link.live_selfie_path);
                    return (
                      <tr key={link.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">
                              {link.candidate_name || `Candidate #${link.candidate_code}`}
                            </span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                              {link.candidate_code}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 capitalize">
                            Source: {link.candidate_type === 'assisted' ? 'Assisted Matchmaker' : 'Registered Profile'}
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-xs">
                          {link.phone ? (
                            <span className="font-mono text-slate-300 flex items-center gap-1">
                              <PhoneCall className="w-3 h-3 text-emerald-400" />
                              {link.phone}
                            </span>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>

                        <td className="px-5 py-3.5">
                          {(() => {
                            const info = formatDocType(link.document_type);
                            return (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${info.badgeColor}`}>
                                  {info.label}
                                </span>
                                {link.live_selfie_path && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-magenta-500/20 text-magenta-300 border border-magenta-500/30">
                                    <Camera className="w-2.5 h-2.5" /> Live Selfie
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>

                        <td className="px-5 py-3.5">
                          {renderStatusBadge(link.status)}
                        </td>

                        <td className="px-5 py-3.5 text-xs">
                          {hasPhotos ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Uploaded ({link.submitted_at ? new Date(link.submitted_at).toLocaleDateString() : 'Yes'})
                            </span>
                          ) : (
                            <span className="text-slate-500 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Awaiting upload
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-xs text-slate-300">
                          {link.reviewer ? link.reviewer.name : '—'}
                        </td>

                        <td className="px-5 py-3.5 text-right space-x-2">
                          <Button
                            size="sm"
                            variant={hasPhotos && link.status === 'submitted' ? 'primary' : 'secondary'}
                            icon={Eye}
                            onClick={() => openReviewModal(link, 'magic_link')}
                          >
                            {hasPhotos ? 'Review Photos' : 'Details'}
                          </Button>

                          <button
                            type="button"
                            onClick={() => copyMagicLink(link)}
                            title="Copy candidate verification link"
                            className="p-1.5 rounded-lg bg-navy-700 hover:bg-navy-600 text-slate-300 hover:text-white transition inline-flex items-center justify-center border border-white/10"
                          >
                            {copiedId === link.id ? (
                              <Check className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>

                          {isSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteMagicLink(link.id)}
                              title="Delete verification request"
                              disabled={actionLoadingId === link.id}
                              className="p-1.5 rounded-lg bg-navy-700 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition inline-flex items-center justify-center border border-white/10"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7" className="px-5 py-8 text-center text-slate-500 text-sm">
                      {loading ? 'Loading candidate magic links...' : 'No candidate verification links found.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {magicPagination.last_page > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Showing page {magicPagination.current_page} of {magicPagination.last_page}</span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={magicPagination.current_page <= 1}
                  onClick={() => fetchMagicLinks(magicPagination.current_page - 1)}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={magicPagination.current_page >= magicPagination.last_page}
                  onClick={() => fetchMagicLinks(magicPagination.current_page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* REVIEW & DETAIL MODAL (Supports both Registered & Magic Links) */}
      {selectedItem && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-start justify-center p-4 sm:p-6 pt-20 sm:pt-24 pb-8 overflow-y-auto">
          <div className="bg-navy-900 border border-white/15 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white capitalize flex items-center gap-2">
                  <span>
                    {modalType === 'magic_link'
                      ? `Candidate Document: ${formatDocType(selectedItem.document_type).label}`
                      : `Review ${selectedItem.type} Verification`}
                  </span>
                  {modalType === 'registered' && selectedItem.user?.profile?.date_of_birth && (
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-magenta-500/20 text-magenta-300 border border-magenta-500/30 font-semibold tracking-wide">
                      Age: {calculateAge(selectedItem.user.profile.date_of_birth)} yrs
                    </span>
                  )}
                </h3>

                {modalType === 'magic_link' ? (
                  <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                    <span>Candidate: <strong className="text-slate-200">{selectedItem.candidate_name || `#${selectedItem.candidate_code}`}</strong></span>
                    <span className="font-mono text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                      Code: {selectedItem.candidate_code}
                    </span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${formatDocType(selectedItem.document_type).badgeColor}`}>
                      Requested: {formatDocType(selectedItem.document_type).label}
                    </span>
                    {selectedItem.phone && (
                      <span className="text-emerald-300 font-mono flex items-center gap-1">
                        <PhoneCall className="w-3 h-3" />
                        {selectedItem.phone}
                      </span>
                    )}
                    <span className="capitalize text-slate-400">
                      Status: {selectedItem.status}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                    <span>User: <strong className="text-slate-200">{selectedItem.user?.name}</strong> ({selectedItem.user?.email})</span>
                    {selectedItem.user?.profile?.education && (
                      <span className="text-cyan-300 font-semibold bg-cyan-500/15 px-2 py-0.5 rounded border border-cyan-500/30">
                        Education: {selectedItem.user.profile.education}
                      </span>
                    )}
                    {selectedItem.user?.profile && (
                      editingDobId === selectedItem.user.profile.id ? (
                        <span className="inline-flex items-center gap-1.5 bg-navy-900 border border-slate-700 px-2 py-0.5 rounded">
                          <input
                            type="date"
                            value={dobInput}
                            onChange={(e) => setDobInput(e.target.value)}
                            className="bg-navy-950 text-white text-xs px-1.5 py-0.5 rounded border border-slate-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={dobSaving}
                            onClick={handleSaveVerificationDob}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-2 py-0.5 rounded font-bold transition disabled:opacity-50"
                          >
                            {dobSaving ? '...' : 'Save'}
                          </button>
                          <button
                            type="button"
                            disabled={dobSaving}
                            onClick={() => setEditingDobId(null)}
                            className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-1.5 py-0.5 rounded transition"
                          >
                            ✕
                          </button>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-emerald-300 font-mono">
                          <span>DOB: {selectedItem.user.profile.date_of_birth ? String(selectedItem.user.profile.date_of_birth).substring(0, 10) : 'N/A'}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDobId(selectedItem.user.profile.id);
                              setDobInput(selectedItem.user.profile.date_of_birth ? String(selectedItem.user.profile.date_of_birth).substring(0, 10) : '');
                            }}
                            className="text-[11px] text-cyan-400 hover:text-cyan-300 underline font-sans font-semibold ml-0.5"
                            title="Correct Date of Birth from CNIC"
                          >
                            Edit
                          </button>
                        </span>
                      )
                    )}
                    {selectedItem.user?.profile?.gender && (
                      <span className="capitalize text-slate-300">
                        Gender: {selectedItem.user.profile.gender}
                      </span>
                    )}
                    {selectedItem.user?.profile?.managed_by && (
                      <span className="capitalize text-slate-300">
                        Managed by: {selectedItem.user.profile.managed_by}
                      </span>
                    )}
                  </p>
                )}
                {modalType === 'registered' && selectedItem.type === 'identity' && selectedItem.holder_type !== 'guardian' && (
                  <div className="mt-2 p-2.5 rounded-xl bg-navy-800/90 border border-slate-700 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-300">
                      Submitted as: <strong className="text-emerald-300">👤 Candidate (Self)</strong>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={holderRelationPick}
                        onChange={(e) => setHolderRelationPick(e.target.value)}
                        className="px-2 py-1 rounded bg-navy-900 border border-slate-700 text-[11px] text-white"
                      >
                        <option value="father">Father</option>
                        <option value="mother">Mother</option>
                        <option value="brother">Brother</option>
                        <option value="sister">Sister</option>
                        <option value="guardian">Guardian</option>
                      </select>
                      <button
                        type="button"
                        disabled={switchingHolder}
                        onClick={() => handleSwitchHolderType('guardian', holderRelationPick)}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 font-bold text-[11px] transition disabled:opacity-50 cursor-pointer"
                      >
                        {switchingHolder ? 'Switching...' : '⇄ Switch to Parent/Guardian'}
                      </button>
                    </div>
                  </div>
                )}
                {modalType === 'registered' && selectedItem.type === 'identity' && selectedItem.holder_type === 'guardian' && (() => {
                  const candidateDob = selectedItem.user?.profile?.date_of_birth
                    ? String(selectedItem.user.profile.date_of_birth).substring(0, 10)
                    : '';
                  const candidateAgeNow = calculateAge(candidateDob);
                  const ageCheck = evaluateGuardianAgeGap(
                    guardianDobInput,
                    candidateDob,
                    selectedItem.guardian_relation
                  );

                  return (
                    <div className="mt-2 p-3 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-xs text-cyan-200 space-y-2.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-bold text-cyan-300">
                            🛡️ Parent / Guardian ID Submission ({selectedItem.guardian_relation ? selectedItem.guardian_relation.toUpperCase() : 'GUARDIAN'}
                            {selectedItem.guardian_name ? ` — ${selectedItem.guardian_name}` : ''})
                          </div>
                          <button
                            type="button"
                            disabled={switchingHolder}
                            onClick={() => handleSwitchHolderType('candidate')}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 font-bold text-[11px] transition disabled:opacity-50 cursor-pointer"
                            title="User accidentally picked Guardian instead of Self? Click to switch without re-upload"
                          >
                            {switchingHolder ? 'Switching...' : '⇄ Switch to Candidate (Self)'}
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-200 leading-relaxed">
                          Match the live selfie against the <strong>Parent/Guardian&apos;s CNIC</strong> (candidate photo was intentionally not collected). Approving will display the <strong>Parent / Guardian ID Submitted</strong> badge and lock Managed By to family/guardian.
                        </p>
                      </div>

                      {/* Guardian vs Candidate Age Gap Plausibility Helper */}
                      <div className="p-2.5 rounded-lg bg-navy-950/80 border border-cyan-500/30 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="text-[11px] font-bold text-white">
                            Parent / Child Age Gap Check (Enter Guardian DOB from CNIC):
                          </label>
                          <span className="text-[11px] font-mono text-slate-300">
                            Candidate: {candidateAgeNow !== null ? `${candidateAgeNow} yrs (${candidateDob})` : 'DOB N/A'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="date"
                            value={guardianDobInput}
                            onChange={(e) => setGuardianDobInput(e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg bg-navy-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
                          />
                          {guardianDobInput && (
                            <button
                              type="button"
                              onClick={() => setGuardianDobInput('')}
                              className="text-[11px] text-slate-400 hover:text-white underline"
                            >
                              Clear
                            </button>
                          )}
                        </div>

                        {ageCheck && (
                          <div
                            className={`p-2 rounded-lg border text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                              ageCheck.level === 'ok'
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                                : ageCheck.level === 'warning'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                                : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                            }`}
                          >
                            <span className="font-bold">
                              {ageCheck.level === 'ok' ? '🟢 ' : ageCheck.level === 'warning' ? '🟡 ' : '🔴 '}
                              {ageCheck.badge}
                            </span>
                            <span className="text-slate-200">{ageCheck.detail}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <button 
                onClick={closeReviewModal} 
                className="text-slate-400 hover:text-white text-xs px-2.5 py-1 rounded-lg bg-navy-800 transition"
              >
                ✕ Close
              </button>
            </div>

            {/* Document Content / Photos */}
            {modalType === 'magic_link' && !selectedItem.document_front_path && !selectedItem.document_back_path && !selectedItem.live_selfie_path ? (
              <div className="p-6 rounded-xl bg-navy-800/80 border border-white/5 text-center space-y-3">
                <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                <div className="text-sm font-bold text-white">No Photos Uploaded Yet</div>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  The candidate has received this verification link via WhatsApp, but has not yet uploaded their document pictures.
                </p>
                <div className="pt-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Copy}
                    onClick={() => copyMagicLink(selectedItem)}
                  >
                    {copiedId === selectedItem.id ? 'Copied Verification Link!' : 'Copy Magic Link for Candidate'}
                  </Button>
                </div>
              </div>
            ) : selectedItem.documents_purged_at ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-amber-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Physical Document Images Purged (Storage Cleared)</span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  The original uploaded image files were permanently deleted to free server disk space per retention policy.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-navy-800/80 border border-white/5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Uploaded Document &amp; Verification Media
                  </span>
                  {!isCompareMode && activeDoc && (
                    <button
                      type="button"
                      onClick={() => window.open(activeDoc.url, '_blank')}
                      className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:text-cyan-200 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open Full Size in New Tab
                    </button>
                  )}
                </div>

                {/* Side / Document Selectors */}
                {(() => {
                  const hasSelfie = Boolean(selectedItem.live_selfie_path || selectedItem.has_live_selfie);
                  const hasFront = Boolean(selectedItem.document_front_path);
                  const canCompare = hasSelfie && hasFront;

                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      {canCompare && (
                        <button
                          type="button"
                          onClick={() => handleLoadCompare(selectedItem, modalType === 'magic_link')}
                          disabled={compareLoading}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
                            isCompareMode
                              ? 'bg-gradient-to-r from-magenta-600 to-cyan-600 text-white border-magenta-400 shadow-md shadow-magenta-500/20'
                              : 'bg-navy-900 hover:bg-navy-750 border-magenta-500/40 text-magenta-300'
                          }`}
                        >
                          {compareLoading ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          )}
                          ⚡ Side-by-Side Face Match
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleLoadDoc(selectedItem, 'front', 'Document Front Side', modalType === 'magic_link')}
                        disabled={docLoading === 'front' || !selectedItem.document_front_path}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                          !isCompareMode && activeDoc?.side === 'front'
                            ? 'bg-cyan-600/20 border-cyan-500/60 text-white shadow-sm'
                            : selectedItem.document_front_path
                            ? 'bg-navy-900 hover:bg-navy-750 border-white/10 text-slate-300'
                            : 'bg-navy-950/50 border-dashed border-slate-700/50 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        {docLoading === 'front' ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        Front Side {selectedItem.document_front_path ? '✓' : '(None)'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLoadDoc(selectedItem, 'back', 'Document Back Side', modalType === 'magic_link')}
                        disabled={docLoading === 'back' || !selectedItem.document_back_path}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                          !isCompareMode && activeDoc?.side === 'back'
                            ? 'bg-cyan-600/20 border-cyan-500/60 text-white shadow-sm'
                            : selectedItem.document_back_path
                            ? 'bg-navy-900 hover:bg-navy-750 border-white/10 text-slate-300'
                            : 'bg-navy-950/50 border-dashed border-slate-700/50 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        {docLoading === 'back' ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Eye className="w-3.5 h-3.5" />
                        )}
                        Back Side {selectedItem.document_back_path ? '✓' : '(None)'}
                      </button>

                      {hasSelfie && (
                        <button
                          type="button"
                          onClick={() => handleLoadDoc(selectedItem, 'selfie', 'Live Front Camera Selfie', modalType === 'magic_link')}
                          disabled={docLoading === 'selfie'}
                          className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                            !isCompareMode && activeDoc?.side === 'selfie'
                              ? 'bg-magenta-600/20 border-magenta-500/60 text-white shadow-sm'
                              : 'bg-navy-900 hover:bg-navy-750 border-magenta-500/30 text-magenta-300'
                          }`}
                        >
                          {docLoading === 'selfie' ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Camera className="w-3.5 h-3.5" />
                          )}
                          Live Selfie ✓
                        </button>
                      )}
                    </div>
                  );
                })()}

                {/* Display Container: Side-by-Side OR Single Document */}
                {isCompareMode ? (
                  <div className="space-y-3">
                    <div className="p-2.5 rounded-xl bg-magenta-950/40 border border-magenta-500/30 text-xs text-slate-300 flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-magenta-400 shrink-0" />
                        <span><strong>Free Visual Face Match:</strong> Compare the live front-camera selfie with the candidate's CNIC document photo.</span>
                      </div>
                      <span className="text-[10px] text-emerald-400 font-mono bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
                        100% Free • Anti-Spoofing
                      </span>
                    </div>

                    {compareLoading ? (
                      <div className="flex flex-col items-center justify-center gap-2 py-12 text-slate-400 text-xs">
                        <RefreshCw className="w-6 h-6 animate-spin text-magenta-400" />
                        <span>Loading live selfie and document side-by-side...</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Live Selfie Column */}
                        <div className="bg-navy-950 rounded-xl p-3 border border-magenta-500/30 flex flex-col items-center">
                          <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-xs font-bold text-magenta-300">
                            <span className="flex items-center gap-1.5">
                              <Camera className="w-3.5 h-3.5 text-magenta-400" /> Live Captured Selfie
                            </span>
                            {compareDocs.selfie?.url && (
                              <button
                                type="button"
                                onClick={() => window.open(compareDocs.selfie.url, '_blank')}
                                className="text-[10px] text-slate-400 hover:text-white inline-flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" /> Full Size
                              </button>
                            )}
                          </div>
                          {compareDocs.selfie?.url ? (
                            <img
                              src={compareDocs.selfie.url}
                              alt="Live Selfie"
                              className="max-h-[360px] max-w-full rounded-lg object-contain shadow-lg border border-white/5"
                            />
                          ) : (
                            <div className="py-12 text-center text-xs text-slate-500">Live selfie not available</div>
                          )}
                        </div>

                        {/* CNIC Front Column */}
                        <div className="bg-navy-950 rounded-xl p-3 border border-cyan-500/30 flex flex-col items-center">
                          <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-xs font-bold text-cyan-300">
                            <span className="flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-cyan-400" /> CNIC / Document Front
                            </span>
                            {compareDocs.front?.url && (
                              <button
                                type="button"
                                onClick={() => window.open(compareDocs.front.url, '_blank')}
                                className="text-[10px] text-slate-400 hover:text-white inline-flex items-center gap-1"
                              >
                                <ExternalLink className="w-3 h-3" /> Full Size
                              </button>
                            )}
                          </div>
                          {compareDocs.front?.url ? (
                            <img
                              src={compareDocs.front.url}
                              alt="Document Front"
                              className="max-h-[360px] max-w-full rounded-lg object-contain shadow-lg border border-white/5"
                            />
                          ) : (
                            <div className="py-12 text-center text-xs text-slate-500">Front document not available</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Single Document Container */
                  <div className="rounded-xl border border-white/10 bg-navy-950 p-2 min-h-[240px] flex items-center justify-center overflow-hidden">
                    {docLoading ? (
                      <div className="flex flex-col items-center gap-2 py-8 text-slate-400 text-xs">
                        <RefreshCw className="w-6 h-6 animate-spin text-cyan-400" />
                        <span>Loading private document photo securely...</span>
                      </div>
                    ) : docError ? (
                      <div className="flex flex-col items-center gap-2 py-6 text-rose-400 text-xs text-center px-4">
                        <AlertCircle className="w-6 h-6 text-rose-500" />
                        <span>{docError}</span>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleLoadDoc(selectedItem, activeDoc?.side || 'front', activeDoc?.label || 'Document', modalType === 'magic_link')}
                        >
                          Retry
                        </Button>
                      </div>
                    ) : activeDoc ? (
                      activeDoc.mime?.startsWith('image/') ? (
                        <img
                          src={activeDoc.url}
                          alt={activeDoc.label}
                          className="max-h-[380px] max-w-full object-contain rounded shadow-lg"
                        />
                      ) : activeDoc.mime === 'application/pdf' ? (
                        <iframe
                          src={activeDoc.url}
                          title={activeDoc.label}
                          className="w-full h-[400px] rounded border-0 bg-white"
                        />
                      ) : (
                        <div className="text-center py-6 text-xs text-slate-300">
                          <p className="mb-2">Document format: {activeDoc.mime}</p>
                          <button
                            type="button"
                            onClick={() => window.open(activeDoc.url, '_blank')}
                            className="px-3 py-1.5 rounded-lg bg-cyan-600 text-white font-medium hover:bg-cyan-500 transition"
                          >
                            Open Document
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="py-8 text-center text-xs text-slate-500">
                        Click a document button above to view photo
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedItem.rejection_reason && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-300">
                <strong>Current Rejection Reason:</strong> {selectedItem.rejection_reason}
              </div>
            )}

            {/* CNIC / NICOP / Passport Number Recording (saves to cnic_records, checks duplicates, grants eligible bonus) */}
            {((modalType === 'registered' && selectedItem.type === 'identity') ||
              (modalType === 'magic_link' && ['candidate', 'profile'].includes(selectedItem.candidate_type) && selectedItem.document_type !== 'degree')) && (
              <div className="p-3.5 rounded-xl bg-navy-850 border border-slate-700/80 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-xs font-bold text-white">
                      ID Number (CNIC / NICOP / Passport — Unique Check)
                    </label>
                    {selectedItem.user?.profile?.country && selectedItem.user.profile.country !== 'Pakistan' && (
                      <span className="text-[10px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded">
                        🌍 {selectedItem.user.profile.country}
                      </span>
                    )}
                  </div>
                  {selectedItem.user?.cnic_record?.cnic_masked && (
                    <span className="text-[11px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded">
                      Saved: {selectedItem.user.cnic_record.cnic_masked}
                    </span>
                  )}
                </div>

                <div className="inline-flex rounded-lg bg-navy-950 p-0.5 border border-slate-700">
                  <button
                    type="button"
                    onClick={() => setIdTypeInput('cnic')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                      idTypeInput === 'cnic'
                        ? 'bg-magenta-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    CNIC / NICOP (13-Digit)
                  </button>
                  <button
                    type="button"
                    onClick={() => setIdTypeInput('passport')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                      idTypeInput === 'passport'
                        ? 'bg-cyan-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Passport (Overseas)
                  </button>
                </div>

                <input
                  type="text"
                  value={cnicInput}
                  onChange={(e) => setCnicInput(e.target.value)}
                  placeholder={
                    idTypeInput === 'passport'
                      ? 'Enter Passport Number (e.g. AB1234567 or 543210987)'
                      : 'Enter 13-digit CNIC or NICOP (e.g. 35202-1234567-1)'
                  }
                  className="w-full px-3 py-2 bg-navy-900 border border-slate-700 rounded-lg text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-magenta-500"
                />
                <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowRelinkDeleted}
                    onChange={(e) => setAllowRelinkDeleted(e.target.checked)}
                    className="rounded border-slate-600 bg-navy-900 text-magenta-500"
                  />
                  <span>Allow re-linking if CNIC belonged to a deleted account (0 free credits granted)</span>
                </label>
                {modalType === 'registered' &&
                  (selectedItem.holder_type === 'guardian' ||
                    approveErrorCode === 'DUPLICATE_CNIC_GUARDIAN_LINKABLE' ||
                    allowGuardianMultiLink) && (
                  <label className="flex items-start gap-2 text-[11px] text-cyan-200 bg-cyan-500/10 border border-cyan-500/25 rounded-lg p-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowGuardianMultiLink}
                      onChange={(e) => setAllowGuardianMultiLink(e.target.checked)}
                      className="rounded border-cyan-500/50 bg-navy-900 text-cyan-400 mt-0.5"
                    />
                    <span>
                      <strong>Allow linking this CNIC to an additional family/own profile</strong> (links accounts to the same CNIC record; max 1 Self profile &amp; max 1 free credit per CNIC)
                    </span>
                  </label>
                )}
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Entering the CNIC blocks duplicate profiles and automatically grants a free unlock credit if eligible under current Admin Credit Settings.
                </p>
                {approveError && (
                  <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs text-rose-300 font-medium">
                    {approveError}
                  </div>
                )}
              </div>
            )}

            {/* Action Bar */}
            {showRejectForm ? (
              <form onSubmit={handleReject} className="space-y-3 pt-2 border-t border-white/10">
                <label className="block text-xs font-semibold text-slate-300">
                  Reason for Rejection *
                </label>
                <textarea
                  rows="3"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Image is blurry, edges are cut off, or expired document. Please re-upload a clear picture."
                  className="w-full p-3 bg-navy-850 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
                <div className="flex items-center justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setShowRejectForm(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" variant="danger" type="submit" isLoading={actionLoadingId === selectedItem.id}>
                    Confirm Rejection
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between pt-3 border-t border-white/10 gap-2.5">
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <Button size="sm" variant="danger" onClick={() => setShowRejectForm(true)} className="flex-1 sm:flex-none justify-center">
                    Reject Submission
                  </Button>
                  {isSuperAdmin && (
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      icon={Trash2}
                      className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 flex-1 sm:flex-none justify-center"
                      onClick={() => {
                        if (modalType === 'magic_link') {
                          handleDeleteMagicLink(selectedItem.id);
                        } else {
                          handleDeleteRegistered(selectedItem.id);
                        }
                      }}
                      isLoading={actionLoadingId === selectedItem.id}
                    >
                      Delete Record
                    </Button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  {activeDoc && activeDoc.mime?.startsWith('image/') && (
                    <Button 
                      size="sm" 
                      variant="primary" 
                      icon={Sparkles} 
                      className="bg-gradient-to-r from-magenta-600 to-purple-600 hover:from-magenta-500 text-white font-bold flex-1 sm:flex-none justify-center"
                      onClick={() => setWatermarkModalData({
                        isOpen: true,
                        photoBlobUrl: activeDoc.url,
                        candidateCode: selectedItem.candidate_code || selectedItem.user?.profile?.profile_code || 'Candidate',
                        candidateName: selectedItem.candidate_name || selectedItem.user?.name || 'Candidate',
                      })}
                    >
                      Watermark &amp; Export
                    </Button>
                  )}
                  <Button 
                    size="sm" 
                    variant="primary" 
                    icon={CheckCircle2} 
                    onClick={() => handleApprove(selectedItem.id)}
                    isLoading={actionLoadingId === selectedItem.id}
                    className="flex-1 sm:flex-none justify-center font-bold"
                  >
                    Approve Verification
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Purge Storage Modal */}
      {showPurgeModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-start justify-center p-4 sm:p-6 pt-20 sm:pt-24 pb-8 overflow-y-auto">
          <div className="bg-navy-900 border border-rose-500/30 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl my-auto">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 flex items-center justify-center">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Purge Stored Documents</h3>
                <p className="text-xs text-slate-400">Free server disk space safely</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              This action permanently removes the raw document images (CNIC and Degree files) from server disk. 
              <strong className="text-emerald-400"> User verification badges and audit records will remain 100% active.</strong>
            </p>

            <form onSubmit={handlePurge} className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Select Retention Threshold:
                </label>
                <select
                  value={purgeDays}
                  onChange={(e) => setPurgeDays(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-navy-800 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500"
                >
                  <option value={30}>Approved documents older than 30 days (Recommended)</option>
                  <option value={60}>Approved documents older than 60 days</option>
                  <option value={90}>Approved documents older than 90 days</option>
                  <option value={0}>All approved documents (Purge immediately)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <Button size="sm" variant="ghost" onClick={() => setShowPurgeModal(false)}>
                  Cancel
                </Button>
                <Button size="sm" variant="danger" type="submit" isLoading={purging}>
                  Confirm Purge
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Watermark Studio Modal */}
      {watermarkModalData && (
        <AdminPhotoWatermarkModal
          isOpen={watermarkModalData.isOpen}
          onClose={() => setWatermarkModalData(null)}
          photoBlobUrl={watermarkModalData.photoBlobUrl}
          candidateCode={watermarkModalData.candidateCode}
          candidateName={watermarkModalData.candidateName}
        />
      )}
    </div>
  );
}
