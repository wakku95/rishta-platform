import apiClient from './client';

export const safetyApi = {
  /**
   * Submit an in-app safety report or user feedback.
   * Fully compliant with Google Play Child Safety Standards (CSAE / CSAM prevention).
   */
  submitReport: (data) => apiClient.post('/safety/report', data),
};
