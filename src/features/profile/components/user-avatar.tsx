import { cn } from "@/lib/utils";

type UserAvatarProps = {
  firstName?: string;
  lastName?: string;
  imageUrl?: string | null;
  className?: string;
};

function initials(firstName = "", lastName = ""): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "?";
}

/**
 * The user's photo, or their initials when there is none. Decorative: the
 * name always appears next to it or in the control it sits in.
 */
export function UserAvatar({ firstName, lastName, imageUrl, className }: UserAvatarProps) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- the API's image host is not known, so next/image has no remote pattern for it.
      <img src={imageUrl} alt="" aria-hidden="true" className={cn("size-7 shrink-0 rounded-full object-cover", className)} />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn("flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-800", className)}
    >
      {initials(firstName, lastName)}
    </span>
  );
}
