import React from 'react';

export const Avatar = React.memo(({ avatarId, className = "w-12 h-12", alt = "Avatar" }) => {
  if (!avatarId) {
    return (
      <div className={`${className} bg-slate-800 rounded-full flex items-center justify-center font-bold text-xs text-slate-400`}>
        ?
      </div>
    );
  }

  const url = `https://api.dicebear.com/7.x/avataaars/svg?seed=Avatar${avatarId}`;

  return (
    <img
      src={url}
      alt={alt}
      loading="eager"
      decoding="async"
      className={`${className} object-contain`}
    />
  );
});

Avatar.displayName = 'Avatar';
