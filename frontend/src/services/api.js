import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

class ApiClient {
  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle common errors
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.clearToken();
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  setToken(token) {
    localStorage.setItem('token', token);
  }

  getToken() {
    return localStorage.getItem('token');
  }

  clearToken() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  // Authentication methods
  async login(credentials) {
    const response = await this.client.post('/auth/login', credentials);
    return response.data;
  }

  async register(userData) {
    const response = await this.client.post('/auth/register', userData);
    return response.data;
  }

  async getProfile() {
    const response = await this.client.get('/auth/profile');
    return response.data;
  }

  async updateProfile(profileData) {
    const response = await this.client.put('/auth/profile', profileData);
    return response.data;
  }

  async changePassword(passwordData) {
    const response = await this.client.post('/auth/change-password', passwordData);
    return response.data;
  }

  async logout() {
    const response = await this.client.post('/auth/logout');
    this.clearToken();
    return response.data;
  }

  // Health check
  async healthCheck() {
    const response = await this.client.get('/health');
    return response.data;
  }

  // Attendance methods
  async checkIn() {
    const response = await this.client.post('/attendance/check-in');
    return response.data;
  }

  async checkOut() {
    const response = await this.client.post('/attendance/check-out');
    return response.data;
  }

  async getTodayAttendance() {
    const response = await this.client.get('/attendance/today');
    return response.data;
  }

  async getMyAttendance(page = 1, limit = 30) {
    const response = await this.client.get('/attendance/my-attendance', {
      params: { page, limit }
    });
    return response.data;
  }

  async getAttendanceStats(startDate = null, endDate = null) {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    const response = await this.client.get('/attendance/my-stats', { params });
    return response.data;
  }

  async getAttendanceByDateRange(startDate, endDate) {
    const response = await this.client.get('/attendance/date-range', {
      params: { startDate, endDate }
    });
    return response.data;
  }

  async updateAttendanceNotes(attendanceId, notes) {
    const response = await this.client.put(`/attendance/notes/${attendanceId}`, { notes });
    return response.data;
  }

  async getAttendanceSummary(year, month) {
    const response = await this.client.get('/attendance/summary', {
      params: { year, month }
    });
    return response.data;
  }

  // Manager methods
  async getTeamAttendance(date = null) {
    const params = {};
    if (date) params.date = date;

    const response = await this.client.get('/attendance/team', { params });
    return response.data;
  }

  // Leave management methods
  async applyLeave(leaveData) {
    const response = await this.client.post('/leaves/apply', leaveData);
    return response.data;
  }

  async getMyLeaves(page = 1, limit = 20) {
    const response = await this.client.get('/leaves/my-leaves', {
      params: { page, limit }
    });
    return response.data;
  }

  async getLeaveById(id) {
    const response = await this.client.get(`/leaves/${id}`);
    return response.data;
  }

  async getLeaveStats(year = null) {
    const params = {};
    if (year) params.year = year;

    const response = await this.client.get('/leaves/stats', { params });
    return response.data;
  }

  async cancelLeave(id) {
    const response = await this.client.put(`/leaves/${id}/cancel`);
    return response.data;
  }

  async getTeamLeaves(status = 'all', page = 1, limit = 50) {
    const response = await this.client.get('/leaves/team', {
      params: { status, page, limit }
    });
    return response.data;
  }

  async updateLeaveStatus(id, status, managerComments = '') {
    const response = await this.client.put(`/leaves/${id}/status`, {
      status,
      managerComments
    });
    return response.data;
  }

  async getTeamLeaveCalendar(startDate = null, endDate = null) {
    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    const response = await this.client.get('/leaves/team/calendar', { params });
    return response.data;
  }

  // HR Document management methods
  async getHRTemplates(isActive = true) {
    const response = await this.client.get('/hr-documents/templates', {
      params: { isActive }
    });
    return response.data;
  }

  async getHRTemplateById(id) {
    const response = await this.client.get(`/hr-documents/templates/${id}`);
    return response.data;
  }

  async createHRTemplate(templateData) {
    const response = await this.client.post('/hr-documents/templates', templateData);
    return response.data;
  }

  async updateHRTemplate(id, templateData) {
    const response = await this.client.put(`/hr-documents/templates/${id}`, templateData);
    return response.data;
  }

  async deleteHRTemplate(id) {
    const response = await this.client.delete(`/hr-documents/templates/${id}`);
    return response.data;
  }

  async requestHRDocument(requestData) {
    const response = await this.client.post('/hr-documents/requests', requestData);
    return response.data;
  }

  async getMyHRRequests(page = 1, limit = 20) {
    const response = await this.client.get('/hr-documents/requests/my-requests', {
      params: { page, limit }
    });
    return response.data;
  }

  async getHRRequestById(id) {
    const response = await this.client.get(`/hr-documents/requests/${id}`);
    return response.data;
  }

  async cancelHRRequest(id) {
    const response = await this.client.put(`/hr-documents/requests/${id}/cancel`);
    return response.data;
  }

  async getTeamHRRequests(status = 'all', page = 1, limit = 50) {
    const response = await this.client.get('/hr-documents/requests/team', {
      params: { status, page, limit }
    });
    return response.data;
  }

  async updateHRRequestStatus(id, status, managerComments = '') {
    const response = await this.client.put(`/hr-documents/requests/${id}/status`, {
      status,
      managerComments
    });
    return response.data;
  }

  async downloadHRDocument(id) {
    const response = await this.client.get(`/hr-documents/requests/${id}/download`, {
      responseType: 'blob'
    });
    return response;
  }

  async getHRRequestStats() {
    const response = await this.client.get('/hr-documents/requests/stats');
    return response.data;
  }

  // Reports methods
  async getMyAttendanceReport(startDate, endDate, status = 'all') {
    const response = await this.client.get('/reports/my-attendance', {
      params: { startDate, endDate, status }
    });
    return response.data;
  }

  async getTeamAttendanceReport(startDate, endDate, filters = {}) {
    const params = { startDate, endDate, ...filters };
    const response = await this.client.get('/reports/team-attendance', { params });
    return response.data;
  }

  async getDepartments() {
    const response = await this.client.get('/reports/departments');
    return response.data;
  }

  async getTeamMembers() {
    const response = await this.client.get('/reports/team-members');
    return response.data;
  }

  async getAttendanceTrends(startDate, endDate, groupBy = 'week') {
    const response = await this.client.get('/reports/trends', {
      params: { startDate, endDate, groupBy }
    });
    return response.data;
  }

  async exportAttendanceReportPDF(params) {
    const response = await this.client.get('/reports/export/pdf', {
      params,
      responseType: 'blob'
    });
    return response;
  }

  async exportAttendanceReportExcel(params) {
    const response = await this.client.get('/reports/export/excel', {
      params,
      responseType: 'blob'
    });
    return response;
  }

  // Profile methods - Using auth endpoint for consistency
  async updateUserProfile(profileData) {
    // Delegate to the main updateProfile method to avoid duplication
    return this.updateProfile(profileData);
  }

  async uploadProfilePhoto(file) {
    const formData = new FormData();
    formData.append('profilePhoto', file);

    const response = await this.client.post('/profile/photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  // Documents methods
  async getUserDocuments() {
    const response = await this.client.get('/documents');
    return response.data;
  }

  async uploadDocument(file, documentType, description) {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('documentType', documentType);
    if (description) {
      formData.append('description', description);
    }

    const response = await this.client.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  }

  async getDocument(documentId) {
    const response = await this.client.get(`/documents/${documentId}`);
    return response.data;
  }

  async downloadDocument(documentId) {
    const response = await this.client.get(`/documents/${documentId}/download`, {
      responseType: 'blob',
    });
    return response;
  }

  async deleteDocument(documentId) {
    const response = await this.client.delete(`/documents/${documentId}`);
    return response.data;
  }

  // User management methods (admin only)
  async getAllUsers() {
    const response = await this.client.get('/users');
    return response.data;
  }

  async updateUserManager(userId, managerId) {
    const response = await this.client.put(`/users/${userId}/manager`, { managerId });
    return response.data;
  }
}

const apiClient = new ApiClient();

// Export unified service objects - cleaned up duplicates
export const authService = {
  login: (credentials) => apiClient.login(credentials),
  register: (userData) => apiClient.register(userData),
  getProfile: () => apiClient.getProfile(),
  updateProfile: (profileData) => apiClient.updateProfile(profileData),
  changePassword: (passwordData) => apiClient.changePassword(passwordData),
  logout: () => apiClient.logout(),
};

export const profileService = {
  // Using auth service methods to avoid duplication
  getProfile: () => authService.getProfile(),
  updateProfile: (profileData) => authService.updateProfile(profileData),
  uploadProfilePhoto: (file) => apiClient.uploadProfilePhoto(file),
};

export const documentsService = {
  getUserDocuments: () => apiClient.getUserDocuments(),
  uploadDocument: (file, documentType, description) => apiClient.uploadDocument(file, documentType, description),
  getDocument: (documentId) => apiClient.getDocument(documentId),
  downloadDocument: (documentId) => apiClient.downloadDocument(documentId),
  deleteDocument: (documentId) => apiClient.deleteDocument(documentId),
};

export const attendanceService = {
  checkIn: () => apiClient.checkIn(),
  checkOut: () => apiClient.checkOut(),
  getTodayAttendance: () => apiClient.getTodayAttendance(),
  getMyAttendance: (page, limit) => apiClient.getMyAttendance(page, limit),
  getAttendanceStats: (startDate, endDate) => apiClient.getAttendanceStats(startDate, endDate),
  getAttendanceByDateRange: (startDate, endDate) => apiClient.getAttendanceByDateRange(startDate, endDate),
  updateAttendanceNotes: (attendanceId, notes) => apiClient.updateAttendanceNotes(attendanceId, notes),
  getAttendanceSummary: (year, month) => apiClient.getAttendanceSummary(year, month),
  getTeamAttendance: (date) => apiClient.getTeamAttendance(date),
};

export const reportsService = {
  getMyAttendanceReport: (startDate, endDate, status) => apiClient.getMyAttendanceReport(startDate, endDate, status),
  getTeamAttendanceReport: (startDate, endDate, filters) => apiClient.getTeamAttendanceReport(startDate, endDate, filters),
  getDepartments: () => apiClient.getDepartments(),
  getTeamMembers: () => apiClient.getTeamMembers(),
  getAttendanceTrends: (startDate, endDate, groupBy) => apiClient.getAttendanceTrends(startDate, endDate, groupBy),
  exportAttendanceReportPDF: (params) => apiClient.exportAttendanceReportPDF(params),
  exportAttendanceReportExcel: (params) => apiClient.exportAttendanceReportExcel(params),
};

export const leaveService = {
  applyLeave: (leaveData) => apiClient.applyLeave(leaveData),
  getMyLeaves: (page, limit) => apiClient.getMyLeaves(page, limit),
  getLeaveById: (id) => apiClient.getLeaveById(id),
  getLeaveStats: (year) => apiClient.getLeaveStats(year),
  cancelLeave: (id) => apiClient.cancelLeave(id),
  getTeamLeaves: (status, page, limit) => apiClient.getTeamLeaves(status, page, limit),
  updateLeaveStatus: (id, status, managerComments) => apiClient.updateLeaveStatus(id, status, managerComments),
  getTeamLeaveCalendar: (startDate, endDate) => apiClient.getTeamLeaveCalendar(startDate, endDate),
};

export const hrDocumentService = {
  getHRTemplates: (isActive) => apiClient.getHRTemplates(isActive),
  getHRTemplateById: (id) => apiClient.getHRTemplateById(id),
  createHRTemplate: (templateData) => apiClient.createHRTemplate(templateData),
  updateHRTemplate: (id, templateData) => apiClient.updateHRTemplate(id, templateData),
  deleteHRTemplate: (id) => apiClient.deleteHRTemplate(id),
  requestHRDocument: (requestData) => apiClient.requestHRDocument(requestData),
  getMyHRRequests: (page, limit) => apiClient.getMyHRRequests(page, limit),
  getHRRequestById: (id) => apiClient.getHRRequestById(id),
  cancelHRRequest: (id) => apiClient.cancelHRRequest(id),
  getTeamHRRequests: (status, page, limit) => apiClient.getTeamHRRequests(status, page, limit),
  updateHRRequestStatus: (id, status, managerComments) => apiClient.updateHRRequestStatus(id, status, managerComments),
  downloadHRDocument: (id) => apiClient.downloadHRDocument(id),
  getHRRequestStats: () => apiClient.getHRRequestStats(),
};

// Health check service
export const healthService = {
  check: () => apiClient.healthCheck(),
};

// User management service (admin only)
export const userService = {
  getAllUsers: () => apiClient.getAllUsers(),
  updateUserManager: (userId, managerId) => apiClient.updateUserManager(userId, managerId),
};

export default apiClient;