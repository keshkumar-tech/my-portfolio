import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard, Platform } from "react-native";

/** Live keyboard height — used to keep bottom sheets and forms above the keyboard. */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) =>
      setHeight(e.endCoordinates?.height ?? 0),
    );
    const hideSub = Keyboard.addListener(hideEvent, () => setHeight(0));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return height;
}

/** True while the given search text has a pending debounce. */
export function useSearchState(initial = "") {
  const [query, setQuery] = useState(initial);
  const reset = useCallback(() => setQuery(""), []);
  const inputRef = useRef<unknown>(null);
  return { query, setQuery, reset, inputRef };
}
