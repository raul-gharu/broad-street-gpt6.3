import type { Boss } from './districts.ts'

export type Speaker = Boss | 'kade' | 'ria'
type Chapter = {
  lead: string
  lines: [Speaker, string][]
  after: string
}

// Each beat belongs to a single gate. No UI markup, game state, or timed
// callbacks in this file: the stage and conversation can be tested separately.
export const script: Record<Boss, Chapter> = {
  ox: {
    lead: 'Someone’s chained the gym shut. Find Rook.',
    lines: [
      ['ox', 'Voss says the gym stays shut until you pay up.'],
      ['kade', 'We paid on Friday. Show me the book, Rook.'],
    ],
    after: 'A receipt in Rook’s pocket leads to the Bullring.',
  },
  razor: {
    lead: 'Track the collections. Follow the receipts.',
    lines: [
      ['razor', 'Every shop on this list paid twice. You think one book stops him?'],
      ['kade', 'No. But my sister runs the breakfast show.'],
    ],
    after: 'Switch gives up the address of a print shop in Digbeth.',
  },
  king: {
    lead: 'Find out who printed the second set of bills.',
    lines: [
      ['king', 'I print the bills. Chime keeps the real numbers.'],
      ['kade', 'Then you won’t mind if I give him a ring.'],
    ],
    after: 'The line goes quiet. Then Kade hears the High Street clock.',
  },
  chime: {
    lead: 'Get to Chime before the ledger disappears.',
    lines: [
      ['chime', 'Voss told me to burn the book. I made a copy.'],
      ['kade', 'Insurance?'],
      ['chime', 'My mum’s shop is on page one.'],
    ],
    after: 'Chime left his copy with Sable on Ladypool Road.',
  },
  sable: {
    lead: 'Earn Sable’s trust. Keep the traders safe.',
    lines: [
      ['sable', 'If that book goes on air, he’ll know who spoke.'],
      ['kade', 'Cover the names. All Ria needs is his signature.'],
      ['sable', 'You’ll have to get through me before I take that chance.'],
    ],
    after: 'Ria has the proof. Voss wants a word on Broad Street.',
  },
  voss: {
    lead: 'Keep Voss talking until the breakfast show goes live.',
    lines: [
      ['ria', 'Mic’s live, big brother. Just like we practised.'],
      ['voss', 'A second bill for every shop. My idea, my money. Who’s listening?'],
      ['kade', 'Morning, Birmingham. You heard the man.'],
    ],
    after: '05:12. The chains come off. First class is on the house.',
  },
}
