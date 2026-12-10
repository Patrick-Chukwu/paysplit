import { CheckIcon, CircleIcon } from "lucide-react";
import { PASSWORD_RULES } from "../schemas";

/**
 * The password rules, listed before the user types and ticked off as each is
 * met. Each rule says "met" or "not met" in text as well as with its icon, so
 * the state does not rely on colour.
 */
export function PasswordRules({ password }: { password: string }) {
  return (
    <ul aria-label="Password rules" className="flex flex-col gap-1.5 text-sm">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(password);
        return (
          <li key={rule.id} className={met ? "flex items-center gap-2 text-foreground" : "flex items-center gap-2 text-muted-foreground"}>
            {met ? (
              <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-success" strokeWidth={3} />
            ) : (
              <CircleIcon aria-hidden="true" className="size-4 shrink-0" />
            )}
            <span>
              {rule.label}
              <span className="sr-only">{met ? ", met" : ", not met"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
