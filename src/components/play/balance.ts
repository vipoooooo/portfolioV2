import React from "react";

const START_CENTS = 150;
const MOST_CENTS = 9000;
/** Dollars added by each press in turn. */
const AMOUNTS = [1, 2, 5];

/** The mobile balance that two pieces on the table share. */
export const useBalance = () => {
  const [state, setState] = React.useState({ cents: START_CENTS, presses: 0 });
  const topUp = React.useCallback(
    () =>
      setState(({ cents, presses }) =>
        cents > MOST_CENTS
          ? { cents: START_CENTS, presses: 0 }
          : {
              cents: cents + AMOUNTS[presses % AMOUNTS.length] * 100,
              presses: presses + 1,
            }
      ),
    []
  );
  return {
    ...state,
    /** What the last press added, in dollars. */
    added: state.presses ? AMOUNTS[(state.presses - 1) % AMOUNTS.length] : 0,
    topUp,
  };
};

export const BalanceContext = React.createContext<ReturnType<typeof useBalance>>({
  cents: START_CENTS,
  presses: 0,
  added: 0,
  topUp: () => {},
});
