import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
  Alert,
  Modal,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Linking,
  Image,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import * as ScreenCapture from 'expo-screen-capture';
import { Colors } from '../../constants/colors';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { requestsApi } from '../../api/requests';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Config } from '../../constants/config';
import OnboardingBanner from '../../components/common/OnboardingBanner';
import GenderAvatar from '../../components/common/GenderAvatar';
import ProposalChatModal from '../../components/requests/ProposalChatModal';
import { FloatingEmptyIcon } from '../../components/common/MicroAnimations';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export default function ProposalsScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const {
    isIdentityVerified,
    user,
    token,
    refreshUser,
    contactUnlockFee,
    contactUnlockOriginalFee,
  } = useAuth();
  const viewerProfileCode = user?.profile?.profile_code || user?.profile_code || user?.code || 'MEMBER';
  const viewerPhone = user?.phone || user?.profile?.phone || 'CONFIDENTIAL';
  const queryClient = useQueryClient();
  const [typeTab, setTypeTab] = useState('received'); // 'received' | 'sent' | 'chats'
  const [statusFilter, setStatusFilter] = useState(''); // '' (all), 'pending', 'accepted', 'declined', 'cancelled', 'expired'
  const [copiedCode, setCopiedCode] = useState(null);
  const [expandedCode, setExpandedCode] = useState(null);

  useEffect(() => {
    setExpandedCode(null);
  }, [typeTab, statusFilter]);

  // Accept Proposal Modal States
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [receiverAnswers, setReceiverAnswers] = useState('');
  const [receiverIntro, setReceiverIntro] = useState('');
  const [receiverQuestions, setReceiverQuestions] = useState('');
  const [acceptSubmitting, setAcceptSubmitting] = useState(false);

  // Reply Modal States (Sender answers receiver's counter questions)
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [replyTarget, setReplyTarget] = useState(null);
  const [senderAnswers, setSenderAnswers] = useState('');
  const [replySubmitting, setReplySubmitting] = useState(false);

  // Edit Initial Proposal Modal States (Sender edits pending proposal upon revision request)
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [editSenderIntro, setEditSenderIntro] = useState('');
  const [editSenderQuestions, setEditSenderQuestions] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Contact Unlock Modal States
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [contactTarget, setContactTarget] = useState(null);
  const [contactData, setContactData] = useState(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [unlockStatus, setUnlockStatus] = useState(null);
  const [manualTid, setManualTid] = useState('');
  const [receiptAsset, setReceiptAsset] = useState(null);
  const [submittingProof, setSubmittingProof] = useState(false);
  const [copiedTill, setCopiedTill] = useState(false);
  const [copiedIban, setCopiedIban] = useState(false);
  const [unlockPhone, setUnlockPhone] = useState('');
  const [unlockOtp, setUnlockOtp] = useState('');
  const [otpStep, setOtpStep] = useState('input_phone');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [usingCredit, setUsingCredit] = useState(false);
  const [showPaymentWhenCredited, setShowPaymentWhenCredited] = useState(false);
  const [receiverWantsToPay, setReceiverWantsToPay] = useState(false);
  const [pendingOpenChatCode, setPendingOpenChatCode] = useState(null);

  const liveUnlockFee = Number(unlockStatus?.unlock_fee ?? contactUnlockFee ?? 1000);
  const liveOriginalFee = Number(unlockStatus?.unlock_original_fee ?? contactUnlockOriginalFee ?? 2500);
  const hasUnlockDiscount = liveOriginalFee > liveUnlockFee;
  const liveFeeFormatted = Math.round(liveUnlockFee).toLocaleString('en-US');
  const liveOriginalFormatted = Math.round(liveOriginalFee).toLocaleString('en-US');

  // Private Photo States
  const [photoTarget, setPhotoTarget] = useState(null);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [viewerModalOpen, setViewerModalOpen] = useState(false);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerError, setViewerError] = useState(null);
  const [viewerPhotoBase64, setViewerPhotoBase64] = useState(null);
  const [viewerWatermarkText, setViewerWatermarkText] = useState(null);
  const [viewerWatermarkLevel, setViewerWatermarkLevel] = useState('medium');
  const [isHoldingPhoto, setIsHoldingPhoto] = useState(false);
  const [uploadPhotoAsset, setUploadPhotoAsset] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Dynamic screen capture protection: strictly prevent screenshots and screen recordings only when sensitive photo viewer modal is open
  useEffect(() => {
    if (viewerModalOpen) {
      ScreenCapture.preventScreenCaptureAsync('proposal-photo-viewer').catch(() => {});
    } else {
      ScreenCapture.allowScreenCaptureAsync('proposal-photo-viewer').catch(() => {});
    }

    return () => {
      ScreenCapture.allowScreenCaptureAsync('proposal-photo-viewer').catch(() => {});
    };
  }, [viewerModalOpen]);

  // Assisted Inquiry Reply States
  const [assistedReplyModalOpen, setAssistedReplyModalOpen] = useState(false);
  const [selectedAssistedInquiry, setSelectedAssistedInquiry] = useState(null);
  const [assistedReplyText, setAssistedReplyText] = useState('');
  const [submittingAssistedReply, setSubmittingAssistedReply] = useState(false);

  // Proposal Q&A Chat Modal States
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatProposal, setChatProposal] = useState(null);

  // Sync deep-link route params (e.g. tapping a "New Proposal Message" push notification)
  useEffect(() => {
    const paramTab = route?.params?.tab;
    const paramCode = route?.params?.requestCode;
    if (paramTab) {
      if (['received', 'sent', 'chats', 'assisted'].includes(paramTab)) {
        setTypeTab(paramTab);
      } else if (paramTab === 'accepted') {
        setTypeTab('received');
        setStatusFilter('accepted');
      }
    }
    if (paramCode && paramTab === 'chats') {
      setPendingOpenChatCode(String(paramCode));
    }
  }, [route?.params?.tab, route?.params?.requestCode]);

  const {
    data: counts = { received: 0, sent: 0, assisted_inquiries: 0, active_chats: 0, unread_messages: 0 },
    refetch: refetchCounts,
  } = useQuery({
    queryKey: ['request_counts'],
    queryFn: async () => {
      const res = await requestsApi.getRequestCounts();
      return res?.success && res?.data
        ? res.data
        : { received: 0, sent: 0, assisted_inquiries: 0, active_chats: 0, unread_messages: 0 };
    },
  });

  const {
    data: requests = [],
    isLoading: loading,
    isRefetching: refreshing,
    refetch: refetchRequests,
  } = useQuery({
    queryKey: ['requests', typeTab, statusFilter],
    queryFn: async () => {
      let res;
      if (typeTab === 'assisted') {
        res = await requestsApi.getMyAssistedInquiries();
      } else if (typeTab === 'chats') {
        res = await requestsApi.getActiveChats();
      } else if (typeTab === 'received') {
        const params = {};
        if (statusFilter) params.status = statusFilter;
        res = await requestsApi.getReceivedRequests(params);
      } else {
        const params = {};
        if (statusFilter) params.status = statusFilter;
        res = await requestsApi.getSentRequests(params);
      }
      const rawList = res?.data?.data || res?.data || res || [];
      return Array.isArray(rawList) ? rawList : [];
    },
  });

  // Auto-open specific proposal Q&A chat modal when navigated from push notification
  useEffect(() => {
    if (pendingOpenChatCode && !loading && Array.isArray(requests) && requests.length > 0) {
      const target = requests.find(
        (r) => String(r.request_code) === pendingOpenChatCode || String(r.id) === pendingOpenChatCode
      );
      if (target) {
        setChatProposal(target);
        setChatModalOpen(true);
        setPendingOpenChatCode(null);
      }
    }
  }, [pendingOpenChatCode, loading, requests]);

  const onRefresh = useCallback(() => {
    refetchRequests();
    refetchCounts();
  }, [refetchRequests, refetchCounts]);

  const fetchRequests = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['requests'] });
    queryClient.invalidateQueries({ queryKey: ['request_counts'] });
  }, [queryClient]);

  const fetchCounts = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['request_counts'] });
    refetchCounts();
  }, [queryClient, refetchCounts]);

  const handleCopyCode = async (code) => {
    if (!code) return;
    try {
      await Clipboard.setStringAsync(String(code));
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (e) {
      // Ignore
    }
  };

  // 1. Accept Proposal / Edit Response Handlers
  const handleInitiateAccept = (proposal) => {
    if (!isIdentityVerified) {
      Alert.alert(
        'Identity Verification Required / شناختی تصدیق درکار ہے',
        'Identity verification (CNIC + Live Selfie) is required before accepting a Rishta proposal. Please verify your identity first to proceed.',
        [
          { text: 'Cancel / منسوخ', style: 'cancel' },
          {
            text: 'Verify Identity Now / تصدیق کریں',
            onPress: () => navigation.navigate('Verification'),
          },
        ]
      );
      return;
    }

    setSelectedProposal(proposal);
    setReceiverAnswers(proposal.receiver_answers || '');
    setReceiverIntro(proposal.receiver_intro || '');
    setReceiverQuestions(proposal.receiver_questions || '');
    setAcceptModalOpen(true);
  };

  const handleSubmitAccept = async () => {
    if (!selectedProposal) return;
    setAcceptSubmitting(true);
    try {
      const targetCode = selectedProposal.request_code || selectedProposal.id;
      const res = await requestsApi.respondToRequest(targetCode, 'accept', {
        receiver_answers: receiverAnswers.trim() || null,
        receiver_intro: receiverIntro.trim() || null,
        receiver_questions: receiverQuestions.trim() || null,
      });

      setAcceptModalOpen(false);
      setSelectedProposal(null);
      fetchRequests();
      fetchCounts();

      Alert.alert(
        'Proposal Accepted / رشتہ منظور',
        res?.message || 'Your response and questions have been submitted for moderation review and will be delivered to the candidate family once approved.'
      );
    } catch (err) {
      const errData = err.response?.data;
      const errCode = errData?.error_code || errData?.error;
      const isIdReq = errCode === 'IDENTITY_VERIFICATION_REQUIRED'
        || errData?.message?.toLowerCase().includes('identity verification')
        || errData?.message?.toLowerCase().includes('cnic');

      if (isIdReq) {
        setAcceptModalOpen(false);
        Alert.alert(
          'Identity Verification Required / شناختی تصدیق درکار ہے',
          'Identity verification (CNIC + Live Selfie) is required before accepting a Rishta proposal. Please complete verification first.',
          [
            { text: 'Cancel / منسوخ', style: 'cancel' },
            {
              text: 'Verify Identity Now / تصدیق کریں',
              onPress: () => navigation.navigate('Verification'),
            },
          ]
        );
      } else {
        Alert.alert('Error', errData?.message || err?.message || 'Failed to submit proposal response.');
      }
    } finally {
      setAcceptSubmitting(false);
    }
  };

  // 2. Decline Proposal Handler
  const handleDeclineProposal = (requestCode) => {
    Alert.alert(
      'Decline Proposal / رشتہ مسترد کریں',
      'Are you sure you want to decline this proposal? This candidate will not be able to send re-requests.',
      [
        { text: 'Cancel / منسوخ', style: 'cancel' },
        {
          text: 'Decline / مسترد کریں',
          style: 'destructive',
          onPress: async () => {
            try {
              await requestsApi.respondToRequest(requestCode, 'decline');
              fetchRequests();
              fetchCounts();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to decline proposal.');
            }
          },
        },
      ]
    );
  };

  // 3. Cancel Sent Proposal Handler
  const handleCancelProposal = (requestCode) => {
    Alert.alert(
      'Cancel Rishta Proposal / تجویز منسوخ کریں',
      'Are you sure you want to cancel this sent Rishta proposal? The candidate will no longer receive or respond to this request.',
      [
        { text: 'Review Again / واپس جائیں', style: 'cancel' },
        {
          text: 'Cancel Proposal / منسوخ کریں',
          style: 'destructive',
          onPress: async () => {
            try {
              await requestsApi.cancelRequest(requestCode);
              fetchRequests();
              fetchCounts();
              Alert.alert('Cancelled / منسوخ', 'Your Rishta proposal has been cancelled successfully.');
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to cancel proposal.');
            }
          },
        },
      ]
    );
  };

  // 4. Sender Answering Counter-Questions Handlers
  const handleOpenReplyModal = (proposal) => {
    setReplyTarget(proposal);
    setSenderAnswers(proposal.sender_answers || '');
    setReplyModalOpen(true);
  };

  const handleSubmitReply = async () => {
    if (!replyTarget) return;
    if (!senderAnswers.trim()) {
      Alert.alert('Required', 'Please write your answers before submitting.');
      return;
    }
    setReplySubmitting(true);
    try {
      await requestsApi.replyToQuestions(replyTarget.request_code || replyTarget.id, senderAnswers.trim());
      setReplyModalOpen(false);
      setReplyTarget(null);
      fetchRequests();
      fetchCounts();
      Alert.alert(
        'Answers Submitted / جوابات جمع کر دیے گئے',
        'Your answers have been submitted for moderation review and will be delivered once approved.'
      );
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit answers.');
    } finally {
      setReplySubmitting(false);
    }
  };

  // 5. Sender Editing Initial Proposal Handlers
  const handleOpenEditModal = (proposal) => {
    setEditTarget(proposal);
    setEditSenderIntro(proposal.sender_intro || '');
    setEditSenderQuestions(proposal.sender_questions || '');
    setEditModalOpen(true);
  };

  const handleSubmitEdit = async () => {
    if (!editTarget) return;
    setEditSubmitting(true);
    try {
      await requestsApi.editProposal(editTarget.request_code || editTarget.id, {
        sender_intro: editSenderIntro.trim() || null,
        sender_questions: editSenderQuestions.trim() || null,
      });
      setEditModalOpen(false);
      setEditTarget(null);
      fetchRequests();
      fetchCounts();
      Alert.alert(
        'Proposal Updated / تجویز میں ترمیم ہو گئی',
        'Your proposal has been updated and resubmitted for admin review.'
      );
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to update proposal.');
    } finally {
      setEditSubmitting(false);
    }
  };

  // 6. Photo Verification Request Handler
  const handleRequestPhoto = (proposal) => {
    Alert.alert(
      'Request Candidate Photo / تصویر کی درخواست',
      'Are you sure you want to request candidate to share their private photo for mutual evaluation?',
      [
        { text: 'Cancel / منسوخ', style: 'cancel' },
        {
          text: 'Request Photo / درخواست بھیجیں',
          onPress: async () => {
            try {
              const res = await requestsApi.requestVerification(proposal.request_code || proposal.id, 'photo');
              Alert.alert('Requested / درخواست بھیج دی گئی', res?.message || 'Photo request sent to candidate.');
              fetchRequests(typeTab, statusFilter);
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to send photo request.');
            }
          },
        },
      ]
    );
  };

  const handleDeclinePhoto = (proposal) => {
    Alert.alert(
      'Prefer Not to Share Photo / تصویر شیئر نہ کریں',
      'Let the candidate know politely that your family prefers to proceed via Q&A and phone contact without sharing photos?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm / تصدیق کریں',
          onPress: async () => {
            try {
              const res = await requestsApi.requestVerification(
                proposal.request_code || proposal.id,
                'decline_photo'
              );
              setPhotoModalOpen(false);
              fetchRequests(typeTab, statusFilter);
              Alert.alert(
                'Preference Saved',
                res?.message || 'Candidate will see that your family prefers not to share photos.'
              );
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Could not update photo preference.');
            }
          },
        },
      ]
    );
  };

  const handleChatPhotoShortcut = (proposal) => {
    const options = [];
    if (
      proposal.candidate_photo_shared &&
      (proposal.can_view_candidate_photo || proposal.photo_moderation_status === 'approved')
    ) {
      options.push({
        text: '📷 View Candidate Photo',
        onPress: () => {
          setChatModalOpen(false);
          setTimeout(() => handleOpenPhotoViewer(proposal), 250);
        },
      });
    } else if (!proposal.candidate_photo_shared && !proposal.photo_requested_by_me && !proposal.photo_declined_by_candidate) {
      options.push({
        text: '📷 Request Candidate Photo',
        onPress: () => handleRequestPhoto(proposal),
      });
    }

    if (!proposal.my_photo_shared) {
      options.push({
        text: '☁️ Upload & Share My Photo',
        onPress: () => {
          setChatModalOpen(false);
          setTimeout(() => handleOpenPhotoUpload(proposal), 250);
        },
      });
      if (!proposal.photo_declined_by_me) {
        options.push({
          text: '🛡️ Prefer Not to Share Photo',
          onPress: () => handleDeclinePhoto(proposal),
        });
      }
    }

    options.push({ text: 'Close', style: 'cancel' });

    Alert.alert(
      'Private Photo Exchange / تصویر کا تبادلہ',
      proposal.photo_declined_by_candidate
        ? 'Note: Candidate family prefers to proceed without sharing photos.'
        : 'All shared photos are reviewed by Admin and shown with dynamic viewer watermark protection.',
      options
    );
  };

  const handleOpenPhotoViewer = async (proposal) => {
    setPhotoTarget(proposal);
    setIsHoldingPhoto(false);
    setViewerPhotoBase64(null);
    setViewerError(null);
    setViewerLoading(true);
    setViewerWatermarkText(proposal?.photo_watermark_text || null);
    setViewerWatermarkLevel(proposal?.photo_watermark_level || 'medium');
    setViewerModalOpen(true);

    try {
      const res = await requestsApi.getProposalPhotoBase64(proposal.request_code || proposal.id);
      if (res?.base64) {
        setViewerPhotoBase64(res.base64);
        if (res.watermark_text !== undefined) {
          setViewerWatermarkText(res.watermark_text);
        }
        if (res.watermark_level) {
          setViewerWatermarkLevel(res.watermark_level);
        }
      } else {
        setViewerError('Could not load candidate photo data.');
      }
    } catch (err) {
      const errMsg = err.response?.data?.message || 'Unable to load photo. Please ensure it has been approved by administration.';
      setViewerError(errMsg);
    } finally {
      setViewerLoading(false);
    }
  };

  const handleOpenPhotoUpload = (proposal) => {
    setPhotoTarget(proposal);
    setUploadPhotoAsset(null);
    setPhotoModalOpen(true);
  };

  const handleOpenAssistedReplyModal = (inquiry) => {
    setSelectedAssistedInquiry(inquiry);
    setAssistedReplyText('');
    setAssistedReplyModalOpen(true);
  };

  const handleSubmitAssistedReply = async () => {
    if (!assistedReplyText.trim()) {
      Alert.alert('Message Required', 'Please enter your reply message for the matchmaker coordinator.');
      return;
    }

    setSubmittingAssistedReply(true);
    try {
      const res = await requestsApi.replyAssistedInquiry(selectedAssistedInquiry.id, assistedReplyText.trim());
      Alert.alert('Reply Sent', res?.message || 'Your reply has been delivered to the matchmaker coordinator.');
      setAssistedReplyModalOpen(false);
      setAssistedReplyText('');
      fetchRequests(typeTab, statusFilter);
    } catch (err) {
      Alert.alert('Failed to Send', err?.response?.data?.message || 'Could not send reply. Please try again.');
    } finally {
      setSubmittingAssistedReply(false);
    }
  };

  const handlePickUploadPhoto = async () => {
    Alert.alert(
      'Select Photo / تصویر منتخب کریں',
      'Choose image source:',
      [
        {
          text: 'Gallery / گیلری',
          onPress: async () => {
            try {
              // Android System Photo Picker & iOS PHPicker do not require broad media library permissions
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                quality: 0.65,
                allowsEditing: true,
              });
              if (!result.canceled && result.assets && result.assets.length > 0) {
                setUploadPhotoAsset(result.assets[0]);
              }
            } catch (err) {
              console.warn('Proposal photo gallery error:', err);
              Alert.alert('Gallery Error', 'Unable to open photo gallery. Please try again.');
            }
          },
        },
        {
          text: 'Camera / کیمرہ',
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Camera permission is required.');
              return;
            }
            const result = await ImagePicker.launchCameraAsync({
              quality: 0.65,
              allowsEditing: true,
            });
            if (!result.canceled && result.assets && result.assets.length > 0) {
              setUploadPhotoAsset(result.assets[0]);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleSubmitUploadPhoto = async () => {
    if (!photoTarget || !uploadPhotoAsset) {
      Alert.alert('Photo Required', 'Please select a photo to upload.');
      return;
    }
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('photo', {
        uri: uploadPhotoAsset.uri,
        name: uploadPhotoAsset.fileName || 'proposal_photo.jpg',
        type: uploadPhotoAsset.mimeType || 'image/jpeg',
      });
      await requestsApi.uploadProposalPhoto(photoTarget.request_code || photoTarget.id, formData);
      setPhotoModalOpen(false);
      setUploadPhotoAsset(null);
      fetchRequests(typeTab, statusFilter);
      Alert.alert(
        'Photo Uploaded / تصویر جمع ہو گئی',
        'Your photo has been uploaded and submitted for administrator quality review. Once approved, candidate will be able to view it.'
      );
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // 7. Contact Unlock & Details Modal Handlers
  const handleOpenContactModal = async (proposal) => {
    setContactTarget(proposal);
    setContactModalOpen(true);
    setManualTid('');
    setReceiptAsset(null);
    setOtpStep('input_phone');
    setUnlockOtp('');
    setShowPaymentWhenCredited(false);
    setReceiverWantsToPay(false);
    await loadUnlockData(proposal);
  };

  const loadUnlockData = async (proposal) => {
    setContactLoading(true);
    setContactData(null);
    setUnlockStatus(null);
    const reqCode = proposal.request_code || proposal.id;
    try {
      // 1. Check if already unlocked
      try {
        const contactRes = await requestsApi.getUnlockedContact(reqCode);
        if (contactRes?.success && contactRes?.data) {
          setContactData(contactRes.data);
          setContactLoading(false);
          return;
        }
      } catch (e) {
        // Not unlocked yet
      }

      // 2. Load unlock status
      const statusRes = await requestsApi.getUnlockStatus(reqCode);
      const data = statusRes?.data || null;
      setUnlockStatus(data);
      if (data?.is_unlocked) {
        const contactRes = await requestsApi.getUnlockedContact(reqCode);
        setContactData(contactRes?.data || null);
      } else if (data?.my_phone) {
        setUnlockPhone(data.my_phone);
      }
    } catch (err) {
      console.log('Unlock status error:', err.response?.data || err.message);
    } finally {
      setContactLoading(false);
    }
  };

  const handleCopyText = async (text, type) => {
    try {
      await Clipboard.setStringAsync(text);
      if (type === 'till') {
        setCopiedTill(true);
        setTimeout(() => setCopiedTill(false), 2000);
      } else if (type === 'iban') {
        setCopiedIban(true);
        setTimeout(() => setCopiedIban(false), 2000);
      }
      Alert.alert('Copied / کاپی ہو گیا', `${text} copied to clipboard.`);
    } catch (e) {
      // quiet
    }
  };

  const handlePickReceipt = async () => {
    Alert.alert(
      'Select Receipt / رسید منتخب کریں',
      'Choose image source for payment screenshot:',
      [
        {
          text: 'Gallery / گیلری',
          onPress: async () => {
            try {
              // Android System Photo Picker & iOS PHPicker do not require broad media library permissions
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                quality: 0.65,
                allowsEditing: true,
              });
              if (!result.canceled && result.assets && result.assets.length > 0) {
                setReceiptAsset(result.assets[0]);
              }
            } catch (err) {
              console.warn('Receipt gallery error:', err);
              Alert.alert('Gallery Error', 'Unable to open photo gallery. Please try again.');
            }
          },
        },
        {
          text: 'Camera / کیمرہ',
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Camera permission is required to capture receipts.');
              return;
            }
            const result = await ImagePicker.launchCameraAsync({
              quality: 0.65,
              allowsEditing: true,
            });
            if (!result.canceled && result.assets && result.assets.length > 0) {
              setReceiptAsset(result.assets[0]);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleSubmitPaymentProof = async () => {
    if (!contactTarget || submittingProof) return;
    const cleanTid = manualTid.trim();
    if (cleanTid.length < 6) {
      Alert.alert('Required', 'Please enter a valid Transaction ID / Reference (minimum 6 characters).');
      return;
    }
    if (!receiptAsset) {
      Alert.alert('Required', 'Please select or capture your payment screenshot/receipt.');
      return;
    }

    setSubmittingProof(true);
    try {
      const formData = new FormData();
      formData.append('transaction_reference', cleanTid);
      formData.append('receipt', {
        uri: receiptAsset.uri,
        name: receiptAsset.fileName || 'receipt.jpg',
        type: receiptAsset.mimeType || 'image/jpeg',
      });

      await requestsApi.submitManualPaymentProof(contactTarget.request_code || contactTarget.id, formData);
      Alert.alert(
        'Proof Submitted / رسید جمع ہو گئی',
        'Your payment proof has been submitted for admin verification. Once verified, contact details will be unlocked.'
      );
      setReceiptAsset(null);
      setManualTid('');
      loadUnlockData(contactTarget);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to submit payment proof.');
    } finally {
      setSubmittingProof(false);
    }
  };

  const handleUseUnlockCredit = async () => {
    if (!contactTarget) return;
    setUsingCredit(true);
    try {
      const res = await requestsApi.useUnlockCredit(contactTarget.request_code || contactTarget.id);
      if (refreshUser) {
        await refreshUser();
      }
      await loadUnlockData(contactTarget);
      Alert.alert(
        'Credit Applied / کریڈٹ استعمال ہو گیا',
        res?.message || '1 unlock credit applied! Please complete SMS OTP verification to reveal contact details.'
      );
    } catch (err) {
      Alert.alert('Credit Notice', err.response?.data?.message || 'Could not apply unlock credit. Please try again.');
    } finally {
      setUsingCredit(false);
    }
  };

  const handleSendOtp = async () => {
    if (!unlockPhone.trim()) {
      Alert.alert('Required', 'Please enter your mobile phone number.');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await requestsApi.sendUnlockOtp(contactTarget.request_code || contactTarget.id, unlockPhone.trim());
      setOtpStep('input_otp');
      Alert.alert('OTP Sent', res.message || 'A 6-digit verification code has been sent to your mobile.');
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to send OTP.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!unlockOtp.trim() || unlockOtp.trim().length < 4) {
      Alert.alert('Required', 'Please enter the verification code.');
      return;
    }
    setVerifyingOtp(true);
    try {
      await requestsApi.verifyUnlockOtp(contactTarget.request_code || contactTarget.id, unlockOtp.trim());
      Alert.alert('Verified! / تصدیق مکمل', 'Mobile number verified successfully!');
      loadUnlockData(contactTarget);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to verify OTP code.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Status Badge Determination
  const getBadgeInfo = (item, isSender) => {
    const status = item.status;
    const adminStatus = item.admin_status;

    if (adminStatus === 'needs_revision') {
      return {
        label: 'NEEDS REVISION / درکار ترمیم',
        variant: 'danger',
      };
    }

    const isModerationPending =
      adminStatus === 'pending_review' ||
      adminStatus === 'pending' ||
      item.receiver_response_pending_moderation ||
      item.sender_answers_pending_moderation;

    switch (status) {
      case 'pending':
        if (isSender && (adminStatus === 'pending_review' || adminStatus === 'pending')) {
          return { label: 'UNDER REVIEW / زیرِ جائزہ', variant: 'gold' };
        }
        if (isSender && adminStatus === 'rejected') {
          return { label: 'REVIEW REJECTED', variant: 'danger' };
        }
        return { label: 'PENDING / زیرِ التواء', variant: 'gold' };

      case 'accepted':
        if (isModerationPending) {
          return {
            label: 'AWAITING REVIEW / زیرِ جائزہ',
            variant: 'gold',
          };
        }
        return { label: 'ACCEPTED / منظور', variant: 'success' };

      case 'declined':
        return { label: 'DECLINED / مسترد', variant: 'danger' };

      case 'cancelled':
        return { label: 'CANCELLED / منسوخ', variant: 'default' };

      case 'expired':
        return { label: 'EXPIRED / ختم شدہ', variant: 'default' };

      default:
        return { label: String(status || 'PENDING').toUpperCase(), variant: 'default' };
    }
  };

  const screenTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 6 : 12);
  const modalTopPadding = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 10 : 16);
  const modalBottomPadding = Math.max(insets.bottom + 50, 64);

  return (
    <SafeAreaView style={[styles.container, { paddingTop: screenTopPadding }]}>
      <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

      <View style={styles.header}>
        <Text style={styles.title}>Rishta Proposals</Text>
        <Text style={styles.subtitle}>Mutual inquiries and proposal lifecycle</Text>

        <OnboardingBanner />

        {/* Tab Switcher */}
        <View style={styles.tabPillContainer}>
          <TouchableOpacity
            style={[styles.tabPill, typeTab === 'received' && styles.tabPillActive]}
            onPress={() => { setTypeTab('received'); setStatusFilter(''); }}
          >
            <View style={styles.tabPillInner}>
              <Text style={[styles.tabPillText, typeTab === 'received' && styles.tabPillTextActive]}>
                Received
              </Text>
              {counts.received > 0 && (
                <View style={styles.tabCountBadge}>
                  <Text style={styles.tabCountText}>{counts.received}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabPill, typeTab === 'sent' && styles.tabPillActive]}
            onPress={() => { setTypeTab('sent'); setStatusFilter(''); }}
          >
            <View style={styles.tabPillInner}>
              <Text style={[styles.tabPillText, typeTab === 'sent' && styles.tabPillTextActive]}>
                Sent
              </Text>
              {counts.sent > 0 && (
                <View style={styles.tabCountBadge}>
                  <Text style={styles.tabCountText}>{counts.sent}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabPill, typeTab === 'chats' && styles.tabPillActive]}
            onPress={() => { setTypeTab('chats'); setStatusFilter(''); }}
          >
            <View style={styles.tabPillInner}>
              <Text style={[styles.tabPillText, typeTab === 'chats' && styles.tabPillTextActive]}>
                Chats
              </Text>
              {(counts.unread_messages > 0 || counts.active_chats > 0) && (
                <View
                  style={[
                    styles.tabCountBadge,
                    counts.unread_messages > 0 && { backgroundColor: Colors.rose[600] },
                  ]}
                >
                  <Text style={styles.tabCountText}>
                    {counts.unread_messages > 0 ? counts.unread_messages : counts.active_chats}
                  </Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Status Filter Chips (For Received & Sent tabs) */}
        {typeTab !== 'assisted' && typeTab !== 'chats' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipScroll}
          >
            {[
              { key: '', label: 'All Statuses' },
              { key: 'pending', label: 'Pending' },
              { key: 'accepted', label: 'Accepted' },
              { key: 'declined', label: 'Declined' },
              { key: 'cancelled', label: 'Cancelled' },
              { key: 'expired', label: 'Expired' },
            ].map((f) => {
              const active = statusFilter === f.key;
              return (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => setStatusFilter(f.key)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.magenta[500]} />
        </View>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item.request_code || String(item.id || Math.random())}
          contentContainerStyle={[styles.listContent, { paddingBottom: Math.max(insets.bottom + 80, 100) }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.magenta[400]}
            />
          }
          renderItem={({ item }) => {
            // 1. Assisted Listing Inquiries
            if (typeTab === 'assisted') {
              const listing = item.listing;
              const listingCode = listing?.listing_code;
              const statusLabel = {
                new: 'UNDER REVIEW',
                contacted: 'COORDINATING',
                in_progress: 'IN PROGRESS',
                introduced: 'INTRODUCED',
                rejected: 'NOT SUITABLE',
                cancelled: 'CANCELLED',
              }[item.status] || (item.status ? item.status.toUpperCase() : 'PENDING');

              const statusVariant = {
                new: 'gold',
                contacted: 'gold',
                in_progress: 'magenta',
                introduced: 'success',
                rejected: 'danger',
                cancelled: 'default',
              }[item.status] || 'gold';

              return (
                <Card style={styles.requestCard}>
                  <View style={styles.requestHeader}>
                    <View style={styles.codeCol}>
                      <Text style={styles.candidateCode}>Inquiry #{item.id}</Text>
                      {listingCode ? (
                        <View style={styles.candidateRow}>
                          <TouchableOpacity
                            onPress={() => navigation.navigate('AssistedDetail', { listingCode })}
                          >
                            <Text style={styles.metaTextClickable}>
                              Listing: #{listingCode}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleCopyCode(listingCode)}
                            style={styles.copyPill}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          >
                            <Ionicons
                              name={copiedCode === listingCode ? 'checkmark-circle' : 'copy-outline'}
                              size={13}
                              color={copiedCode === listingCode ? Colors.emerald[400] : Colors.magenta[400]}
                            />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <Text style={styles.metaText}>Matchmaker Managed Profile</Text>
                      )}

                      {listing && (listing.city || listing.gender || listing.age) ? (
                        <Text style={styles.subMetaText}>
                          {[
                            listing.age ? `${listing.age} yrs` : null,
                            listing.gender,
                            listing.city,
                          ].filter(Boolean).join(' • ')}
                        </Text>
                      ) : null}
                    </View>

                    <Badge label={statusLabel} variant={statusVariant} />
                  </View>

                  {item.message ? (
                    <View style={styles.messageBox}>
                      <Text style={styles.messageLabel}>Your Initial Inquiry Note:</Text>
                      <Text style={styles.messageText}>"{item.message}"</Text>
                    </View>
                  ) : null}

                  {/* Matchmaker Conversation Thread */}
                  {(item.conversation?.length > 0 || item.admin_message) ? (
                    <View style={styles.assistedThreadBox}>
                      <View style={styles.assistedThreadHeader}>
                        <Ionicons name="chatbubbles-outline" size={14} color={Colors.cyan[400]} />
                        <Text style={styles.assistedThreadTitle}>
                          Matchmaker Communication / رابطہ کا ریکارڈ:
                        </Text>
                      </View>
                      {item.conversation?.length > 0 ? (
                        item.conversation.map((msg, idx) => {
                          const isAdmin = msg.sender === 'admin';
                          return (
                            <View
                              key={idx}
                              style={[
                                styles.assistedMsgBubble,
                                isAdmin ? styles.assistedAdminBubble : styles.assistedUserBubble,
                              ]}
                            >
                              <View style={styles.assistedMsgSenderRow}>
                                <Text style={isAdmin ? styles.assistedAdminSender : styles.assistedUserSender}>
                                  {isAdmin ? '🛡️ Matchmaker Coordinator' : '👤 You / آپ'}
                                </Text>
                                <Text style={styles.assistedMsgTime}>
                                  {msg.created_at ? new Date(msg.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                </Text>
                              </View>
                              <Text style={styles.assistedMsgText}>{msg.message}</Text>
                            </View>
                          );
                        })
                      ) : item.admin_message ? (
                        <View style={[styles.assistedMsgBubble, styles.assistedAdminBubble]}>
                          <View style={styles.assistedMsgSenderRow}>
                            <Text style={styles.assistedAdminSender}>🛡️ Matchmaker Coordinator</Text>
                          </View>
                          <Text style={styles.assistedMsgText}>{item.admin_message}</Text>
                        </View>
                      ) : null}
                    </View>
                  ) : item.admin_notes ? (
                    <View style={styles.coordinatorNoteBox}>
                      <Ionicons name="sparkles" size={14} color={Colors.gold[400]} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.coordinatorNoteTitle}>
                          Matchmaker Update / کوآرڈینیٹر کا جواب:
                        </Text>
                        <Text style={styles.coordinatorNoteText}>{item.admin_notes}</Text>
                      </View>
                    </View>
                  ) : null}

                  {/* Assisted Actions & Status */}
                  <View style={styles.profileActionRow}>
                    {item.can_reply ? (
                      <Button
                        title="Reply to Matchmaker / جواب دیں"
                        variant="primary"
                        size="sm"
                        onPress={() => handleOpenAssistedReplyModal(item)}
                        style={{ backgroundColor: Colors.cyan[600], flex: 1 }}
                      />
                    ) : item.last_sender === 'user' ? (
                      <View style={styles.assistedAwaitingBadge}>
                        <Ionicons name="time-outline" size={13} color="#f59e0b" style={{ marginRight: 4 }} />
                        <Text style={styles.assistedAwaitingText}>
                          Awaiting Matchmaker Response / ایڈمن کے اگلے جواب کا انتظار کریں
                        </Text>
                      </View>
                    ) : null}

                    {listingCode ? (
                      <Button
                        title="View Listing / مکمل تفصیل"
                        variant="secondary"
                        size="sm"
                        onPress={() => navigation.navigate('AssistedDetail', { listingCode })}
                        style={[styles.viewProfileBtn, item.can_reply ? { flex: 1 } : null]}
                      />
                    ) : null}
                  </View>
                </Card>
              );
            }

            // 1.5. Compact WhatsApp-Style Chat Inbox Row for "Chats" Tab
            if (typeTab === 'chats') {
              const candidate =
                item.candidate_profile ||
                (item.is_sender
                  ? item.receiver?.profile || item.receiver
                  : item.sender?.profile || item.sender);
              const candCode = candidate?.profile_code;
              const summary = item.chat_summary || {};
              const unread = Number(summary.unread_count || 0);
              const myRemaining = summary.my_remaining ?? 5;
              const maxPerSide = summary.max_per_side ?? 5;
              const previewText =
                summary.last_message_preview ||
                item.sender_questions ||
                'Tap to open Q&A conversation';
              const lastTime = summary.last_message_at || item.updated_at || item.created_at;
              const formattedTime = lastTime
                ? new Date(lastTime).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                  })
                : '';

              return (
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={() => {
                    setChatProposal(item);
                    setChatModalOpen(true);
                  }}
                  style={[
                    styles.chatInboxRow,
                    unread > 0 && styles.chatInboxRowUnread,
                  ]}
                >
                  <View style={{ position: 'relative', marginRight: 12 }}>
                    <GenderAvatar gender={candidate?.gender} size={46} />
                    {unread > 0 && <View style={styles.chatInboxUnreadDot} />}
                  </View>

                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.chatInboxTopLine}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                        <Text style={styles.chatInboxTitle} numberOfLines={1}>
                          {candCode ? `#${candCode}` : `#${item.request_code || item.id}`}
                        </Text>
                        <View
                          style={[
                            styles.chatStatusChip,
                            item.status === 'accepted'
                              ? styles.chatStatusAccepted
                              : styles.chatStatusPending,
                          ]}
                        >
                          <Text
                            style={[
                              styles.chatStatusChipText,
                              item.status === 'accepted'
                                ? { color: Colors.emerald[300] }
                                : { color: Colors.gold[400] },
                            ]}
                          >
                            {String(item.status || 'pending').toUpperCase()}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.chatInboxTime}>{formattedTime}</Text>
                    </View>

                    {candidate && (candidate.age || candidate.city) ? (
                      <Text style={styles.chatInboxMeta} numberOfLines={1}>
                        {[
                          candidate.age ? `${candidate.age} yrs` : null,
                          candidate.city,
                          item.is_sender ? 'Sent' : 'Received',
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </Text>
                    ) : null}

                    <View style={styles.chatInboxBottomLine}>
                      <Text
                        style={[
                          styles.chatInboxPreview,
                          unread > 0 && styles.chatInboxPreviewUnread,
                        ]}
                        numberOfLines={1}
                      >
                        {previewText}
                      </Text>

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 8 }}>
                        {unread > 0 && (
                          <View style={styles.chatUnreadBadge}>
                            <Text style={styles.chatUnreadBadgeText}>{unread}</Text>
                          </View>
                        )}
                        <View style={styles.chatQuotaPill}>
                          <Text style={styles.chatQuotaPillText}>
                            {myRemaining}/{maxPerSide}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={14} color={Colors.slate[500]} />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            }

            // 2. Standard Rishta Proposals (Received or Sent)
            const isReceived = typeTab === 'received';
            const candidate = item.candidate_profile || (isReceived ? item.sender?.profile || item.sender : item.receiver?.profile || item.receiver);
            const candCode = candidate?.profile_code;
            const isSender = item.is_sender !== undefined ? Boolean(item.is_sender) : !isReceived;
            const badgeInfo = getBadgeInfo(item, isSender);
            const itemKey = String(item.request_code || item.id);
            const isExpanded = expandedCode === itemKey;
            const toggleExpand = () =>
              setExpandedCode((prev) => (prev === itemKey ? null : itemKey));
            const unreadMsgs = Number(item.chat_summary?.unread_count || 0);

            return (
              <Card
                style={[
                  styles.requestCard,
                  isExpanded && { borderColor: 'rgba(225, 29, 116, 0.45)' },
                ]}
              >
                {/* Compact Collapsible Header (Always Visible — Tap to Expand/Collapse) */}
                <TouchableOpacity
                  activeOpacity={0.78}
                  onPress={toggleExpand}
                  style={styles.accordionHeader}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.accordionTopRow}>
                      <Text style={styles.accordionCodeText} numberOfLines={1}>
                        {candCode ? `#${candCode}` : `Proposal #${item.request_code || item.id}`}
                      </Text>
                      <Badge label={badgeInfo.label} variant={badgeInfo.variant} />
                    </View>

                    <View style={styles.accordionMetaRow}>
                      <Text style={styles.accordionMetaText} numberOfLines={1}>
                        {[
                          candidate?.age ? `${candidate.age} yrs` : null,
                          candidate?.city,
                          `#${item.request_code || item.id}`,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </Text>
                      {item.is_contact_unlocked && (
                        <View style={styles.accordionUnlockedPill}>
                          <Text style={styles.accordionUnlockedText}>✓ Unlocked</Text>
                        </View>
                      )}
                      {item.receiver_profile_change_warning?.changed && (
                        <View
                          style={[
                            styles.accordionUnlockedPill,
                            { backgroundColor: 'rgba(245, 158, 11, 0.18)', borderColor: 'rgba(245, 158, 11, 0.45)' },
                          ]}
                        >
                          <Text style={[styles.accordionUnlockedText, { color: Colors.amber?.[300] || '#fcd34d' }]}>
                            ⚠️ Updated
                          </Text>
                        </View>
                      )}
                      {unreadMsgs > 0 && (
                        <View style={styles.chatUnreadBadge}>
                          <Text style={styles.chatUnreadBadgeText}>{unreadMsgs} new</Text>
                        </View>
                      )}
                    </View>
                  </View>

                  <View
                    style={[
                      styles.accordionChevronWrap,
                      isExpanded && styles.accordionChevronWrapActive,
                    ]}
                  >
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={isExpanded ? Colors.magenta[300] : Colors.slate[400]}
                    />
                  </View>
                </TouchableOpacity>

                {/* Complete Proposal Details (Shown only when expanded; max 1 open at a time) */}
                {isExpanded && (
                  <View style={styles.accordionBody}>
                {item.receiver_profile_change_warning?.changed && (
                  <View
                    style={{
                      backgroundColor: 'rgba(245, 158, 11, 0.14)',
                      borderColor: 'rgba(245, 158, 11, 0.45)',
                      borderWidth: 1,
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 10,
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 8,
                    }}
                  >
                    <Ionicons name="alert-circle" size={18} color="#92400E" style={{ marginTop: 1 }} />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={{ color: '#7A5600', fontSize: 12.5, fontWeight: '800' }}>
                        Profile Updated After Proposal / اہم اطلاع
                      </Text>
                      <Text style={{ color: '#29243A', fontSize: 12.5, fontWeight: '500', lineHeight: 18 }}>
                        {item.receiver_profile_change_warning.summary}
                      </Text>
                      {item.receiver_profile_change_warning.summary_ur ? (
                        <Text style={{ color: '#514B5D', fontSize: 12.5, fontWeight: '600', lineHeight: 20, textAlign: 'right' }}>
                          {item.receiver_profile_change_warning.summary_ur}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                )}
                <View style={styles.codeColFull}>
                  {candCode ? (
                    <View style={styles.candidateRow}>
                      <TouchableOpacity
                        onPress={() => navigation.navigate('CandidateDetail', { profileCode: candCode })}
                      >
                        <Text style={styles.metaTextClickable}>
                          Candidate: #{candCode}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleCopyCode(candCode)}
                        style={styles.copyPill}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons
                          name={copiedCode === candCode ? 'checkmark-circle' : 'copy-outline'}
                          size={13}
                          color={copiedCode === candCode ? Colors.emerald[400] : Colors.magenta[400]}
                        />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <Text style={styles.metaText}>Candidate: Private / Vetted</Text>
                  )}

                  {candidate && (candidate.city || candidate.profession || candidate.age) ? (
                    <Text style={styles.subMetaText}>
                      {[
                        candidate.age ? `${candidate.age} yrs` : null,
                        candidate.gender,
                        candidate.city,
                        candidate.profession,
                      ].filter(Boolean).join(' • ')}
                    </Text>
                  ) : null}
                </View>

                {/* View Full Profile Button */}
                {candCode ? (
                  <TouchableOpacity
                    style={styles.viewProfileBtn}
                    onPress={() => navigation.navigate('CandidateDetail', { profileCode: candCode })}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="eye-outline" size={15} color={Colors.magenta[300]} />
                    <Text style={styles.viewProfileBtnText}>View Full Profile / مکمل پروفائل دیکھیں</Text>
                  </TouchableOpacity>
                ) : null}

                {/* Comprehensive Proposal Communication Thread (Q&A Section) */}
                {(item.sender_intro || item.sender_questions || item.receiver_intro || item.receiver_answers || item.receiver_questions || item.sender_answers || (isSender && (item.receiver_response_pending_moderation || (item.status === 'accepted' && item.admin_status !== 'approved'))) || (!isSender && (item.sender_answers_pending_moderation || (item.status === 'accepted' && item.admin_status !== 'approved' && item.has_sender_answers)))) && (
                  <View style={styles.communicationThread}>
                    <View style={styles.threadHeaderRow}>
                      <Ionicons name="chatbubbles-outline" size={14} color={Colors.magenta[400]} />
                      <Text style={styles.threadHeaderText}>Proposal Communication / رشتہ انکوائری و سوالات</Text>
                    </View>

                    {/* 1. Sender Introduction */}
                    {item.sender_intro ? (
                      <View style={styles.threadItemBox}>
                        <Text style={styles.threadItemLabel}>
                          {isSender ? 'Your Introduction / آپ کا تعارف:' : 'Candidate Introduction / امیدوار کا تعارف:'}
                        </Text>
                        <Text style={styles.threadItemText}>"{item.sender_intro}"</Text>
                      </View>
                    ) : null}

                    {/* 2. Sender Questions for Candidate */}
                    {item.sender_questions ? (
                      <View style={[styles.threadItemBox, { borderColor: 'rgba(34, 211, 238, 0.3)' }]}>
                        <Text style={[styles.threadItemLabel, { color: Colors.cyan?.[400] || '#22d3ee' }]}>
                          {isSender ? 'Your Questions for Candidate / آپ کے سوالات:' : "Candidate's Questions for You / امیدوار کے سوالات:"}
                        </Text>
                        <Text style={styles.threadItemText}>"{item.sender_questions}"</Text>
                      </View>
                    ) : null}

                    {/* Moderation Pending Review Notice for Sender */}
                    {isSender && (item.receiver_response_pending_moderation || (item.status === 'accepted' && item.admin_status !== 'approved')) ? (
                      <View style={[styles.reviewNoticeBox, item.admin_status === 'needs_revision' ? { borderColor: 'rgba(244, 63, 94, 0.4)' } : {}]}>
                        <Ionicons
                          name={item.admin_status === 'needs_revision' ? 'alert-circle-outline' : 'time-outline'}
                          size={15}
                          color={item.admin_status === 'needs_revision' ? Colors.rose[400] : Colors.gold[400]}
                        />
                        <Text style={[styles.reviewNoticeText, item.admin_status === 'needs_revision' ? { color: Colors.rose[300] } : {}]}>
                          {item.admin_status === 'needs_revision'
                            ? 'Candidate has been requested by administration to revise their response before delivery.'
                            : 'Candidate has responded to your proposal! Their answers are currently under admin review and will appear here once approved.'}
                        </Text>
                      </View>
                    ) : (
                      <>
                        {/* 3. Receiver Family Details */}
                        {item.receiver_intro ? (
                          <View style={[styles.threadItemBox, { borderColor: 'rgba(168, 85, 247, 0.3)' }]}>
                            <Text style={[styles.threadItemLabel, { color: Colors.magenta[400] }]}>
                              {isSender ? "Candidate's Family & Background / امیدوار کے خاندانی کوائف:" : 'Your Family & Background / آپ کے خاندانی کوائف:'}
                            </Text>
                            <Text style={styles.threadItemText}>"{item.receiver_intro}"</Text>
                          </View>
                        ) : null}

                        {/* 4. Receiver Answers */}
                        {item.receiver_answers ? (
                          <View style={[styles.threadItemBox, { borderColor: 'rgba(16, 185, 129, 0.3)' }]}>
                            <Text style={[styles.threadItemLabel, { color: Colors.emerald[400] }]}>
                              {isSender ? "Candidate's Answers / امیدوار کے جوابات:" : 'Your Answers / آپ کے جوابات:'}
                            </Text>
                            <Text style={styles.threadItemText}>"{item.receiver_answers}"</Text>
                          </View>
                        ) : null}

                        {/* 5. Receiver Counter-Questions */}
                        {item.receiver_questions ? (
                          <View style={[styles.threadItemBox, { borderColor: 'rgba(245, 158, 11, 0.3)' }]}>
                            <Text style={[styles.threadItemLabel, { color: Colors.gold[400] }]}>
                              {isSender ? "Candidate's Questions / امیدوار کے سوالات:" : 'Your Questions for Candidate / امیدوار سے آپ کے سوالات:'}
                            </Text>
                            <Text style={styles.threadItemText}>"{item.receiver_questions}"</Text>
                          </View>
                        ) : null}

                        {/* 6. Sender Answers to Counter-Questions */}
                        {!isSender && (item.sender_answers_pending_moderation || (item.status === 'accepted' && item.admin_status !== 'approved' && item.has_sender_answers)) ? (
                          <View style={[styles.reviewNoticeBox, item.admin_status === 'needs_revision' ? { borderColor: 'rgba(244, 63, 94, 0.4)' } : {}]}>
                            <Ionicons
                              name={item.admin_status === 'needs_revision' ? 'alert-circle-outline' : 'time-outline'}
                              size={15}
                              color={item.admin_status === 'needs_revision' ? Colors.rose[400] : Colors.gold[400]}
                            />
                            <Text style={[styles.reviewNoticeText, item.admin_status === 'needs_revision' ? { color: Colors.rose[300] } : {}]}>
                              {item.admin_status === 'needs_revision'
                                ? 'Sender has been requested by administration to revise their answers before delivery.'
                                : 'Sender has submitted answers to your questions! They are currently under moderation review and will appear here once approved.'}
                            </Text>
                          </View>
                        ) : item.sender_answers ? (
                          <View style={[styles.threadItemBox, { borderColor: 'rgba(56, 189, 248, 0.3)' }]}>
                            <Text style={[styles.threadItemLabel, { color: Colors.cyan?.[400] || '#38bdf8' }]}>
                              {isSender ? 'Your Answers to Questions / سوالات کے آپ کے جوابات:' : "Candidate's Answers / امیدوار کے جوابات:"}
                            </Text>
                            <Text style={styles.threadItemText}>"{item.sender_answers}"</Text>
                          </View>
                        ) : null}
                      </>
                    )}
                  </View>
                )}

                {/* Simple 3-Step Journey Strip & Clear Guidance */}
                {['pending', 'accepted'].includes(item.status) && (
                  <View
                    style={{
                      backgroundColor: Colors.navy[950],
                      borderWidth: 1,
                      borderColor: item.is_contact_unlocked
                        ? 'rgba(16, 185, 129, 0.35)'
                        : Colors.navy[750],
                      borderRadius: 10,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      marginTop: 8,
                      marginBottom: 4,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 }}>
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '800',
                          color: item.status === 'pending' ? Colors.cyan[300] : Colors.emerald[300],
                        }}
                      >
                        {item.status === 'accepted' ? '✓ ' : ''}1. Q&amp;A Chat
                      </Text>
                      <Text style={{ fontSize: 10, color: Colors.slate[600] }}>→</Text>
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '800',
                          color: item.status === 'accepted' ? Colors.emerald[300] : Colors.slate[500],
                        }}
                      >
                        {item.status === 'accepted' ? '✓ ' : ''}2. Mutual Accept
                      </Text>
                      <Text style={{ fontSize: 10, color: Colors.slate[600] }}>→</Text>
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '800',
                          color: item.is_contact_unlocked
                            ? Colors.emerald[300]
                            : item.is_contact_paid
                            ? Colors.cyan[300]
                            : item.is_payment_pending
                            ? Colors.gold[400]
                            : item.status === 'accepted' && item.admin_status === 'approved'
                            ? Colors.magenta[400]
                            : Colors.slate[500],
                        }}
                      >
                        {item.is_contact_unlocked
                          ? '✓ 3. Contact Unlocked'
                          : item.is_contact_paid
                          ? '3. Verify OTP'
                          : item.is_payment_pending
                          ? '3. Payment Pending'
                          : '3. Unlock Contact'}
                      </Text>
                    </View>
                    {item.status === 'pending' && item.admin_status === 'approved' && (
                      <Text style={{ fontSize: 10.5, color: Colors.slate[400], marginTop: 4, lineHeight: 15 }}>
                        {!isSender
                          ? '💬 Reply up to 5 messages before accepting — your number stays hidden.'
                          : item.chat_summary?.blocked_reason === 'waiting_for_receiver_reply'
                          ? '⏳ Waiting for their first reply to start Q&A chat.'
                          : '💬 Q&A chat is open — up to 5 messages per side.'}
                      </Text>
                    )}
                    {item.status === 'accepted' && item.admin_status === 'approved' && (
                      item.is_contact_unlocked ? (
                        <Text style={{ fontSize: 10.5, color: Colors.emerald[300], marginTop: 4, lineHeight: 15, fontWeight: '600' }}>
                          ✅ Contact unlocked — tap Unlock Contact to view phone &amp; WhatsApp.
                        </Text>
                      ) : item.is_contact_paid ? (
                        <Text style={{ fontSize: 10.5, color: Colors.cyan[300], marginTop: 4, lineHeight: 15, fontWeight: '600' }}>
                          📱 Fee paid — complete SMS OTP to view contact numbers.
                        </Text>
                      ) : item.is_payment_pending ? (
                        <Text style={{ fontSize: 10.5, color: Colors.gold[400], marginTop: 4, lineHeight: 15, fontWeight: '600' }}>
                          ⏳ Payment proof submitted — awaiting admin verification.
                        </Text>
                      ) : !isSender ? (
                        <Text style={{ fontSize: 10.5, color: Colors.gold[400], marginTop: 4, lineHeight: 15 }}>
                          ⏳ Waiting for sender&apos;s payment — or tap Unlock Contact to pay yourself.
                        </Text>
                      ) : null
                    )}
                  </View>
                )}

                {/* Received Actions (When Pending) */}
                {isReceived && item.status === 'pending' && (
                  <View style={styles.actionRow}>
                    <Button
                      title="Decline / مسترد کریں"
                      variant="secondary"
                      size="sm"
                      onPress={() => handleDeclineProposal(item.request_code || item.id)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title="Review & Accept / قبول کریں"
                      variant="primary"
                      size="sm"
                      onPress={() => handleInitiateAccept(item)}
                      style={{ flex: 1.3 }}
                    />
                  </View>
                )}

                {/* Pre/Post-Acceptance Q&A Chat Action (Safe Reply Without Forcing Accept) */}
                {['pending', 'accepted'].includes(item.status) &&
                  !(item.status === 'pending' && item.admin_status !== 'approved') && (
                  <TouchableOpacity
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: 'rgba(6, 182, 212, 0.12)',
                      borderColor: 'rgba(6, 182, 212, 0.38)',
                      borderWidth: 1,
                      borderRadius: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      marginTop: 8,
                      marginBottom: 4,
                    }}
                    onPress={() => {
                      setChatProposal(item);
                      setChatModalOpen(true);
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                      <Ionicons name="chatbubbles-outline" size={16} color={Colors.brand.purple} />
                      <Text style={{ fontSize: 13, fontWeight: '800', color: Colors.brand.purpleDark }}>
                        {item.chat_summary?.unread_count > 0
                          ? `${item.chat_summary.unread_count} New Reply • Open Q&A Chat`
                          : !isSender && item.status === 'pending'
                          ? 'Reply / Ask Question (Before Accepting)'
                          : 'Open Proposal Q&A Chat'}
                      </Text>
                    </View>
                    <View
                      style={{
                        backgroundColor: Colors.brand.purple,
                        borderRadius: 8,
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                      }}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: Colors.white }}>
                        {item.chat_summary?.my_remaining ?? 5} left
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* Pre-Acceptance Optional Private Photo Exchange (Unlocks after Receiver's 1st Reply) */}
                {item.status === 'pending' && item.can_exchange_photos && (
                  <View style={[styles.mutualTrustGate, { marginTop: 8, marginBottom: 4 }]}>
                    <View style={styles.mutualStageHeader}>
                      <Ionicons name="camera-outline" size={16} color={Colors.cyan[400]} />
                      <Text style={styles.mutualStageTitle}>
                        Optional Photo Exchange Unlocked / تصویر کا محفوظ تبادلہ
                      </Text>
                    </View>
                    <Text style={styles.mutualStageSubtitle}>
                      Q&amp;A conversation has started! You may optionally request or share watermarked photos before accepting (or politely skip photo sharing).
                    </Text>

                    {item.my_photo_moderation_status === 'rejected' && item.my_photo_rejection_notes && (
                      <View style={styles.photoRejectionAlertBox}>
                        <Ionicons name="alert-circle" size={16} color={Colors.rose[400]} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.photoRejectionTitle}>Photo Revision Requested:</Text>
                          <Text style={styles.photoRejectionText}>"{item.my_photo_rejection_notes}"</Text>
                          <TouchableOpacity
                            style={styles.photoReuploadBtn}
                            onPress={() => handleOpenPhotoUpload(item)}
                          >
                            <Ionicons name="cloud-upload" size={14} color={Colors.white} />
                            <Text style={styles.photoReuploadBtnText}>Re-upload Clear Photo</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    <View style={styles.mutualActionsRow}>
                      {/* A. Candidate Photo */}
                      {item.candidate_photo_shared ? (
                        item.can_view_candidate_photo || item.photo_moderation_status === 'approved' ? (
                          <TouchableOpacity
                            style={styles.photoViewBtn}
                            onPress={() => handleOpenPhotoViewer(item)}
                          >
                            <Ionicons name="eye" size={14} color={Colors.white} />
                            <Text style={styles.photoViewBtnText}>View Photo / تصویر دیکھیں</Text>
                          </TouchableOpacity>
                        ) : (
                          <View style={styles.photoPendingBadge}>
                            <Ionicons name="time-outline" size={14} color={Colors.gold[400]} />
                            <Text style={styles.photoPendingBadgeText}>Candidate Photo In Review</Text>
                          </View>
                        )
                      ) : item.photo_declined_by_candidate ? (
                        <View style={styles.photoPendingBadge}>
                          <Ionicons name="shield-checkmark-outline" size={14} color={Colors.gold[400]} />
                          <Text style={styles.photoPendingBadgeText}>Family Prefers No Photo</Text>
                        </View>
                      ) : item.photo_requested_by_me ? (
                        <View style={styles.photoPendingBadge}>
                          <Ionicons name="time-outline" size={14} color={Colors.gold[400]} />
                          <Text style={styles.photoPendingBadgeText}>Photo Requested (Awaiting Candidate)</Text>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.photoReqBtn}
                          onPress={() => handleRequestPhoto(item)}
                        >
                          <Ionicons name="camera-outline" size={14} color={Colors.cyan[300]} />
                          <Text style={styles.photoReqBtnText}>Request Photo</Text>
                        </TouchableOpacity>
                      )}

                      {/* B. My Photo */}
                      {item.my_photo_shared ? (
                        <View style={styles.photoMySharedBadge}>
                          <Ionicons name="checkmark-circle" size={13} color={Colors.emerald[400]} />
                          <Text style={styles.photoMySharedBadgeText}>
                            {item.my_photo_moderation_status === 'approved' ? 'My Photo Approved ✅' : 'My Photo In Review'}
                          </Text>
                        </View>
                      ) : item.photo_declined_by_me ? (
                        <TouchableOpacity
                          style={styles.photoPendingBadge}
                          onPress={() => handleOpenPhotoUpload(item)}
                        >
                          <Ionicons name="shield-outline" size={13} color={Colors.gold[400]} />
                          <Text style={styles.photoPendingBadgeText}>Photo Skipped (Tap to Upload)</Text>
                        </TouchableOpacity>
                      ) : item.photo_requested_by_candidate ? (
                        <>
                          <TouchableOpacity
                            style={styles.photoUploadReqBtn}
                            onPress={() => handleOpenPhotoUpload(item)}
                          >
                            <Ionicons name="camera" size={14} color={Colors.white} />
                            <Text style={styles.photoUploadReqBtnText}>Candidate Asked for Photo (Upload)</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.cnicPendingBadge}
                            onPress={() => handleDeclinePhoto(item)}
                          >
                            <Text style={styles.cnicPendingBadgeText}>Prefer No Photo</Text>
                          </TouchableOpacity>
                        </>
                      ) : (
                        <TouchableOpacity
                          style={styles.photoShareBtn}
                          onPress={() => handleOpenPhotoUpload(item)}
                        >
                          <Ionicons name="cloud-upload-outline" size={13} color={Colors.magenta[300]} />
                          <Text style={styles.photoShareBtnText}>Share My Photo</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                )}

                {/* Sent Actions (When Pending) */}
                {isSender && item.status === 'pending' && (
                  <View style={styles.actionRow}>
                    {item.admin_status === 'needs_revision' && (
                      <Button
                        title="Edit Proposal / ترمیم کریں"
                        variant="primary"
                        size="sm"
                        onPress={() => handleOpenEditModal(item)}
                        style={{ flex: 1, backgroundColor: Colors.gold[600] }}
                      />
                    )}
                    <Button
                      title="Cancel Request / منسوخ کریں"
                      variant="secondary"
                      size="sm"
                      onPress={() => handleCancelProposal(item.request_code || item.id)}
                      style={{ flex: 1 }}
                    />
                  </View>
                )}

                {/* Accepted Proposal Actions & Lifecycle */}
                {item.status === 'accepted' && (
                  <View style={{ marginTop: 6 }}>
                    {/* Moderation Revision Case */}
                    {item.admin_status === 'needs_revision' ? (
                      <View style={{ marginTop: 4 }}>
                        <View style={styles.revisionNoticeBox}>
                          <Ionicons name="alert-circle" size={16} color={Colors.rose[400]} />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.revisionNoticeTitle}>
                              {item.can_edit_response ? 'Admin Revision Request / درکار ترمیم:' : 'Moderator Update:'}
                            </Text>
                            <Text style={styles.revisionNoticeText}>
                              {item.can_edit_response
                                ? `"${item.admin_notes || 'Please revise your answers as requested by admin.'}"`
                                : 'Candidate has been requested by admin to revise their response.'}
                            </Text>
                          </View>
                        </View>

                        {item.can_edit_response && (
                          <Button
                            title="Edit & Resubmit Response / جواب میں ترمیم کریں"
                            variant="primary"
                            size="sm"
                            onPress={() => {
                              if (isSender) {
                                handleOpenReplyModal(item);
                              } else {
                                handleInitiateAccept(item);
                              }
                            }}
                            style={{ marginTop: 8, backgroundColor: Colors.gold[600] }}
                          />
                        )}
                      </View>
                    ) : (item.admin_status === 'pending_review' || item.admin_status === 'pending') ? (
                      !isSender ? (
                        <View style={styles.reviewNoticeBox}>
                          <Ionicons name="time-outline" size={15} color={Colors.gold[400]} />
                          <Text style={styles.reviewNoticeText}>
                            Your response and answers have been submitted and are awaiting admin review before delivery.
                          </Text>
                        </View>
                      ) : (item.sender_answers || item.has_sender_answers || item.sender_answers_pending_moderation) ? (
                        <View style={styles.reviewNoticeBox}>
                          <Ionicons name="time-outline" size={15} color={Colors.gold[400]} />
                          <Text style={styles.reviewNoticeText}>
                            Your answers to candidate's questions have been submitted and are under admin review.
                          </Text>
                        </View>
                      ) : null
                    ) : item.receiver_questions && !item.sender_answers ? (
                      isSender ? (
                        <View style={{ marginTop: 6 }}>
                          <Button
                            title="Answer Candidate's Questions / جواب دیں"
                            variant="primary"
                            size="sm"
                            onPress={() => handleOpenReplyModal(item)}
                            style={{ backgroundColor: Colors.cyan?.[600] || '#0891b2' }}
                          />
                        </View>
                      ) : (
                        <View style={styles.waitingNoticeBox}>
                          <Ionicons name="hourglass-outline" size={15} color={Colors.gold[400]} />
                          <Text style={styles.waitingNoticeText}>
                            Awaiting candidate's answers to your questions / امیدوار کے جوابات کا انتظار ہے
                          </Text>
                        </View>
                      )
                    ) : (
                      /* Phase 4.5: Mutual Q&A Completed & Mutual Trust Gate */
                      <View style={styles.mutualTrustGate}>
                        <View style={styles.mutualStageHeader}>
                          <Ionicons name="sparkles" size={16} color={Colors.magenta[400]} />
                          <Text style={styles.mutualStageTitle}>
                            Stage: Mutual Q&A Completed / سوال و جواب کا مرحلہ مکمل
                          </Text>
                        </View>
                        <Text style={styles.mutualStageSubtitle}>
                          Carefully evaluate candidate answers. You can request candidate photo and unlock verified contact details.
                        </Text>

                        {/* Photo Rejection Feedback from Admin */}
                        {item.my_photo_moderation_status === 'rejected' && item.my_photo_rejection_notes && (
                          <View style={styles.photoRejectionAlertBox}>
                            <Ionicons name="alert-circle" size={16} color={Colors.rose[400]} />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.photoRejectionTitle}>
                                Photo Revision Requested / تصویر میں درکار ترمیم:
                              </Text>
                              <Text style={styles.photoRejectionText}>
                                "{item.my_photo_rejection_notes}"
                              </Text>
                              <TouchableOpacity
                                style={styles.photoReuploadBtn}
                                onPress={() => handleOpenPhotoUpload(item)}
                              >
                                <Ionicons name="cloud-upload" size={14} color={Colors.white} />
                                <Text style={styles.photoReuploadBtnText}>
                                  Re-upload Clear Photo / دوبارہ تصویر جمع کروائیں
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        )}

                        <View style={styles.mutualActionsRow}>
                          {/* A. Candidate Photo Action */}
                          {item.candidate_photo_shared ? (
                            item.can_view_candidate_photo || item.photo_moderation_status === 'approved' ? (
                              <TouchableOpacity
                                style={styles.photoViewBtn}
                                onPress={() => handleOpenPhotoViewer(item)}
                              >
                                <Ionicons name="eye" size={14} color={Colors.white} />
                                <Text style={styles.photoViewBtnText}>View Photo / تصویر دیکھیں</Text>
                              </TouchableOpacity>
                            ) : (
                              <View style={styles.photoPendingBadge}>
                                <Ionicons name="time-outline" size={14} color={Colors.gold[400]} />
                                <Text style={styles.photoPendingBadgeText}>Candidate Photo In Review</Text>
                              </View>
                            )
                          ) : item.photo_declined_by_candidate ? (
                            <View style={styles.photoPendingBadge}>
                              <Ionicons name="shield-checkmark-outline" size={14} color={Colors.gold[400]} />
                              <Text style={styles.photoPendingBadgeText}>Family Prefers No Photo</Text>
                            </View>
                          ) : item.photo_requested_by_me ? (
                            <View style={styles.photoPendingBadge}>
                              <Ionicons name="time-outline" size={14} color={Colors.gold[400]} />
                              <Text style={styles.photoPendingBadgeText}>Photo Requested (Awaiting Candidate)</Text>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.photoReqBtn}
                              onPress={() => handleRequestPhoto(item)}
                            >
                              <Ionicons name="camera-outline" size={14} color={Colors.cyan[300]} />
                              <Text style={styles.photoReqBtnText}>Request Photo</Text>
                            </TouchableOpacity>
                          )}

                          {/* B. My Photo Actions (ALWAYS independent of Candidate Photo) */}
                          {item.my_photo_shared ? (
                            <View style={styles.photoMySharedBadge}>
                              <Ionicons name="checkmark-circle" size={13} color={Colors.emerald[400]} />
                              <Text style={styles.photoMySharedBadgeText}>
                                {item.my_photo_moderation_status === 'approved' ? 'My Photo Approved ✅' : 'My Photo In Review'}
                              </Text>
                            </View>
                          ) : item.photo_declined_by_me ? (
                            <TouchableOpacity
                              style={styles.photoPendingBadge}
                              onPress={() => handleOpenPhotoUpload(item)}
                            >
                              <Ionicons name="shield-outline" size={13} color={Colors.gold[400]} />
                              <Text style={styles.photoPendingBadgeText}>Photo Skipped (Tap to Upload)</Text>
                            </TouchableOpacity>
                          ) : item.photo_requested_by_candidate ? (
                            <>
                              <TouchableOpacity
                                style={styles.photoUploadReqBtn}
                                onPress={() => handleOpenPhotoUpload(item)}
                              >
                                <Ionicons name="camera" size={14} color={Colors.white} />
                                <Text style={styles.photoUploadReqBtnText}>Candidate Asked for Photo (Upload)</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.cnicPendingBadge}
                                onPress={() => handleDeclinePhoto(item)}
                              >
                                <Text style={styles.cnicPendingBadgeText}>Prefer No Photo</Text>
                              </TouchableOpacity>
                            </>
                          ) : (
                            <TouchableOpacity
                              style={styles.photoShareBtn}
                              onPress={() => handleOpenPhotoUpload(item)}
                            >
                              <Ionicons name="cloud-upload-outline" size={13} color={Colors.magenta[300]} />
                              <Text style={styles.photoShareBtnText}>Share My Photo</Text>
                            </TouchableOpacity>
                          )}

                          {/* CNIC Verified Status Badge */}
                          {item.candidate_nic_shared || item.candidate_is_identity_verified ? (
                            <View style={styles.cnicVerifiedBadge}>
                              <Ionicons name="shield-checkmark" size={14} color={Colors.emerald[400]} />
                              <Text style={styles.cnicVerifiedBadgeText}>CNIC Verified ✅</Text>
                            </View>
                          ) : (
                            <View style={styles.cnicPendingBadge}>
                              <Ionicons name="shield-outline" size={14} color={Colors.slate[400]} />
                              <Text style={styles.cnicPendingBadgeText}>Identity Pending</Text>
                            </View>
                          )}
                        </View>

                        {/* Unlock Contact Button */}
                        <Button
                          title="Satisfied? Unlock Contact / رابطہ انلاک کریں"
                          variant="primary"
                          size="sm"
                          onPress={() => handleOpenContactModal(item)}
                          style={{ marginTop: 10, backgroundColor: Colors.magenta[600] }}
                        />
                      </View>
                    )}
                  </View>
                )}
                  </View>
                )}
              </Card>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FloatingEmptyIcon>
                <Ionicons
                  name={typeTab === 'assisted' ? 'sparkles-outline' : 'mail-open-outline'}
                  size={44}
                  color={Colors.brand.purple}
                />
              </FloatingEmptyIcon>
              <Text style={styles.emptyTitle}>
                {typeTab === 'assisted'
                  ? 'No Assisted Inquiries Yet'
                  : statusFilter
                  ? `No ${statusFilter.toUpperCase()} proposals in this tab`
                  : 'No Proposals in this Tab'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {typeTab === 'assisted'
                  ? 'Inquiries you make about matchmaker-assisted profiles will appear here along with live coordinator updates.'
                  : typeTab === 'received'
                  ? 'When other candidate families send you a proposal, it will appear here.'
                  : 'Proposals you send to other candidates will appear here with live tracking.'}
              </Text>
            </View>
          }
        />
      )}

      {/* 1. Accept Proposal Modal */}
      <Modal
        visible={acceptModalOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setAcceptModalOpen(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { paddingTop: modalTopPadding }]}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setAcceptModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.modalTitle}>Accept Proposal & Respond</Text>
              <Text style={styles.modalUrduTitle}>رشتہ تجویز قبول اور جواب</Text>
            </View>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView contentContainerStyle={[styles.modalScroll, { paddingBottom: modalBottomPadding }]} keyboardShouldPersistTaps="handled">
              {selectedProposal && (() => {
                const cand = selectedProposal.candidate_profile || selectedProposal.sender?.profile || selectedProposal.sender;
                return (
                  <View style={styles.targetBanner}>
                    <View style={styles.targetIconWrap}>
                      <Ionicons name="checkmark-circle" size={22} color={Colors.emerald[400]} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.targetName}>
                        Candidate #{cand?.profile_code || selectedProposal.request_code} {cand?.age ? `(${cand.age} yrs • ${cand.city || 'Pakistan'})` : ''}
                      </Text>
                      <Text style={styles.targetSubtitle}>
                        {[cand?.education, cand?.profession].filter(Boolean).join(' • ') || 'Verified Matrimonial Match'}
                      </Text>
                    </View>
                  </View>
                );
              })()}

              {selectedProposal && (selectedProposal.sender_intro || selectedProposal.sender_questions) && (
                <View style={styles.receivedQuestionsCard}>
                  <Text style={styles.receivedQuestionsHeader}>Candidate's Proposal Message:</Text>
                  {selectedProposal.sender_intro ? (
                    <View style={styles.receivedItemBox}>
                      <Text style={styles.receivedItemLabel}>About Candidate & Family:</Text>
                      <Text style={styles.receivedItemText}>"{selectedProposal.sender_intro}"</Text>
                    </View>
                  ) : null}

                  {selectedProposal.sender_questions ? (
                    <View style={styles.receivedItemBox}>
                      <Text style={[styles.receivedItemLabel, { color: Colors.cyan?.[400] || '#22d3ee' }]}>Questions Asked by Candidate:</Text>
                      <Text style={styles.receivedItemText}>"{selectedProposal.sender_questions}"</Text>
                    </View>
                  ) : null}
                </View>
              )}

              {/* Field 1: Your answers to candidate's questions */}
              <View style={styles.fieldSection}>
                <View style={styles.fieldLabelRow}>
                  <Ionicons name="chatbubbles" size={16} color={Colors.emerald[400]} />
                  <Text style={styles.fieldLabel}>1. Your answers to candidate's questions:</Text>
                </View>
                <Text style={styles.fieldUrduLabel}>(امیدوار کے سوالات کے جوابات)</Text>
                <TextInput
                  style={styles.textArea}
                  multiline
                  numberOfLines={3}
                  value={receiverAnswers}
                  onChangeText={setReceiverAnswers}
                  placeholder="Provide answers to the questions asked above..."
                  placeholderTextColor={Colors.slate[500]}
                  textAlignVertical="top"
                />
              </View>

              {/* Field 2: What would you like to share about yourself & family? */}
              <View style={styles.fieldSection}>
                <View style={styles.fieldLabelRow}>
                  <Ionicons name="person" size={16} color={Colors.magenta[400]} />
                  <Text style={styles.fieldLabel}>2. What would you like to share about yourself & family?</Text>
                </View>
                <Text style={styles.fieldUrduLabel}>(اپنے اور فیملی کے بارے میں مزید)</Text>
                <TextInput
                  style={styles.textArea}
                  multiline
                  numberOfLines={3}
                  value={receiverIntro}
                  onChangeText={setReceiverIntro}
                  placeholder="Share details you want the candidate to know regarding your preferences or family..."
                  placeholderTextColor={Colors.slate[500]}
                  textAlignVertical="top"
                />
              </View>

              {/* Field 3: Questions for the candidate (Counter-Questions) */}
              <View style={styles.fieldSection}>
                <View style={styles.fieldLabelRow}>
                  <Ionicons name="help-circle" size={16} color={Colors.gold[400]} />
                  <Text style={styles.fieldLabel}>3. Questions for the candidate (Counter-Questions):</Text>
                </View>
                <Text style={styles.fieldUrduLabel}>(امیدوار سے آپ کیا پوچھنا چاہتے ہیں؟)</Text>
                <TextInput
                  style={styles.textArea}
                  multiline
                  numberOfLines={3}
                  value={receiverQuestions}
                  onChangeText={setReceiverQuestions}
                  placeholder="Ask questions you would like the candidate family to answer..."
                  placeholderTextColor={Colors.slate[500]}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.moderationNotice}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="shield-checkmark" size={16} color={Colors.gold[400]} />
                  <Text style={styles.moderationTitle}>Admin Review & Moderation</Text>
                </View>
                <Text style={styles.moderationText}>
                  Your answers and counter-questions will be reviewed by admin before delivery to ensure respectful and genuine communication.
                </Text>
              </View>

              <View style={styles.modalActionButtons}>
                <Button
                  title={acceptSubmitting ? 'Submitting...' : 'Accept & Submit Answers / رشتہ قبول کریں'}
                  variant="primary"
                  loading={acceptSubmitting}
                  onPress={handleSubmitAccept}
                  style={styles.submitModalBtn}
                />
                <Button
                  title="Cancel / منسوخ"
                  variant="secondary"
                  onPress={() => setAcceptModalOpen(false)}
                  style={{ marginTop: 8 }}
                />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* 2. Reply Proposal Modal (Sender answers receiver's counter questions) */}
      <Modal
        visible={replyModalOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setReplyModalOpen(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { paddingTop: modalTopPadding }]}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setReplyModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.modalTitle}>Answer Candidate's Questions</Text>
              <Text style={styles.modalUrduTitle}>امیدوار کے سوالات کے جوابات</Text>
            </View>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView contentContainerStyle={[styles.modalScroll, { paddingBottom: modalBottomPadding }]} keyboardShouldPersistTaps="handled">
              {replyTarget && (
                <View style={styles.receivedQuestionsCard}>
                  <Text style={[styles.receivedQuestionsHeader, { color: Colors.gold[400] }]}>
                    Candidate's Questions for You:
                  </Text>
                  <Text style={styles.receivedItemText}>
                    "{replyTarget.receiver_questions || 'Please answer the candidate inquiries.'}"
                  </Text>
                </View>
              )}

              <View style={styles.fieldSection}>
                <View style={styles.fieldLabelRow}>
                  <Ionicons name="chatbubbles" size={16} color={Colors.cyan?.[400] || '#22d3ee'} />
                  <Text style={styles.fieldLabel}>Your Answers / آپ کے جوابات:</Text>
                </View>
                <TextInput
                  style={[styles.textArea, { minHeight: 120 }]}
                  multiline
                  numberOfLines={5}
                  value={senderAnswers}
                  onChangeText={setSenderAnswers}
                  placeholder="Write clear, respectful answers to the candidate's questions..."
                  placeholderTextColor={Colors.slate[500]}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.modalActionButtons}>
                <Button
                  title={replySubmitting ? 'Submitting...' : 'Submit Answers / جوابات جمع کریں'}
                  variant="primary"
                  loading={replySubmitting}
                  onPress={handleSubmitReply}
                  style={{ backgroundColor: Colors.cyan?.[600] || '#0891b2' }}
                />
                <Button
                  title="Cancel / منسوخ"
                  variant="secondary"
                  onPress={() => setReplyModalOpen(false)}
                  style={{ marginTop: 8 }}
                />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* 3. Edit Proposal Modal (Sender edits pending proposal upon admin revision) */}
      <Modal
        visible={editModalOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setEditModalOpen(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { paddingTop: modalTopPadding }]}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setEditModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.modalTitle}>Edit Proposal / تجویز میں ترمیم</Text>
              <Text style={styles.modalUrduTitle}>ایڈمن کی درخواست پر ترمیم کریں</Text>
            </View>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView contentContainerStyle={[styles.modalScroll, { paddingBottom: modalBottomPadding }]} keyboardShouldPersistTaps="handled">
              {editTarget?.admin_notes && (
                <View style={styles.revisionNoticeBox}>
                  <Ionicons name="alert-circle" size={16} color={Colors.rose[400]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.revisionNoticeTitle}>Admin Requested Revision:</Text>
                    <Text style={styles.revisionNoticeText}>"{editTarget.admin_notes}"</Text>
                  </View>
                </View>
              )}

              <View style={styles.fieldSection}>
                <Text style={styles.fieldLabel}>Your Introduction / تعارف:</Text>
                <TextInput
                  style={styles.textArea}
                  multiline
                  numberOfLines={3}
                  value={editSenderIntro}
                  onChangeText={setEditSenderIntro}
                  placeholder="Briefly introduce yourself and your family..."
                  placeholderTextColor={Colors.slate[500]}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.fieldSection}>
                <Text style={styles.fieldLabel}>Questions for Candidate / امیدوار کے لیے سوالات:</Text>
                <TextInput
                  style={styles.textArea}
                  multiline
                  numberOfLines={3}
                  value={editSenderQuestions}
                  onChangeText={setEditSenderQuestions}
                  placeholder="Questions for candidate family..."
                  placeholderTextColor={Colors.slate[500]}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.modalActionButtons}>
                <Button
                  title={editSubmitting ? 'Updating...' : 'Update & Resubmit / تجویز محفوظ کریں'}
                  variant="primary"
                  loading={editSubmitting}
                  onPress={handleSubmitEdit}
                  style={{ backgroundColor: Colors.gold[600] }}
                />
                <Button
                  title="Cancel / منسوخ"
                  variant="secondary"
                  onPress={() => setEditModalOpen(false)}
                  style={{ marginTop: 8 }}
                />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* 4. Contact Details & Unlock Modal */}
      <Modal
        visible={contactModalOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setContactModalOpen(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { paddingTop: modalTopPadding }]}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setContactModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.modalTitle}>Mutual Contact Unlock</Text>
              <Text style={styles.modalUrduTitle}>خاندانی رابطہ اور تصدیقی مراحل</Text>
            </View>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView contentContainerStyle={[styles.modalScroll, { paddingBottom: modalBottomPadding }]} keyboardShouldPersistTaps="handled">
            {!contactLoading && !contactData?.phone && !contactData?.contact?.phone && !unlockStatus?.is_paid && unlockStatus?.profile_change_warning?.changed && (
              <View
                style={{
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  borderColor: 'rgba(245, 158, 11, 0.5)',
                  borderWidth: 1,
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 12,
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <Ionicons name="alert-circle" size={18} color="#92400E" style={{ marginTop: 1 }} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ color: '#7A5600', fontSize: 12.5, fontWeight: '800' }}>
                    Profile Details Updated / پروفائل تفصیلات میں تبدیلی
                  </Text>
                  <Text style={{ color: '#29243A', fontSize: 12.5, fontWeight: '500', lineHeight: 18 }}>
                    {unlockStatus.profile_change_warning.summary}
                  </Text>
                  {unlockStatus.profile_change_warning.summary_ur ? (
                    <Text style={{ color: '#514B5D', fontSize: 12.5, fontWeight: '600', lineHeight: 20, textAlign: 'right' }}>
                      {unlockStatus.profile_change_warning.summary_ur}
                    </Text>
                  ) : null}
                </View>
              </View>
            )}
            {contactLoading ? (
              <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={Colors.magenta[500]} />
                <Text style={{ color: Colors.slate[400], marginTop: 12, fontSize: 13 }}>
                  Checking contact unlock status...
                </Text>
              </View>
            ) : contactData?.phone || contactData?.contact?.phone ? (
              <View style={styles.contactDetailsCard}>
                <View style={styles.contactHeaderRow}>
                  <Ionicons name="checkmark-circle" size={24} color={Colors.emerald[400]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contactTitle}>Direct Family Contact Information</Text>
                    <Text style={{ fontSize: 11, color: Colors.emerald[300], marginTop: 1 }}>
                      Verified via SMS OTP & Administration Audit
                    </Text>
                  </View>
                </View>

                <View style={styles.contactItemRow}>
                  <Text style={styles.contactItemLabel}>Candidate / Family Name:</Text>
                  <Text style={[styles.contactItemVal, { color: Colors.text.primary }]}>
                    {contactData.name || contactData.guardian_name || 'Candidate Family'}
                  </Text>
                </View>

                <View style={styles.contactItemRow}>
                  <Text style={styles.contactItemLabel}>Phone Number / فون نمبر:</Text>
                  <Text style={styles.contactItemVal}>{contactData.phone || contactData.contact?.phone}</Text>
                </View>

                {(contactData.guardian_name || contactData.contact?.guardian_name) ? (
                  <View style={styles.contactItemRow}>
                    <Text style={styles.contactItemLabel}>Guardian / سرپرست:</Text>
                    <Text style={[styles.contactItemVal, { color: Colors.text.primary }]}>
                      {contactData.guardian_name || contactData.contact?.guardian_name}
                    </Text>
                  </View>
                ) : null}

                {(contactData.email || contactData.contact?.email) ? (
                  <View style={styles.contactItemRow}>
                    <Text style={styles.contactItemLabel}>Email Address / ای میل:</Text>
                    <Text style={[styles.contactItemVal, { fontSize: 13, color: Colors.slate[200] }]}>
                      {contactData.email || contactData.contact?.email}
                    </Text>
                  </View>
                ) : null}

                {contactData.country && contactData.country !== 'Pakistan' ? (
                  <View style={styles.contactItemRow}>
                    <Text style={styles.contactItemLabel}>Country / ملک:</Text>
                    <Text style={[styles.contactItemVal, { fontSize: 13, color: Colors.cyan[300] }]}>
                      🌍 {contactData.country}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.contactInstructionBox}>
                  <Ionicons name="shield-checkmark" size={16} color={Colors.emerald[400]} />
                  <Text style={styles.contactInstructionText}>
                    {contactData.otp_channel === 'email'
                      ? 'Overseas WhatsApp confirmed via Registered Email OTP & ID audit. Please reach out directly with mutual respect and Islamic etiquette.'
                      : 'This contact has been verified via SMS OTP and ID audit. Please reach out directly with mutual respect and Islamic etiquette.'}
                  </Text>
                </View>

                {/* Call & WhatsApp Buttons */}
                {contactData.phone ? (
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                    <Button
                      title="Call Candidate"
                      variant="primary"
                      size="sm"
                      onPress={() => Linking.openURL(`tel:${contactData.phone}`)}
                      style={{ flex: 1, backgroundColor: Colors.emerald[600] }}
                    />
                    <Button
                      title="WhatsApp"
                      variant="primary"
                      size="sm"
                      onPress={() => {
                        const cleanPhone = String(contactData.phone).replace(/[^0-9]/g, '');
                        Linking.openURL(`https://wa.me/${cleanPhone}`);
                      }}
                      style={{ flex: 1, backgroundColor: '#25D366' }}
                    />
                  </View>
                ) : null}
              </View>
            ) : unlockStatus?.pending_payment ? (
              <View style={[styles.contactLockedCard, { borderColor: 'rgba(245, 158, 11, 0.4)' }]}>
                <Ionicons name="time" size={36} color={Colors.gold[400]} style={{ alignSelf: 'center', marginBottom: 10 }} />
                <Text style={styles.contactLockedTitle}>
                  {unlockStatus.pending_payment.submitted_by_me === false
                    ? 'Payment Submitted by Candidate / رسید زیرِ جائزہ'
                    : 'Payment Proof Submitted / رسید زیرِ جائزہ'}
                </Text>
                <Text style={styles.contactLockedDesc}>
                  {unlockStatus.pending_payment.submitted_by_me === false
                    ? 'The other candidate has already submitted payment proof and our admin team is verifying it. You do not need to pay again.'
                    : 'Your payment proof has been received and is currently pending admin verification. Payments are audited within a few hours during business hours.'}
                </Text>

                <View style={[styles.bankDetailsCard, { width: '100%', marginTop: 12 }]}>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankDetailLabel}>Transaction ID / رسید نمبر:</Text>
                    <Text style={styles.bankDetailVal}>{unlockStatus.pending_payment.transaction_reference}</Text>
                  </View>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankDetailLabel}>Amount / رقم:</Text>
                    <Text style={[styles.bankDetailVal, { color: Colors.gold[400] }]}>
                      Rs. {unlockStatus.pending_payment.amount ? Number(unlockStatus.pending_payment.amount).toFixed(0) : Math.round(liveUnlockFee)} PKR
                    </Text>
                  </View>
                </View>

                <Button
                  title="Check Verification Status / اسٹیٹس ریفریش کریں"
                  variant="secondary"
                  size="sm"
                  onPress={() => loadUnlockData(contactTarget)}
                  style={{ marginTop: 14, width: '100%' }}
                />
              </View>
            ) : unlockStatus?.is_paid && !unlockStatus?.my_verified ? (
              <View style={styles.contactLockedCard}>
                <Ionicons name="phone-portrait-outline" size={36} color={Colors.magenta[400]} style={{ alignSelf: 'center', marginBottom: 10 }} />
                <Text style={[styles.contactLockedTitle, { color: Colors.text.primary }]}>
                  Verify Mobile / WhatsApp • رابطہ نمبر کی تصدیق
                </Text>
                <Text style={styles.contactLockedDesc}>
                  {unlockStatus?.my_is_overseas
                    ? `🌍 Overseas Mode: Enter your international WhatsApp number with +country code (e.g. +44, +1, +971, +966). A 6-digit OTP will be sent free to your registered email${unlockStatus?.my_email ? ` (${unlockStatus.my_email})` : ''}.`
                    : 'Pakistan numbers (03xx) receive SMS OTP. Overseas users can enter their international WhatsApp with +country code (e.g. +447700900123) to verify via Email OTP.'}
                </Text>

                {otpStep === 'input_phone' ? (
                  <View style={{ width: '100%', marginTop: 12 }}>
                    <Text style={styles.fieldLabel}>
                      {unlockStatus?.my_is_overseas
                        ? 'International WhatsApp Number (with +country code):'
                        : 'Mobile / WhatsApp Number (03xx or +country code):'}
                    </Text>
                    <TextInput
                      style={[styles.textArea, { minHeight: 44, marginTop: 6 }]}
                      value={unlockPhone}
                      onChangeText={setUnlockPhone}
                      placeholder={unlockStatus?.my_is_overseas ? '+447700900123 or +971501234567' : '03001234567 or +447700900123'}
                      placeholderTextColor={Colors.slate[500]}
                      keyboardType="phone-pad"
                    />
                    <Button
                      title={
                        unlockStatus?.my_is_overseas || (unlockPhone.trim().startsWith('+') && !unlockPhone.trim().startsWith('+92'))
                          ? 'Send 6-Digit Code to Email / ای میل پر کوڈ بھیجیں'
                          : 'Send Verification Code / کوڈ حاصل کریں'
                      }
                      variant="primary"
                      loading={sendingOtp}
                      onPress={handleSendOtp}
                      style={{ marginTop: 12, backgroundColor: Colors.magenta[600] }}
                    />
                  </View>
                ) : (
                  <View style={{ width: '100%', marginTop: 12 }}>
                    <Text style={styles.fieldLabel}>Enter 6-Digit Verification Code:</Text>
                    <TextInput
                      style={[styles.textArea, { minHeight: 44, marginTop: 6, textAlign: 'center', fontSize: 18, letterSpacing: 4 }]}
                      value={unlockOtp}
                      onChangeText={setUnlockOtp}
                      placeholder="XXXXXX"
                      placeholderTextColor={Colors.slate[500]}
                      keyboardType="number-pad"
                      maxLength={6}
                    />
                    <Button
                      title="Verify & Unlock / تصدیق کر کے رابطہ حاصل کریں"
                      variant="primary"
                      loading={verifyingOtp}
                      onPress={handleVerifyOtp}
                      style={{ marginTop: 12, backgroundColor: Colors.emerald[600] }}
                    />
                    <TouchableOpacity onPress={handleSendOtp} style={{ marginTop: 10, alignSelf: 'center' }}>
                      <Text style={{ fontSize: 12, color: Colors.cyan[400], fontWeight: '600' }}>
                        Resend Code / دوبارہ کوڈ بھیجیں
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ) : unlockStatus?.is_paid && unlockStatus?.my_verified ? (
              <View style={[styles.contactLockedCard, { borderColor: 'rgba(16, 185, 129, 0.4)' }]}>
                <Ionicons name="checkmark-circle" size={38} color={Colors.emerald[400]} style={{ alignSelf: 'center', marginBottom: 10 }} />
                <Text style={[styles.contactLockedTitle, { color: Colors.emerald[300] }]}>
                  Mobile Number Verified / موبائل نمبر تصدیق شدہ
                </Text>
                <Text style={styles.contactLockedDesc}>
                  Your mobile number{unlockStatus?.my_phone ? ` (${unlockStatus.my_phone})` : ''} is verified! Waiting for the other candidate to complete their SMS OTP verification.
                </Text>
                <View style={[styles.contactInstructionBox, { marginTop: 12, width: '100%' }]}>
                  <Ionicons name="time-outline" size={16} color={Colors.amber[400]} />
                  <Text style={styles.contactInstructionText}>
                    دوسرے امیدوار کی موبائل تصدیق کا انتظار ہے۔ جیسے ہی وہ کوڈ درج کریں گے، رابطہ نمبرز خودکار طریقے سے ظاہر ہو جائیں گے۔
                  </Text>
                </View>
                <Button
                  title="Refresh Status / اسٹیٹس ریفریش کریں"
                  variant="secondary"
                  size="sm"
                  onPress={() => loadUnlockData(contactTarget)}
                  style={{ marginTop: 14, width: '100%' }}
                />
              </View>
            ) : (!contactTarget?.is_sender && unlockStatus?.my_role !== 'sender' && !receiverWantsToPay) ? (
              <View style={styles.contactLockedCard}>
                <Ionicons name="hourglass-outline" size={36} color={Colors.cyan[400]} style={{ alignSelf: 'center', marginBottom: 10 }} />
                <Text style={[styles.contactLockedTitle, { color: Colors.text.primary }]}>
                  Waiting for Sender&apos;s Payment / ادائیگی کا انتظار
                </Text>
                <Text style={styles.contactLockedDesc}>
                  We are waiting for the sender to pay the one-time contact unlock fee (Rs. {liveFeeFormatted} PKR{hasUnlockDiscount ? `, regularly Rs. ${liveOriginalFormatted}` : ''}).
                </Text>
                <View style={[styles.contactInstructionBox, { marginTop: 12, width: '100%', borderColor: 'rgba(225, 29, 116, 0.35)', backgroundColor: 'rgba(225, 29, 116, 0.1)' }]}>
                  <Ionicons name="flash-outline" size={16} color={Colors.magenta[400]} />
                  <Text style={styles.contactInstructionText}>
                    Want to connect faster? You can pay the unlock fee yourself (or use your free credit if available) without waiting for the sender.
                  </Text>
                </View>
                <Button
                  title={
                    (unlockStatus?.my_credits ?? user?.unlock_credits ?? 0) > 0
                      ? 'Use Credit / Pay Now'
                      : `Pay Rs. ${liveFeeFormatted} Now / خود ادائیگی کریں`
                  }
                  variant="primary"
                  size="sm"
                  onPress={() => setReceiverWantsToPay(true)}
                  style={{ marginTop: 12, width: '100%' }}
                />
                <Button
                  title="Check Status / اسٹیٹس چیک کریں"
                  variant="secondary"
                  size="sm"
                  onPress={() => loadUnlockData(contactTarget)}
                  style={{ marginTop: 8, width: '100%' }}
                />
              </View>
            ) : (unlockStatus?.my_credits ?? user?.unlock_credits ?? 0) > 0 && !showPaymentWhenCredited ? (
              /* CREDIT UNLOCK CARD (Sender or Receiver) */
              <View style={styles.creditUnlockCard}>
                {!contactTarget?.is_sender && unlockStatus?.my_role !== 'sender' && receiverWantsToPay && (
                  <TouchableOpacity
                    onPress={() => setReceiverWantsToPay(false)}
                    style={{ alignSelf: 'flex-start', marginBottom: 8 }}
                  >
                    <Text style={styles.creditBackLink}>← Wait for sender instead</Text>
                  </TouchableOpacity>
                )}
                <View style={styles.creditUnlockHeader}>
                  <View style={styles.creditUnlockIconCircle}>
                    <Ionicons name="ticket-outline" size={22} color={Colors.emerald[400]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.creditUnlockTitle}>Unlock With Your Credit</Text>
                    <Text style={styles.creditUnlockBadge}>
                      {unlockStatus?.my_credits ?? user?.unlock_credits ?? 0}{' '}
                      {(unlockStatus?.my_credits ?? user?.unlock_credits ?? 0) === 1 ? 'Credit' : 'Credits'} Available
                    </Text>
                  </View>
                </View>
                <Text style={styles.creditUnlockDesc}>
                  Use 1 unlock credit to start SMS OTP verification for this accepted proposal without paying Rs. {liveFeeFormatted}.
                </Text>
                <Button
                  title="Unlock Contact Using 1 Credit"
                  variant="primary"
                  loading={usingCredit}
                  onPress={handleUseUnlockCredit}
                  style={{ marginTop: 12, backgroundColor: Colors.emerald[600] }}
                />
                <TouchableOpacity
                  onPress={() => setShowPaymentWhenCredited(true)}
                  style={{ marginTop: 10, alignSelf: 'center' }}
                >
                  <Text style={styles.creditAltPayLink}>Or pay Rs. {liveFeeFormatted} instead</Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* PAYMENT SUBMISSION FORM (Sender or Receiver) */
              <View style={{ gap: 12 }}>
                {!contactTarget?.is_sender && unlockStatus?.my_role !== 'sender' && receiverWantsToPay && (
                  <TouchableOpacity
                    onPress={() => setReceiverWantsToPay(false)}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <Text style={styles.creditBackLink}>← Wait for sender instead</Text>
                  </TouchableOpacity>
                )}
                {(unlockStatus?.my_credits ?? user?.unlock_credits ?? 0) > 0 && (
                  <TouchableOpacity
                    onPress={() => setShowPaymentWhenCredited(false)}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <Text style={styles.creditBackLink}>
                      ← Back to Unlock With 1 Credit ({unlockStatus?.my_credits ?? user?.unlock_credits ?? 0} available)
                    </Text>
                  </TouchableOpacity>
                )}
                {unlockStatus?.rejected_payment && (
                  <View style={[styles.revisionNoticeBox, { marginTop: 0 }]}>
                    <Ionicons name="alert-circle" size={16} color={Colors.rose[400]} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.revisionNoticeTitle, { color: Colors.rose[400] }]}>
                        Previous Payment Proof Rejected:
                      </Text>
                      <Text style={styles.revisionNoticeText}>
                        {unlockStatus.rejected_payment.admin_notes || 'Transaction reference could not be verified. Please submit valid proof.'}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Bank & Payment Particulars */}
                <View style={styles.bankDetailsCard}>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankDetailLabel}>Exact Amount / رقم:</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {hasUnlockDiscount && (
                        <Text
                          style={{
                            fontSize: 12,
                            color: Colors.slate[500],
                            textDecorationLine: 'line-through',
                          }}
                        >
                          Rs. {liveOriginalFormatted}
                        </Text>
                      )}
                      <Text style={[styles.bankDetailVal, { color: Colors.gold[400], fontSize: 14 }]}>
                        Rs. {liveFeeFormatted} PKR
                      </Text>
                    </View>
                  </View>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankDetailLabel}>Account Title / نام:</Text>
                    <Text style={styles.bankDetailVal}>RAABTA NOW</Text>
                  </View>
                  <View style={styles.bankDetailRow}>
                    <Text style={styles.bankDetailLabel}>Bank Name / بینک:</Text>
                    <Text style={styles.bankDetailVal}>Askari Bank Limited</Text>
                  </View>

                  {/* Account Number */}
                  <View style={styles.bankDetailRow}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.bankDetailLabel}>Account Number / اکاؤنٹ نمبر:</Text>
                      <Text style={[styles.bankDetailVal, { fontSize: 13, color: Colors.gold[400], marginTop: 2 }]} selectable>
                        04910200000674
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.copyBtn, copiedTill && styles.copyBtnCopied]}
                      onPress={() => handleCopyText('04910200000674', 'till')}
                    >
                      <Ionicons name={copiedTill ? 'checkmark' : 'copy-outline'} size={12} color={copiedTill ? Colors.emerald[400] : Colors.slate[300]} />
                      <Text style={[styles.copyBtnText, copiedTill && { color: Colors.emerald[400] }]}>
                        {copiedTill ? 'Copied' : 'Copy'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* IBAN */}
                  <View style={styles.bankDetailRow}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.bankDetailLabel}>IBAN (Any Bank / Raast):</Text>
                      <Text style={[styles.bankDetailVal, { fontSize: 11, color: Colors.cyan[300], marginTop: 2 }]} selectable>
                        PK05ASCM0004910200000674
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.copyBtn, copiedIban && styles.copyBtnCopied]}
                      onPress={() => handleCopyText('PK05ASCM0004910200000674', 'iban')}
                    >
                      <Ionicons name={copiedIban ? 'checkmark' : 'copy-outline'} size={12} color={copiedIban ? Colors.emerald[400] : Colors.slate[300]} />
                      <Text style={[styles.copyBtnText, copiedIban && { color: Colors.emerald[400] }]}>
                        {copiedIban ? 'Copied' : 'Copy'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={{ fontSize: 10, color: Colors.slate[400], lineHeight: 14 }}>
                    💡 Pakistan: Send Rs. {liveFeeFormatted} from any bank/wallet app (Askari, HBL, Meezan, JazzCash, Easypaisa, SadaPay, NayaPay, Raast) to Account Number or IBAN above.
                  </Text>
                  <Text style={{ fontSize: 10, color: Colors.cyan[300], lineHeight: 14, marginTop: 3 }}>
                    🌍 Overseas: Transfer Rs. {liveFeeFormatted} PKR equivalent directly to the IBAN above via Wise, Remitly, TapTap Send, Roshan Digital, or family in Pakistan, then upload receipt screenshot.
                  </Text>
                </View>

                {/* Form: TID & Screenshot */}
                <View style={{ gap: 8 }}>
                  <Text style={styles.fieldLabel}>Transaction Reference / TID Number:</Text>
                  <TextInput
                    style={[styles.textArea, { minHeight: 44 }]}
                    value={manualTid}
                    onChangeText={setManualTid}
                    placeholder="e.g. 0123456789"
                    placeholderTextColor={Colors.slate[500]}
                  />

                  <Text style={[styles.fieldLabel, { marginTop: 4 }]}>Payment Screenshot / رسید کی تصویر:</Text>
                  {receiptAsset ? (
                    <View style={styles.receiptPreviewBox}>
                      <Image source={{ uri: receiptAsset.uri }} style={styles.receiptPreviewImg} />
                      <TouchableOpacity
                        style={{ position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.6)', padding: 4, borderRadius: 12 }}
                        onPress={() => setReceiptAsset(null)}
                      >
                        <Ionicons name="close" size={16} color={Colors.white} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity style={styles.receiptSelectBtn} onPress={handlePickReceipt}>
                      <Ionicons name="camera-outline" size={18} color={Colors.magenta[400]} />
                      <Text style={styles.receiptSelectText}>Upload Screenshot / رسید منتخب کریں</Text>
                    </TouchableOpacity>
                  )}

                  <Button
                    title="Submit Payment Proof / رسید جمع کریں"
                    variant="primary"
                    loading={submittingProof}
                    onPress={handleSubmitPaymentProof}
                    style={{ marginTop: 10, backgroundColor: Colors.magenta[600] }}
                  />
                </View>
              </View>
            )}

            <Button
              title="Close / بند کریں"
              variant="secondary"
              onPress={() => setContactModalOpen(false)}
              style={{ marginTop: 16 }}
            />
          </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* 5. Secure Photo Viewer Modal (Hold to View) */}
      <Modal
        visible={viewerModalOpen}
        animationType="fade"
        transparent={false}
        onRequestClose={() => setViewerModalOpen(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { paddingTop: modalTopPadding }]}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setViewerModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.modalTitle}>Protected Photo Viewer</Text>
              <Text style={styles.modalUrduTitle}>محفوظ تصویر • دیکھنے کے لیے انگلی دبا کر رکھیں</Text>
            </View>
          </View>

          <ScrollView contentContainerStyle={[styles.viewerScroll, { paddingBottom: modalBottomPadding }]}>
            {/* Security Warning Notice */}
            <View style={styles.securityWarningCard}>
              <Ionicons name="shield-checkmark" size={18} color={Colors.cyan[400]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.securityWarningTitle}>Anti-Screenshot & Watermark Active</Text>
                <Text style={styles.securityWarningText}>
                  تصویر پر آپ کی شناختی معلومات بطور واٹر مارک درج ہیں۔ سکرین شاٹ لینے یا محفوظ کرنے کی سخت ممانعت ہے۔
                </Text>
              </View>
            </View>

            {/* Hold to View Canvas Container */}
            {viewerLoading ? (
              <View style={[styles.photoViewerContainer, { padding: 30 }]}>
                <ActivityIndicator size="large" color={Colors.cyan[400]} />
                <Text style={{ color: Colors.slate[300], marginTop: 14, fontSize: 13, textAlign: 'center' }}>
                  Decrypting & preparing watermarked photo...
                </Text>
              </View>
            ) : viewerError ? (
              <View style={[styles.photoViewerContainer, { padding: 24, gap: 10 }]}>
                <Ionicons name="alert-circle" size={40} color={Colors.rose[400]} />
                <Text style={{ color: Colors.text.primary, fontSize: 14, fontWeight: '700', textAlign: 'center' }}>
                  Unable to View Photo
                </Text>
                <Text style={{ color: Colors.slate[300], fontSize: 12, textAlign: 'center', lineHeight: 18 }}>
                  {viewerError}
                </Text>
                <Button
                  title="Retry / دوبارہ کوشش کریں"
                  variant="primary"
                  size="sm"
                  onPress={() => photoTarget && handleOpenPhotoViewer(photoTarget)}
                  style={{ marginTop: 10, backgroundColor: Colors.cyan[600] }}
                />
              </View>
            ) : (
              <TouchableOpacity
                activeOpacity={1}
                onPressIn={() => setIsHoldingPhoto(true)}
                onPressOut={() => setIsHoldingPhoto(false)}
                style={styles.photoViewerContainer}
              >
                {viewerPhotoBase64 ? (
                  <Image
                    source={{ uri: viewerPhotoBase64 }}
                    style={[
                      styles.viewerImage,
                      isHoldingPhoto ? styles.viewerImageSharp : styles.viewerImageBlur,
                    ]}
                    blurRadius={isHoldingPhoto ? 0 : 30}
                    resizeMode="contain"
                    onError={() => {
                      setViewerError('Photo could not be decoded on this device. Please tap Retry.');
                    }}
                  />
                ) : null}

                {/* Watermark Diagonal Overlay (Always visible across the image for protection) */}
                {(() => {
                  const hasCustomAdminText = Boolean(viewerWatermarkText && viewerWatermarkText.trim());
                  const activeWatermark = hasCustomAdminText
                    ? `${viewerWatermarkText.trim()} • ${viewerProfileCode}`
                    : `${viewerProfileCode} • ${viewerPhone} • RISHTA SECURE`;

                  const isDark = viewerWatermarkLevel === 'dark';
                  const isStandard = viewerWatermarkLevel === 'standard';
                  const levelOpacity = isDark ? 0.90 : isStandard ? 0.45 : 0.70;
                  const levelFontSize = isDark ? 13.5 : isStandard ? 11.5 : 12.5;

                  return (
                    <View style={styles.watermarkOverlay} pointerEvents="none">
                      {/* Rotated Grid Container - Android & iOS Safe */}
                      <View style={styles.watermarkRotatedContainer}>
                        {Array.from({ length: 15 }).map((_, idx) => (
                          <Text
                            key={idx}
                            style={[
                              styles.watermarkRowText,
                              {
                                opacity: levelOpacity,
                                fontSize: levelFontSize,
                                marginLeft: idx % 2 === 0 ? -30 : 30,
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {activeWatermark} • {activeWatermark}
                          </Text>
                        ))}
                      </View>

                      {/* Top Security Strip */}
                      <View style={styles.watermarkTopStrip}>
                        <Ionicons name="shield-checkmark" size={13} color="#f59e0b" style={{ marginRight: 6 }} />
                        <Text style={styles.watermarkTopText} numberOfLines={1}>
                          {hasCustomAdminText
                            ? viewerWatermarkText.trim()
                            : 'CONFIDENTIAL MATRIMONIAL VIEWER • ANTI-SCREENSHOT'}
                        </Text>
                      </View>

                      {/* Bottom Security Strip */}
                      <View style={styles.watermarkBottomStrip}>
                        <Ionicons name="lock-closed" size={12} color={Colors.cyan[300]} style={{ marginRight: 6 }} />
                        <Text style={styles.watermarkBottomText} numberOfLines={1}>
                          Screen Monitored • ID: {viewerProfileCode} • {viewerPhone}
                        </Text>
                      </View>
                    </View>
                  );
                })()}

                {/* Blur / Cover Overlay when NOT holding */}
                {!isHoldingPhoto && (
                  <View style={styles.coverOverlay} pointerEvents="none">
                    <View style={styles.coverIconWrap}>
                      <Ionicons name="eye-outline" size={40} color={Colors.cyan[400]} />
                    </View>
                    <Text style={styles.coverTitle}>Hold to View / دیکھنے کے لیے دبا کر رکھیں</Text>
                    <Text style={styles.coverSubtitle}>
                      تصویر دیکھنے کے لیے نیچے دیئے گئے بٹن یا تصویر پر انگلی دبا کر رکھیں۔ انگلی اٹھانے پر تصویر فوری طور پر دھندلی ہو جائے گی۔
                    </Text>
                  </View>
                )}

                {/* Active Viewing Top Badge */}
                {isHoldingPhoto && (
                  <View style={styles.activeViewingPill} pointerEvents="none">
                    <Ionicons name="eye" size={13} color={Colors.cyan[300]} />
                    <Text style={styles.activeViewingPillText}>Viewing Active • Release to Blur</Text>
                  </View>
                )}
              </TouchableOpacity>
            )}

            {/* Big Touch & Hold Action Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPressIn={() => setIsHoldingPhoto(true)}
              onPressOut={() => setIsHoldingPhoto(false)}
              style={[styles.holdButton, isHoldingPhoto && styles.holdButtonActive]}
            >
              <Ionicons
                name={isHoldingPhoto ? 'eye' : 'finger-print'}
                size={30}
                color={Colors.white}
              />
              <View style={{ alignItems: 'center' }}>
                <Text style={styles.holdButtonTitle}>
                  {isHoldingPhoto ? 'Viewing Photo / تصویر کھل چکی ہے' : 'Press & Hold with Finger / انگلی دبا کر رکھیں'}
                </Text>
                <Text style={styles.holdButtonSubtitle}>
                  {isHoldingPhoto ? 'Release finger to blur / انگلی اٹھانے پر چھپ جائے گی' : 'Keep finger pressed down to reveal photo'}
                </Text>
              </View>
            </TouchableOpacity>

            <Button
              title="Done / بند کریں"
              variant="secondary"
              onPress={() => setViewerModalOpen(false)}
              style={{ marginTop: 16 }}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* 6. Photo Upload Modal */}
      <Modal
        visible={photoModalOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setPhotoModalOpen(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { paddingTop: modalTopPadding }]}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setPhotoModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.modalTitle}>Upload Proposal Photo</Text>
              <Text style={styles.modalUrduTitle}>تصویر برائے ایڈمن ریویو</Text>
            </View>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView contentContainerStyle={[styles.modalScroll, { paddingBottom: modalBottomPadding }]} keyboardShouldPersistTaps="handled">
              <View style={{ gap: 14 }}>
                <View style={styles.securityWarningCard}>
                  <Ionicons name="shield-checkmark" size={18} color={Colors.cyan[400]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.securityWarningTitle}>Admin-Moderated &amp; Watermarked</Text>
                    <Text style={styles.securityWarningText}>
                      تمام تصاویر پہلے ایڈمن سے منظور ہوتی ہیں اور دیکھنے والے کے شناختی واٹر مارک کے ساتھ بالکل مفت کھلتی ہیں۔ تصویر شیئر کرنا مکمل طور پر اختیاری ہے۔
                    </Text>
                  </View>
                </View>

                <Text style={styles.fieldLabel}>Select Clear Facial Photo / واضح تصویر منتخب کریں:</Text>
                {uploadPhotoAsset ? (
                  <View style={styles.receiptPreviewBox}>
                    <Image source={{ uri: uploadPhotoAsset.uri }} style={styles.receiptPreviewImg} />
                    <TouchableOpacity
                      style={{ position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.6)', padding: 4, borderRadius: 12 }}
                      onPress={() => setUploadPhotoAsset(null)}
                    >
                      <Ionicons name="close" size={16} color={Colors.white} />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={styles.receiptSelectBtn} onPress={handlePickUploadPhoto}>
                    <Ionicons name="camera-outline" size={22} color={Colors.magenta[400]} />
                    <Text style={styles.receiptSelectText}>Choose Photo from Gallery / کیمرہ</Text>
                  </TouchableOpacity>
                )}

                <Button
                  title="Upload for Admin Review / جمع کروائیں"
                  variant="primary"
                  loading={uploadingPhoto}
                  onPress={handleSubmitUploadPhoto}
                  style={{ marginTop: 10, backgroundColor: Colors.magenta[600] }}
                />

                {photoTarget && !photoTarget.my_photo_shared && !photoTarget.photo_declined_by_me && (
                  <TouchableOpacity
                    onPress={() => handleDeclinePhoto(photoTarget)}
                    style={{ alignSelf: 'center', paddingVertical: 6 }}
                  >
                    <Text style={{ fontSize: 12, color: Colors.gold[400], textDecorationLine: 'underline', fontWeight: '600' }}>
                      Prefer not to share photo / تصویر شیئر نہیں کرنا چاہتے
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

            <Button
              title="Cancel / بند کریں"
              variant="secondary"
              onPress={() => setPhotoModalOpen(false)}
              style={{ marginTop: 14 }}
            />
          </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      {/* 6. Assisted Inquiry Reply Modal */}
      <Modal
        visible={assistedReplyModalOpen}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setAssistedReplyModalOpen(false)}
      >
        <SafeAreaView style={[styles.modalContainer, { paddingTop: modalTopPadding }]}>
          <StatusBar barStyle="dark-content" backgroundColor={Colors.surface.card} />

          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setAssistedReplyModalOpen(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.modalTitle}>Reply to Matchmaker</Text>
              <Text style={styles.modalUrduTitle}>اسسٹنٹ کوآرڈینیٹر کو جواب دیں</Text>
            </View>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <ScrollView contentContainerStyle={[styles.modalScroll, { paddingBottom: modalBottomPadding }]} keyboardShouldPersistTaps="handled">
              {selectedAssistedInquiry?.listing && (
                <View style={[styles.receivedQuestionsCard, { borderColor: 'rgba(56, 189, 248, 0.3)' }]}>
                  <Text style={[styles.receivedQuestionsHeader, { color: Colors.cyan[400] }]}>
                    Assisted Listing #{selectedAssistedInquiry.listing.listing_code}:
                  </Text>
                  <Text style={styles.receivedItemText}>
                    {[
                      selectedAssistedInquiry.listing.age ? `${selectedAssistedInquiry.listing.age} yrs` : null,
                      selectedAssistedInquiry.listing.gender,
                      selectedAssistedInquiry.listing.city,
                      selectedAssistedInquiry.listing.profession,
                    ].filter(Boolean).join(' • ')}
                  </Text>
                </View>
              )}

              {selectedAssistedInquiry?.admin_message && (
                <View style={[styles.receivedQuestionsCard, { borderColor: Colors.surface.borderStrong, backgroundColor: Colors.surface.header }]}>
                  <Text style={[styles.receivedQuestionsHeader, { color: Colors.brand.purple }]}>
                    Matchmaker Message / کوآرڈینیٹر کا پیغام:
                  </Text>
                  <Text style={[styles.receivedItemText, { color: Colors.text.primary }]}>
                    "{selectedAssistedInquiry.admin_message}"
                  </Text>
                </View>
              )}

              <View style={styles.fieldSection}>
                <View style={styles.fieldLabelRow}>
                  <Ionicons name="chatbubbles" size={16} color={Colors.cyan?.[400] || '#22d3ee'} />
                  <Text style={styles.fieldLabel}>Your Response / آپ کا جواب:</Text>
                </View>
                <TextInput
                  style={[styles.textArea, { minHeight: 120 }]}
                  multiline
                  numberOfLines={5}
                  value={assistedReplyText}
                  onChangeText={setAssistedReplyText}
                  placeholder="Type your reply to the matchmaker coordinator regarding this proposal..."
                  placeholderTextColor={Colors.slate[500]}
                  textAlignVertical="top"
                  maxLength={2000}
                />
                <Text style={{ fontSize: 11, color: Colors.slate[400], textAlign: 'right', marginTop: 4 }}>
                  {assistedReplyText.length} / 2000
                </Text>
              </View>

              <View style={{ backgroundColor: 'rgba(6, 182, 212, 0.1)', borderColor: 'rgba(6, 182, 212, 0.25)', borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 16 }}>
                <Text style={{ fontSize: 11, color: Colors.cyan[200], lineHeight: 16 }}>
                  💡 <Text style={{ fontWeight: 'bold' }}>Turn-based Communication:</Text> آپ اس وقت ایک ہی جواب جمع کروا سکتے ہیں۔ جمع کروانے کے بعد کوآرڈینیٹر کے اگلے جوابی میسج تک مزید جوابات لاک رہیں گے۔
                </Text>
              </View>

              <View style={styles.modalActionButtons}>
                <Button
                  title={submittingAssistedReply ? 'Sending...' : 'Send Reply / جواب ارسال کریں'}
                  variant="primary"
                  loading={submittingAssistedReply}
                  onPress={handleSubmitAssistedReply}
                  style={{ backgroundColor: Colors.cyan?.[600] || '#0891b2' }}
                />
                <Button
                  title="Cancel / منسوخ"
                  variant="secondary"
                  onPress={() => setAssistedReplyModalOpen(false)}
                  style={{ marginTop: 8 }}
                />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
      {/* 7. Proposal Pre/Post-Acceptance Q&A Chat Modal */}
      <ProposalChatModal
        visible={chatModalOpen}
        onClose={() => {
          setChatModalOpen(false);
          setChatProposal(null);
          fetchRequests();
        }}
        proposal={
          (chatProposal &&
            requests.find(
              (r) => String(r.request_code || r.id) === String(chatProposal.request_code || chatProposal.id)
            )) ||
          chatProposal
        }
        onMessagesUpdated={() => fetchRequests()}
        onAcceptProposal={(propItem) => handleInitiateAccept(propItem)}
        onPhotoAction={(propItem) => handleChatPhotoShortcut(propItem)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.navy[900],
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 6 : 4,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text.primary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.slate[400],
    marginTop: 2,
    marginBottom: 10,
  },
  tabPillContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.navy[950],
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.navy[800],
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
  },
  tabPillActive: {
    backgroundColor: Colors.magenta[600],
  },
  tabPillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.slate[400],
  },
  tabPillTextActive: {
    color: Colors.white,
  },
  tabCountBadge: {
    backgroundColor: Colors.surface.header,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
  },
  tabCountText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
  },
  filterChipScroll: {
    paddingTop: 8,
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: Colors.navy[800],
  },
  filterChipActive: {
    backgroundColor: 'rgba(225, 29, 116, 0.2)',
    borderColor: Colors.magenta[500],
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.slate[400],
  },
  filterChipTextActive: {
    color: Colors.magenta[300],
    fontWeight: '700',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  listContent: {
    padding: 14,
    paddingBottom: 30,
    gap: 12,
  },
  requestCard: {
    backgroundColor: Colors.navy[850],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    borderRadius: 16,
    padding: 14,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  requestHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  codeCol: {
    flex: 1,
  },
  codeColFull: {
    width: '100%',
  },
  candidateCode: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.slate[400],
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 2,
  },
  candidateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaTextClickable: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
  },
  copyPill: {
    backgroundColor: Colors.navy[900],
    padding: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.navy[700],
  },
  metaText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  subMetaText: {
    fontSize: 11,
    color: Colors.slate[400],
    marginTop: 2,
  },
  viewProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(225, 29, 116, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 116, 0.3)',
    marginTop: 10,
  },
  viewProfileBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.magenta[300],
  },
  communicationThread: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.navy[750],
    gap: 8,
  },
  threadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  threadHeaderText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.magenta[400],
    textTransform: 'uppercase',
  },
  threadItemBox: {
    backgroundColor: Colors.surface.header,
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
  },
  threadItemLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.brand.purple,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  threadItemText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: Colors.text.primary,
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  revisionNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  revisionNoticeTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.rose[400],
    marginBottom: 2,
  },
  revisionNoticeText: {
    fontSize: 11,
    color: Colors.slate[200],
    lineHeight: 16,
  },
  reviewNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    marginTop: 6,
  },
  reviewNoticeText: {
    flex: 1,
    fontSize: 11,
    color: Colors.gold[400],
    lineHeight: 16,
    fontWeight: '600',
  },
  waitingNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    marginTop: 6,
  },
  waitingNoticeText: {
    flex: 1,
    fontSize: 11,
    color: Colors.gold[400],
    lineHeight: 16,
    fontWeight: '600',
  },
  mutualTrustGate: {
    marginTop: 8,
    padding: 12,
    backgroundColor: Colors.navy[900],
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 116, 0.35)',
    gap: 6,
  },
  mutualStageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mutualStageTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  mutualStageSubtitle: {
    fontSize: 11,
    color: Colors.slate[400],
    lineHeight: 15,
  },
  mutualActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  photoSharedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.4)',
  },
  photoSharedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.cyan[300],
  },
  photoPendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  photoPendingBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.gold[400],
  },
  photoReqBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.navy[800],
    borderWidth: 1,
    borderColor: Colors.cyan[500],
  },
  photoReqBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.cyan[300],
  },
  cnicVerifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  cnicVerifiedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emerald[400],
  },
  cnicPendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: Colors.navy[750],
  },
  cnicPendingBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.slate[400],
  },
  acceptedActionWrap: {
    marginTop: 6,
  },
  unlockedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  unlockedText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emerald[400],
  },
  messageBox: {
    marginTop: 8,
    padding: 11,
    backgroundColor: Colors.surface.header,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.surface.iconBorder,
  },
  messageLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.brand.purple,
    marginBottom: 3,
    textTransform: 'uppercase',
  },
  messageText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: Colors.text.primary,
    lineHeight: 20,
  },
  coordinatorNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 8,
    padding: 10,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.2)',
  },
  coordinatorNoteTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.gold[400],
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  coordinatorNoteText: {
    fontSize: 12,
    color: Colors.slate[200],
    lineHeight: 16,
  },
  profileActionRow: {
    marginTop: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 12,
    color: Colors.slate[400],
    textAlign: 'center',
    lineHeight: 18,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.navy[900],
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 10 : 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
    backgroundColor: Colors.navy[950],
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.navy[800],
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  modalUrduTitle: {
    fontSize: 11,
    color: Colors.magenta[400],
    fontWeight: '600',
    marginTop: 1,
  },
  modalScroll: {
    padding: 16,
    paddingBottom: 40,
  },
  targetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    marginBottom: 16,
  },
  targetIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
  },
  targetSubtitle: {
    fontSize: 11,
    color: Colors.slate[400],
    marginTop: 2,
  },
  receivedQuestionsCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    marginBottom: 16,
  },
  receivedQuestionsHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.magenta[400],
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  receivedItemBox: {
    marginBottom: 8,
  },
  receivedItemLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.slate[400],
    marginBottom: 2,
  },
  receivedItemText: {
    fontSize: 12,
    color: Colors.slate[200],
    fontStyle: 'italic',
    lineHeight: 18,
    backgroundColor: Colors.navy[900],
    padding: 8,
    borderRadius: 8,
  },
  fieldSection: {
    marginBottom: 16,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  fieldUrduLabel: {
    fontSize: 11,
    color: Colors.slate[400],
    marginBottom: 6,
  },
  textArea: {
    backgroundColor: Colors.surface.card,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: Colors.surface.borderStrong,
    padding: 12,
    color: Colors.text.primary,
    fontSize: 14,
    minHeight: 70,
    lineHeight: 18,
  },
  moderationNotice: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
    marginBottom: 16,
    gap: 4,
  },
  moderationTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.gold[400],
  },
  moderationText: {
    fontSize: 11,
    color: Colors.slate[300],
    lineHeight: 16,
  },
  modalActionButtons: {
    marginTop: 8,
  },
  submitModalBtn: {
    backgroundColor: Colors.emerald[600],
  },
  contactDetailsCard: {
    backgroundColor: Colors.navy[950],
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    gap: 12,
  },
  contactHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[800],
  },
  contactTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  contactItemRow: {
    gap: 2,
  },
  contactItemLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.slate[400],
  },
  contactItemVal: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.emerald[400],
  },
  contactInstructionBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  contactInstructionText: {
    flex: 1,
    fontSize: 11,
    color: Colors.slate[200],
    lineHeight: 16,
  },
  contactLockedCard: {
    backgroundColor: Colors.navy[950],
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactLockedTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.gold[400],
    marginBottom: 6,
  },
  contactLockedDesc: {
    fontSize: 12,
    color: Colors.slate[300],
    textAlign: 'center',
    lineHeight: 18,
  },
  bankDetailsCard: {
    backgroundColor: Colors.navy[950],
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.navy[750],
    gap: 10,
    marginTop: 8,
  },
  bankDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.navy[850],
  },
  bankDetailLabel: {
    fontSize: 11,
    color: Colors.slate[400],
    fontWeight: '600',
  },
  bankDetailVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.navy[800],
    borderWidth: 1,
    borderColor: Colors.slate[600],
  },
  copyBtnCopied: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderColor: Colors.emerald[500],
  },
  copyBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.slate[200],
  },
  receiptPreviewBox: {
    height: 120,
    borderRadius: 10,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    overflow: 'hidden',
    marginTop: 6,
  },
  receiptPreviewImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  receiptSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.magenta[500],
    marginTop: 6,
  },
  receiptSelectText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.magenta[400],
  },
  photoViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.cyan[600],
    borderWidth: 1,
    borderColor: Colors.cyan[400],
    shadowColor: Colors.cyan[500],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  photoViewBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.white,
  },
  photoPayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.emerald[600],
    borderWidth: 1,
    borderColor: Colors.emerald[400],
  },
  photoPayBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.white,
  },
  photoUploadReqBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.magenta[600],
    borderWidth: 1,
    borderColor: Colors.magenta[400],
  },
  photoUploadReqBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.white,
  },
  photoShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(225, 29, 116, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 116, 0.35)',
  },
  photoShareBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.magenta[300],
  },
  photoMySharedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  photoMySharedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emerald[400],
  },
  viewerScroll: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  securityWarningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  securityWarningTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.cyan[300],
    marginBottom: 2,
  },
  securityWarningText: {
    fontSize: 11,
    color: Colors.slate[300],
    lineHeight: 16,
  },
  photoViewerContainer: {
    position: 'relative',
    width: '100%',
    height: 380,
    borderRadius: 16,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 1,
  },
  viewerImageSharp: {
    opacity: 1,
  },
  viewerImageBlur: {
    opacity: 0.15,
  },
  watermarkOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 40,
    elevation: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermarkRotatedContainer: {
    width: 700,
    height: 700,
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-25deg' }],
    gap: 20,
  },
  watermarkRowText: {
    width: 700,
    textAlign: 'center',
    fontSize: 12.5,
    fontWeight: '900',
    color: 'rgba(255, 255, 255, 0.70)',
    textShadowColor: 'rgba(0, 0, 0, 0.95)',
    textShadowOffset: { width: 1.5, height: 1.5 },
    textShadowRadius: 3,
    letterSpacing: 2,
  },
  watermarkTopStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 30,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 158, 11, 0.4)',
    zIndex: 50,
    elevation: 25,
  },
  watermarkTopText: {
    color: '#fbbf24',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  watermarkBottomStrip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 32,
    backgroundColor: 'rgba(15, 23, 42, 0.94)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 189, 248, 0.4)',
    zIndex: 50,
    elevation: 25,
  },
  watermarkBottomText: {
    color: Colors.cyan[300],
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  coverOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 60,
    elevation: 30,
    backgroundColor: 'rgba(10, 15, 30, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  coverIconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    borderWidth: 2,
    borderColor: Colors.cyan[400],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  coverTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text.primary,
    textAlign: 'center',
  },
  coverSubtitle: {
    fontSize: 11,
    color: Colors.cyan[200],
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 260,
  },
  activeViewingPill: {
    position: 'absolute',
    top: 36,
    zIndex: 70,
    elevation: 35,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: 'rgba(10, 15, 30, 0.88)',
    borderWidth: 1,
    borderColor: Colors.cyan[400],
  },
  activeViewingPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.cyan[300],
  },
  holdButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: Colors.cyan[600],
    borderWidth: 2,
    borderColor: Colors.cyan[400],
    shadowColor: Colors.cyan[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 6,
    marginTop: 4,
  },
  holdButtonActive: {
    backgroundColor: Colors.emerald[600],
    borderColor: Colors.emerald[400],
    shadowColor: Colors.emerald[500],
  },
  holdButtonTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
  },
  holdButtonSubtitle: {
    fontSize: 11,
    color: Colors.slate[200],
    marginTop: 2,
  },
  photoRejectionAlertBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.35)',
    marginBottom: 8,
  },
  photoRejectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.rose[400],
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  photoRejectionText: {
    fontSize: 12,
    color: Colors.slate[200],
    fontStyle: 'italic',
    lineHeight: 16,
    marginBottom: 8,
  },
  photoReuploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.rose[600],
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  photoReuploadBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.white,
  },
  assistedThreadBox: {
    backgroundColor: Colors.surface.header,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.surface.border,
    gap: 8,
    marginTop: 8,
  },
  assistedThreadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  assistedThreadTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.cyan[300],
    letterSpacing: 0.5,
  },
  assistedMsgBubble: {
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  assistedAdminBubble: {
    backgroundColor: 'rgba(88, 28, 135, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(168, 85, 247, 0.3)',
  },
  assistedUserBubble: {
    backgroundColor: 'rgba(6, 78, 59, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    marginLeft: 12,
  },
  assistedMsgSenderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  assistedAdminSender: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.brand.purple,
  },
  assistedUserSender: {
    fontSize: 10.5,
    fontWeight: '800',
    color: Colors.emerald[700],
  },
  assistedMsgTime: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  assistedMsgText: {
    fontSize: 13,
    color: Colors.text.primary,
    lineHeight: 19,
  },
  assistedAwaitingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flex: 1,
  },
  assistedAwaitingText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7A5600',
    flex: 1,
    lineHeight: 16,
  },
  creditUnlockCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 14,
    padding: 16,
  },
  creditUnlockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  creditUnlockIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creditUnlockTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  creditUnlockBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emerald[300],
    marginTop: 2,
  },
  creditUnlockDesc: {
    fontSize: 12,
    color: Colors.slate[200],
    lineHeight: 18,
  },
  creditAltPayLink: {
    fontSize: 11.5,
    color: Colors.slate[400],
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
  creditBackLink: {
    fontSize: 12,
    color: Colors.emerald[400],
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  chatInboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.navy[850],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    marginBottom: 9,
  },
  chatInboxRowUnread: {
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    borderColor: 'rgba(6, 182, 212, 0.35)',
  },
  chatInboxUnreadDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: Colors.rose[500],
    borderWidth: 2,
    borderColor: Colors.navy[850],
  },
  chatInboxTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  chatInboxTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.text.primary,
    flexShrink: 1,
  },
  chatStatusChip: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  chatStatusAccepted: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  chatStatusPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.14)',
    borderColor: 'rgba(245, 158, 11, 0.35)',
  },
  chatStatusChipText: {
    fontSize: 9,
    fontWeight: '800',
  },
  chatInboxTime: {
    fontSize: 10.5,
    color: Colors.slate[500],
    fontWeight: '600',
  },
  chatInboxMeta: {
    fontSize: 11,
    color: Colors.slate[400],
    marginTop: 2,
  },
  chatInboxBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  chatInboxPreview: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: Colors.text.body,
  },
  chatInboxPreviewUnread: {
    color: Colors.text.primary,
    fontWeight: '700',
  },
  chatUnreadBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: Colors.rose[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatUnreadBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.white,
  },
  chatQuotaPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: Colors.navy[950],
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  chatQuotaPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.cyan[300],
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  accordionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  accordionCodeText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.brand.purpleDark,
    letterSpacing: 0.3,
  },
  accordionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  accordionMetaText: {
    fontSize: 11.5,
    color: Colors.slate[400],
    fontWeight: '500',
  },
  accordionUnlockedPill: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 9,
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  accordionUnlockedText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: Colors.emerald[300],
  },
  accordionChevronWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.navy[900],
    borderWidth: 1,
    borderColor: Colors.navy[750],
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionChevronWrapActive: {
    backgroundColor: 'rgba(225, 29, 116, 0.16)',
    borderColor: 'rgba(225, 29, 116, 0.45)',
  },
  accordionBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.navy[750],
  },
});
