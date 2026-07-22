export const formatDate = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  const options = { day: '2-digit', month: 'short', year: 'numeric' };
  return date.toLocaleDateString('en-GB', options).replace(/ /g, ' '); // Format: DD MMM YYYY
};

export const formatNumber = (n, decimals = 2) => {
  if (n === null || n === undefined || isNaN(n)) return '0.00';
  return Number(n).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export const monthDays = (year, month) => {
  const daysInMonth = new Date(year, month, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) => i + 1);
};

export const currentMonth = () => {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
};

export const getMonthName = (monthNum) => {
  const date = new Date(2000, monthNum - 1, 1);
  return date.toLocaleString('default', { month: 'long' });
};

export const calculateBalance = (opening, totalInward, totalIssued) => {
  return (Number(opening) || 0) + (Number(totalInward) || 0) - (Number(totalIssued) || 0);
};

export const calculateAvailableJobs = (balance, reqPerJob) => {
  if (!reqPerJob || reqPerJob <= 0) return 0;
  return Math.floor((Number(balance) || 0) / Number(reqPerJob));
};

export const groupBy = (arr, key) => {
  return arr.reduce((acc, item) => {
    const val = item[key];
    acc[val] = acc[val] || [];
    acc[val].push(item);
    return acc;
  }, {});
};

export const sortBy = (arr, key, dir = 'asc') => {
  return [...arr].sort((a, b) => {
    if (a[key] < b[key]) return dir === 'asc' ? -1 : 1;
    if (a[key] > b[key]) return dir === 'asc' ? 1 : -1;
    return 0;
  });
};
