/**
 * Leave Type Mapper
 *
 * Maps between two naming conventions used in the database:
 * - leave_requests table uses: sick_leave, casual_leave, earned_leave, etc.
 * - leave_balances table uses: sick, casual, annual, etc.
 */

const LEAVE_TYPE_MAP = {
  // API/Route format -> Database balance format
  'sick_leave': 'sick',
  'casual_leave': 'casual',
  'earned_leave': 'annual',
  'maternity_leave': 'maternity',
  'paternity_leave': 'paternity',
  'unpaid_leave': 'unpaid',
  // Emergency leave doesn't have balance tracking
  'emergency_leave': null
};

const REVERSE_LEAVE_TYPE_MAP = {
  // Database balance format -> API/Route format
  'sick': 'sick_leave',
  'casual': 'casual_leave',
  'annual': 'earned_leave',
  'maternity': 'maternity_leave',
  'paternity': 'paternity_leave',
  'unpaid': 'unpaid_leave'
};

/**
 * Convert leave type from API format to database balance format
 * @param {string} apiType - Leave type from API (e.g., 'sick_leave')
 * @returns {string|null} - Leave type for database balance (e.g., 'sick'), or null if no balance tracking
 */
function toBalanceType(apiType) {
  return LEAVE_TYPE_MAP.hasOwnProperty(apiType) ? LEAVE_TYPE_MAP[apiType] : apiType;
}

/**
 * Convert leave type from database balance format to API format
 * @param {string} balanceType - Leave type from database balance (e.g., 'sick')
 * @returns {string} - Leave type for API (e.g., 'sick_leave')
 */
function toApiType(balanceType) {
  return REVERSE_LEAVE_TYPE_MAP[balanceType] || balanceType;
}

/**
 * Get all valid API leave types
 * @returns {Array<string>} - Array of valid leave types
 */
function getValidApiTypes() {
  return Object.keys(LEAVE_TYPE_MAP);
}

/**
 * Get all valid balance leave types
 * @returns {Array<string>} - Array of valid balance types
 */
function getValidBalanceTypes() {
  return Object.keys(REVERSE_LEAVE_TYPE_MAP);
}

module.exports = {
  toBalanceType,
  toApiType,
  getValidApiTypes,
  getValidBalanceTypes,
  LEAVE_TYPE_MAP,
  REVERSE_LEAVE_TYPE_MAP
};
