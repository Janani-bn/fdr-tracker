const colors = {
  submitted: 'bg-blue-100 text-blue-800',
  under_review: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800',
  refund_initiated: 'bg-purple-100 text-purple-800',
  refunded: 'bg-gray-100 text-gray-800',
  rejected: 'bg-red-100 text-red-800',
};

const labels = {
  submitted: 'Submitted',
  under_review: 'Under Review',
  approved: 'Approved',
  refund_initiated: 'Refund Initiated',
  refunded: 'Refunded',
  rejected: 'Rejected',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${colors[status] || 'bg-gray-100 text-gray-800'}`}>
      {labels[status] || status}
    </span>
  );
}
