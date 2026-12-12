import { useState } from "react";
import { avatarUrl } from "../lib/avatar";
import defaultAvatar from "../images/avatar.png";
import "./Avatar.scss";

export const Avatar = ({
  userId,
  size = 40,
  className = "",
  cacheKey,
}: {
  userId: number | null | undefined;
  size?: number;
  className?: string;
  cacheKey?: string | number;
}) => {
  const [failed, setFailed] = useState(false);
  const src = avatarUrl(userId, cacheKey);

  return (
    <img
      className={`avatar ${className}`}
      src={failed || !src ? defaultAvatar : src}
      alt="Avatar"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
};
