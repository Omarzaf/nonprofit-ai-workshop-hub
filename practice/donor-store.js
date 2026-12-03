const donorCases = [
      {
        id: 'FW-10249', disposition: 'remove', action: 'steward', source: 'match',
        evidence: {
          crm: 'FW-10249 shows $0 for 2026 in the CRM.',
          match: 'G-51986 matches FW-10249 and records a stock gift on October 29, 2026.',
          shares: 'The $2,500 value establishes a gift of 2,500 shares.'
        },
        reason: 'G-51986 matches FW-10249. A gift on October 29 makes this constituent ineligible for this win-back list.',
        detail: 'Cite the matching ID, date and method. Share count and security description are unknown. Dollar value alone cannot establish either.',
        handoff: 'Stewardship should reconcile the CRM and check the outstanding acknowledgment before taking any separate action.'
      },
      {
        id: 'FW-10001', disposition: 'keep', action: 'manager', source: 'coverage',
        evidence: {
          coverage: 'G-50004 matches FW-10001. The complete history has no 2026 gift and the CRM lists no contact restriction.',
          method: 'G-50004 was paid by check, which determines whether an email draft is eligible.',
          pending: 'The missing 2026 gift implies an unrecorded transaction.'
        },
        reason: 'The records agree. FW-10001 gave in 2025, has no newer gift in the complete matching ledger and meets the stated contact criteria.',
        detail: 'Use the matched ID, complete ledger coverage and contact fields together. The payment method does not decide outreach eligibility.',
        handoff: 'The fundraising manager can review a draft. No message is authorized by this rehearsal.'
      },
      {
        id: 'EX-C-17', disposition: 'hold', action: 'records', source: 'missing',
        evidence: {
          equal: 'The $40 amounts prove EX-G-81 belongs to EX-C-17.',
          zero: 'A blank import ID proves that EX-C-17 did not give in 2026.',
          missing: 'EX-G-81 has no constituent ID and the partial import cannot establish EX-C-17’s gift history.'
        },
        reason: 'A shared $40 value cannot identify the constituent. The incomplete history also prevents clearing the draft.',
        detail: 'Cite the missing constituent ID on EX-G-81 and the absent complete ledger. Both the match and the lack of a gift remain unresolved.',
        handoff: 'Ask the records lead for a reliable crosswalk and the full matching ledger before revisiting the draft.'
      }
    ];

const donorStorageKey = 'fernway.practice.donor-handoff.v1';
const donorDispositions = {keep: 'Keep for draft review', remove: 'Remove from this list', hold: 'Hold for verification'};
const donorOwners = {manager: 'Fundraising manager', steward: 'Stewardship', records: 'Records lead'};

function readDonorHandoff() {
  try {
    const data = JSON.parse(localStorage.getItem(donorStorageKey));
    if (!Array.isArray(data?.attempts) || data.attempts.length !== donorCases.length) return null;
    if (!Number.isInteger(data.current) || data.current < 0 || data.current >= donorCases.length) return null;
    const valid = data.attempts.every((entries, i) => Array.isArray(entries) && entries.every(entry =>
      entry && Object.hasOwn(donorDispositions, entry.disposition) && Object.hasOwn(donorOwners, entry.next)
      && Object.hasOwn(donorCases[i].evidence, entry.evidence) && typeof entry.note === 'string' && entry.note.length <= 600));
    return valid ? data : null;
  } catch {
    return null;
  }
}
