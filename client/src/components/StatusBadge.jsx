const config = {
  submitted: { bg: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500', label: 'Submitted' },
  under_review: { bg: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', label: 'Under Review' },
  approved: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', label: 'Approved' },
  refund_initiated: { bg: 'bg-violet-50 text-violet-700 border-violet-200', dot: 'bg-violet-500', label: 'Refund Initiated' },
  refunded: { bg: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500', label: 'Refunded' },
  rejected: { bg: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500', label: 'Rejected' },
};

export default function StatusBadge({ status }) {
  const c = config[status] || { bg: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-500', label: status };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${c.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}
