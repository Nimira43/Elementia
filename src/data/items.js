// Things the party can carry. Weight is shared: each member adds to what the
// group can hold (Elder Scrolls style, kept simple for now).
export const CARRY_PER_MEMBER = 20

export const ITEMS = {
  herb: {
    name: 'Healing herb',
    plural: 'Healing herbs',
    weight: 0.1,
    heal: 0.5, // fraction of the target's maximum HP
    desc: 'Restores half of one person’s health.',
  },
}
