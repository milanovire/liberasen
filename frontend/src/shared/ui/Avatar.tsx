import { useEffect, useState } from "react";
import { avatarUrl } from "../lib/avatar";
import defaultAvatar from "../images/avatar.png";
import "./Avatar.scss";

export const Avatar = ({
  userId,
  size = 40,
  className = "",
  cacheKey,
  src: srcOverride,
}: {
  userId: number | null | undefined;
  size?: number;
  className?: string;
  cacheKey?: string | number;
  src?: string | null;
}) => {
  const [failed, setFailed] = useState(false);
  const remoteSrc = avatarUrl(userId, cacheKey);
  const requestedSrc = srcOverride ?? remoteSrc;

  useEffect(() => {
    setFailed(false);
  }, [requestedSrc]);

  const src = failed || !requestedSrc ? defaultAvatar : requestedSrc;
  const isDefault = src === defaultAvatar;

  return (
    <img
      className={`avatar ${isDefault ? "avatar--default" : ""} ${className}`}
      src={src}
      alt="Avatar"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
};
