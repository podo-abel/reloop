import WideTable from './WideTable'
import type { ActivityEntry } from '../types'

// Colors by kind of activity: sign-ins and reports are neutral, account changes are gold,
// moderation is green, and failed sign-ins, suspensions and take-downs are red.
const redActions = ['auth.login_failed', 'auth.login_blocked', 'user.suspended', 'listing.removed', 'report.listing_removed']

function badgeClass(entry: ActivityEntry): string {
  if (redActions.includes(entry.action)) {
    return 'text-error border-error/40'
  }

  if (entry.group === 'listing') {
    return 'text-primary-container border-primary-container/40'
  }

  if (entry.group === 'user') {
    return 'text-secondary border-secondary/40'
  }

  return 'text-on-surface-variant border-surface-variant'
}

function formatTime(value: string): string {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function ActivityList({ entries, showIp = false }: { entries: ActivityEntry[]; showIp?: boolean }) {
  if (entries.length === 0) {
    return (
      <div className="bg-surface-container-lowest border border-surface-variant rounded p-space-xl text-center">
        <p className="font-body-md text-body-md text-on-surface-variant">No activity matches these filters.</p>
      </div>
    )
  }

  return (
    <div className="bg-surface-container-lowest border border-surface-variant rounded overflow-hidden">
      <WideTable>
        <table className="w-full min-w-[720px] text-left">
          <thead className="border-b border-surface-variant">
            <tr className="font-label-caps text-label-caps text-outline uppercase">
              <th className="px-space-md py-space-sm font-semibold w-36">When</th>
              <th className="px-space-md py-space-sm font-semibold w-44">Type</th>
              <th className="px-space-md py-space-sm font-semibold">What happened</th>
              <th className="px-space-md py-space-sm font-semibold w-40">Who</th>
              {showIp && <th className="px-space-md py-space-sm font-semibold w-32">IP address</th>}
            </tr>
          </thead>
          <tbody className="font-body-sm text-body-sm text-on-surface">
            {entries.map((entry) => (
              <tr key={entry.id} className="border-b border-surface-variant last:border-b-0 align-top">
                <td className="px-space-md py-space-sm text-on-surface-variant whitespace-nowrap">
                  {formatTime(entry.created_at)}
                </td>
                <td className="px-space-md py-space-sm">
                  <span
                    className={`inline-block border rounded px-space-sm py-0.5 font-label-caps text-label-caps uppercase ${badgeClass(entry)}`}
                  >
                    {entry.action_label}
                  </span>
                </td>
                <td className="px-space-md py-space-sm">
                  {entry.description}
                  {entry.properties?.reason && (
                    <p className="text-on-surface-variant mt-0.5">Reason: {entry.properties.reason}</p>
                  )}
                </td>
                <td className="px-space-md py-space-sm text-on-surface-variant">
                  {entry.user ? (
                    <>
                      {entry.user.name}
                      <span className="block font-label-caps text-label-caps text-outline uppercase">
                        {entry.user.role}
                      </span>
                    </>
                  ) : (
                    'Unknown visitor'
                  )}
                </td>
                {showIp && (
                  <td className="px-space-md py-space-sm text-on-surface-variant">{entry.ip_address ?? 'n/a'}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </WideTable>
    </div>
  )
}
