import { useEffect } from "react";
import {
  markAndAdvance,
  markFocused,
  moveFocus,
  setFocus,
} from "../store/actions";
import { toast } from "pure-raw-ui";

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

      if (typing?.closest('[role="menu"],[role="dialog"]')) return;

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
          markAndAdvance("pick");
          toast({
            message: "marked the image as picked",
            type: "success",
            duration: 2000,
            position: "bottom-center",
          });

          break;
        case "x":
          markAndAdvance("reject");
          toast({
            message: "marked the image as rejected",
            type: "error",
            duration: 2000,
            position: "bottom-center",
          });
          break;
        case "u":
          markFocused(null);
          toast({
            message: "marked the image as unmarked",
            type: "success",
            duration: 2000,
            position: "bottom-center",
          });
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
