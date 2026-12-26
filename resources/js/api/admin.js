import api from './client';

export const adminApi = {
  // Metrics
  getMetrics: () => api.get('/admin/metrics').then(r => r.data.data),

  // Users
  getUsers: (params) => api.get('/admin/users', { params }).then(r => r.data.data),
  getUser: (id) => api.get(`/admin/users/${id}`).then(r => r.data.data),
  suspendUser: (id) => api.post(`/admin/users/${id}/suspend`).then(r => r.data),
  activateUser: (id) => api.post(`/admin/users/${id}/activate`).then(r => r.data),
  updateUserRole: (id, role) => api.post(`/admin/users/${id}/role`, { role }).then(r => r.data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`).then(r => r.data),

  // Profiles
  getProfiles: (params) => api.get('/admin/profiles', { params }).then(r => r.data.data),
  getProfile: (id) => api.get(`/admin/profiles/${id}`).then(r => r.data.data),
  updateProfileStatus: (id, status) => api.post(`/admin/profiles/${id}/status`, { profile_status: status }).then(r => r.data),
  updateAboutApproval: (id, approved, about = undefined) =>
    api.post(`/admin/profiles/${id}/about-approval`, about !== undefined ? { approved, about } : { approved }).then(r => r.data),
  updateFamilyBackgroundApproval: (id, approved, family_background = undefined) =>
    api.post(
      `/admin/profiles/${id}/family-background-approval`,
      family_background !== undefined ? { approved, family_background } : { approved }
    ).then(r => r.data),
  updateProfileGender: (id, gender) => api.post(`/admin/profiles/${id}/gender`, { gender }).then(r => r.data),
  updateProfileField: (id, field, value) => api.post(`/admin/profiles/${id}/field`, { field, value }).then(r => r.data),
  deleteProfile: (id) => api.delete(`/admin/profiles/${id}`).then(r => r.data),

  // Requests & Proposals
  getRequests: (params) => api.get('/admin/requests', { params }).then(r => r.data.data),
  approveProposal: (id) => api.post(`/admin/requests/${id}/approve`).then(r => r.data),
  rejectProposal: (id, admin_notes) => api.post(`/admin/requests/${id}/reject`, { admin_notes }).then(r => r.data),
  requestRevision: (id, admin_notes) => api.post(`/admin/requests/${id}/request-revision`, { admin_notes }).then(r => r.data),
  approvePhoto: (id, watermarkLevel = 'medium', side = null, watermarkText = null) => 
    api.post(`/admin/requests/${id}/approve-photo`, { watermark_level: watermarkLevel, side, watermark_text: watermarkText }).then(r => r.data),
  rejectPhoto: (id, reason, side = null) => 
    api.post(`/admin/requests/${id}/reject-photo`, { reason, side }).then(r => r.data),
  getCandidatePhotoBlob: (id, side = null) => api.get(`/admin/requests/${id}/view-photo`, {
    params: side ? { side } : {},
    responseType: 'blob',
  }).then(r => r.data),
  cancelRequest: (id) => api.post(`/admin/requests/${id}/cancel`).then(r => r.data),

  // Payments & Unlocks
  getPayments: (params) => api.get('/admin/payments', { params }).then(r => r.data.data),
  approvePayment: (id) => api.post(`/admin/payments/${id}/approve`).then(r => r.data),
  rejectPayment: (id, reason) => api.post(`/admin/payments/${id}/reject`, { reason }).then(r => r.data),
  getPaymentReceiptBlob: (id) => api.get(`/admin/payments/${id}/receipt`, {
    responseType: 'blob',
  }),
  deletePaymentReceipt: (id) => api.delete(`/admin/payments/${id}/receipt`).then(r => r.data),
  getUnlocks: (params) => api.get('/admin/unlocks', { params }).then(r => r.data.data),

  // Verifications
  getVerifications: (params) => api.get('/admin/verifications', { params }).then(r => r.data.data),
  getVerification: (id) => api.get(`/admin/verifications/${id}`).then(r => r.data.data),
  approveVerification: (id, payload = {}) => api.post(`/admin/verifications/${id}/approve`, payload).then(r => r.data),
  rejectVerification: (id, reason) => api.post(`/admin/verifications/${id}/reject`, { reason }).then(r => r.data),
  updateVerificationHolderType: (id, payload) => api.post(`/admin/verifications/${id}/holder-type`, payload).then(r => r.data),
  deleteVerification: (id) => api.delete(`/admin/verifications/${id}`).then(r => r.data),
  getDocumentUrl: (id, side = 'front') => `/api/admin/verifications/${id}/document/${side}`,
  getDocumentBlob: (id, side = 'front') => api.get(`/admin/verifications/${id}/document/${side}`, {
    responseType: 'blob',
  }),
  purgeDocuments: (days = 30) => api.post('/admin/verifications/purge', { days }).then(r => r.data),

  // Assisted Matchmaking
  createAssistedProfile: (data) => api.post('/admin/assisted/create-profile', data).then(r => r.data.data),
  getAssistedProfiles: (params) => api.get('/admin/assisted/profiles', { params }).then(r => r.data.data),
  getAssistedProfile: (id) => api.get(`/admin/assisted/profiles/${id}`).then(r => r.data.data),
  updateAssistedProfile: (id, data) => api.put(`/admin/assisted/profiles/${id}`, data).then(r => r.data.data),
  resendConfirmation: (id) => api.post(`/admin/assisted/profiles/${id}/resend-confirmation`).then(r => r.data),
  searchMatches: (id, params) => api.post(`/admin/assisted/profiles/${id}/search-matches`, params).then(r => r.data.data),
  sendProposal: (id, data) => api.post(`/admin/assisted/profiles/${id}/send-proposal`, data).then(r => r.data),
  listProposals: (id) => api.get(`/admin/assisted/profiles/${id}/proposals`).then(r => r.data.data),

  // Matchmaker Engine
  getMatchmakerCandidates: (params) => api.get('/admin/matchmaker/candidates', { params }).then(r => r.data.data),
  findMatchmakerMatches: (data) => api.post('/admin/matchmaker/matches', data).then(r => r.data.data),
  excludeMatch: (data) => api.post('/admin/matchmaker/exclude', data).then(r => r.data),

  // Communications
  sendCommunicationEmail: (formData) => api.post('/admin/communications/send-email', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data),
  logContact: (data) => api.post('/admin/communications/log-contact', data).then(r => r.data),

  // Database Backups
  getBackupInfo: () => api.get('/admin/backup/info').then(r => r.data.data),
  createBackup: (params = {}) => api.post('/admin/backup/create', params).then(r => r.data.data),
  downloadBackupBlob: (filename) => api.get(`/admin/backup/download/${filename}`, {
    responseType: 'blob',
  }),
  deleteBackup: (filename) => api.delete(`/admin/backup/${filename}`).then(r => r.data),

  // Candidate Verification Links
  generateVerificationLink: (data) => api.post('/admin/verification-links/generate', data).then(r => r.data.data),
  directUploadVerificationDoc: (formData) => api.post('/admin/verification-links/direct-upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data.data),
  getVerificationLinks: (params) => api.get('/admin/verification-links', { params }).then(r => r.data.data),
  approveVerificationLink: (id, payload = {}) => api.post(`/admin/verification-links/${id}/approve`, typeof payload === 'string' ? { notes: payload } : payload).then(r => r.data),
  rejectVerificationLink: (id, reason) => api.post(`/admin/verification-links/${id}/reject`, { reason }).then(r => r.data),

  // Unlock Credits & CNIC Registry
  getCreditSettings: () => api.get('/admin/credits/settings').then(r => r.data.data),
  updateCreditSettings: (data) => api.put('/admin/credits/settings', data).then(r => r.data),
  bulkGrantCredits: (data) => api.post('/admin/credits/bulk-grant', data).then(r => r.data),
  getCnicRecords: (params) => api.get('/admin/cnic-records', { params }).then(r => r.data.data),
  saveUserCnic: (userId, data) => api.post(`/admin/users/${userId}/cnic`, data).then(r => r.data),
  adjustUserCredits: (userId, data) => api.post(`/admin/users/${userId}/credits`, data).then(r => r.data),
  getVerificationLinkDocBlob: (id, side = 'front') => api.get(`/admin/verification-links/${id}/document/${side}`, {
    responseType: 'blob',
  }),
  deleteVerificationLink: (id) => api.delete(`/admin/verification-links/${id}`).then(r => r.data),

  // Candidate Profile Direct Inquiries
  getInquiries: (params) => api.get('/admin/inquiries', { params }).then(r => r.data.data),
  updateInquiryStatus: (id, status) => api.post(`/admin/inquiries/${id}/status`, { status }).then(r => r.data),
  updateInquiryNotes: (id, admin_notes) => api.post(`/admin/inquiries/${id}/notes`, { admin_notes }).then(r => r.data),
  deleteInquiry: (id) => api.delete(`/admin/inquiries/${id}`).then(r => r.data),

  // Announcements & In-App Broadcasts
  getAnnouncements: (params) => api.get('/admin/announcements', { params }).then(r => r.data),
  broadcastAnnouncement: (data) => api.post('/admin/announcements', data).then(r => r.data),
  deleteAnnouncement: (id) => api.delete(`/admin/announcements/${id}`).then(r => r.data),

  // Direct Mobile Push Notifications
  searchPushCandidates: (query) => api.post('/admin/push-notifications/search-candidate', { query }).then(r => r.data),
  sendPushNotification: (data) => api.post('/admin/push-notifications/send', data).then(r => r.data),
  getPushBroadcastStats: () => api.get('/admin/push-notifications/broadcast-stats').then(r => r.data),
  broadcastPushNotification: (data) => api.post('/admin/push-notifications/broadcast', data).then(r => r.data),
  getPushNotificationLogs: (params) => api.get('/admin/push-notifications/logs', { params }).then(r => r.data),

  // Proposal Q&A Messages Moderation
  getProposalMessages: (params) => api.get('/admin/proposal-messages', { params }).then(r => r.data.data),
  updateProposalMessageSettings: (moderation_mode) => api.post('/admin/proposal-messages/settings', { moderation_mode }).then(r => r.data),
  approveProposalMessage: (id, message = undefined) => api.post(`/admin/proposal-messages/${id}/approve`, message ? { message } : {}).then(r => r.data),
  rejectProposalMessage: (id, reason = '') => api.post(`/admin/proposal-messages/${id}/reject`, { reason }).then(r => r.data),
  deleteProposalMessage: (id) => api.delete(`/admin/proposal-messages/${id}`).then(r => r.data),
  purgeOldProposalMessages: (days = 60) => api.post('/admin/proposal-messages/purge-old', { days }).then(r => r.data),
};
