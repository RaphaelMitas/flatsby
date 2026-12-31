export const home = {
  catLabel: "Flatsby cat",
  createGroup: "Create group",
  retry: "Retry",
  somethingWentWrong: "Something went wrong",
  greeting: {
    morning: "Morning, {name}.",
    afternoon: "Hi, {name}.",
    evening: "Evening, {name}.",
  },
  nothingToBuy: "Nothing to buy",
  open: "{count} open",
  itemsBought: "{count, plural, one {item bought} other {items bought}}",
  choresDone: "{count, plural, one {chore done} other {chores done}}",
  firstDay: {
    expenses: {
      title: "Nothing spent yet",
      body: "Your first expense shows up here, and from next month how it compares.",
    },
    shopping: {
      title: "Nothing bought yet",
      body: "Items you check off are counted here.",
    },
    calendar: {
      title: "No chores done yet",
      body: "Chores you tick off are counted here.",
    },
  },
  pace: {
    less: "<b>{amount} less</b> than this time in {month}",
    more: "<b>{amount} more</b> than this time in {month}",
    same: "<b>Same</b> as this time in {month}",
  },
  sentence: {
    turn: "{when, select, today {Your turn today} tomorrow {Your turn tomorrow} since {Your turn since {weekday}} still {Still your turn} other {Your turn on {weekday}}}: {things}.",
    day: "{when, select, today {Today} tomorrow {Tomorrow} since {Open since {weekday}} still {Still open} other {On {weekday}}}: {things}.",
    also: "Also: {things}.",
    freeDay: "Nothing on for you today.",
    freeWeek: "Your week is free.",
    at: "at",
    and: "and",
    more: "{count}\u00a0more",
    missing: "You need {things}.",
    nothingMissing: "Nothing is missing.",
    andMore: "And {count}\u00a0more.",
    missingOn: "On {list} you need {things}.",
    claimed: "Someone is already getting {things}.",
    allClaimed: "Someone is already getting everything on the lists.",
    failed: "Couldn't load: {what}.",
    moreLists:
      "And on {count, plural, one {one more list} other {# more lists}}.",
    firstDay:
      "Write down <list>what you need</list>, <calendar>what's coming up</calendar> and <expenses>what you pay</expenses>. Then every morning this page tells you what matters today.",
    spent:
      "In {month} <line></line> {who, select, alone {you''ve spent} other {your household has spent}} <b>{total}</b>{pace, select, more {, <b>{amount} more</b> than {when} {previousMonth}} less {, <b>{amount} less</b> than {when} {previousMonth}} same {, <b>the same</b> as {when} {previousMonth}} other {}}.",
    wholeMonth: "in",
    monthSoFar: "this time in",
    nothingSpent:
      "Nothing spent in {month} yet. {previousMonth} came to <b>{total}</b>.",
  },
  cat: {
    sitting: "You got this.",
    peeking: "Almost there.",
    asleep: "Five more minutes.",
    snore: "z",
  },
};
