// backend/utils/permissions.js
export const AVAILABLE_PAGES = [
    { key: 'dashboard', label: 'Dashboard', icon: 'FaTachometerAlt', group: 'Main' },
    { key: 'agents', label: 'Agents', icon: 'FaUserTie', group: 'Management' },
    { key: 'applications', label: 'Applications', icon: 'FaFileAlt', group: 'Management' },
    { key: 'payments', label: 'Payments', icon: 'FaMoneyBillWave', group: 'Management' },
    { key: 'universities', label: 'Universities', icon: 'FaUniversity', group: 'Management' },
    { key: 'programs', label: 'Programs', icon: 'FaGraduationCap', group: 'Management' },
    { key: 'certificate-settings', label: 'Certificate Settings', icon: 'FaCertificate', group: 'Certificates' },
    { key: 'renewals', label: 'Renewal Requests', icon: 'FaClock', group: 'Certificates' },
    { key: 'contact-settings', label: 'Contact Settings', icon: 'FaAddressBook', group: 'Settings' },
    { key: 'profile', label: 'Profile', icon: 'FaUser', group: 'Account' }
];

export const isValidPermission = (perm) => {
    return AVAILABLE_PAGES.some(p => p.key === perm);
};