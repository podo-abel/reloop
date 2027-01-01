// The admin pages are in English only, so their labels are kept here.

export const listingStatusLabels: Record<string, string> = {
  draft: 'Draft',
  pending_review: 'Waiting for review',
  approved: 'Live',
  changes_requested: 'Changes requested',
  rejected: 'Rejected',
  sold: 'Sold',
  taken_down: 'Taken down by seller',
  removed: 'Removed by staff',
}

// "processing" is left out, because no order uses it yet.
export const orderStatusLabels: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  completed: 'Received',
  cancelled: 'Cancelled',
}

export const decisionLabels: Record<string, string> = {
  approved: 'Approved',
  rejected: 'Rejected',
  changes_requested: 'Changes requested',
  removed: 'Removed',
}
