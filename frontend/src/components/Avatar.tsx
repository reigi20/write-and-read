/**
 * FILE: components/Avatar.tsx - round profile picture. Falls back to the first letter of the name
 * when there is no picture or the link is broken.
 */
import { useState } from "react";

const SIZES = {
  sm: "h-8 w-8 text-sm",
  md: "h-10 w-10 text-base",
  lg: "h-20 w-20 text-3xl",
};

interface AvatarProps {
  name: string;
  url: string | null;
  size?: keyof typeof SIZES;
}

export default function Avatar({ name, url, size = "sm" }: AvatarProps) {
  const [broken, setBroken] = useState(false);
  const base = `${SIZES[size]} shrink-0 rounded-full`;

  if (url && !broken) {
    return <img src={url} alt="" loading="lazy" onError={() => setBroken(true)} className={`${base} object-cover`} />;
  }
  return (
    <span aria-hidden="true" className={`${base} flex items-center justify-center bg-slate-200 font-semibold text-slate-700`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}