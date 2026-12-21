import { useEffect } from "react";
import { markFocused, moveFocus, setFocus } from "../store/actions";

export function useCullKeys(columns: number) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // leave browser shortcusts (ctrl+p , cmd+x...)alone
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Don't steal keys while the user is typing somewhere.
      const typing = e.target as HTMLElement | null;

      if (
        typing &&
        (typing.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(typing.tagName))
      ) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case "arrowright":
          moveFocus(1);
          break;
        case "arrowleft":
          moveFocus(-1);
          break;
        case "arrowdown":
          moveFocus(columns);
          break;
        case "arrowup":
          moveFocus(-columns);
          break;
        case "home":
          setFocus(0);
          break;
        case "end":
          setFocus(Infinity);
          break;

        // mark then jump to the next photo (fast culling flow)
        case "p":
          markFocused("pick");
          moveFocus(1);
          break;
        case "x":
          markFocused("reject");
          moveFocus(1);
          break;
        case "u":
          markFocused(null);
          break;

        default:
          return;
      }
      //   stop the arrows from also scrolling the page
      e.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [columns]);
}
