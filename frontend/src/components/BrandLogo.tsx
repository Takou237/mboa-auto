export function BrandLogo({
  slug,
  name,
  size = 'md',
}: {
  slug: string;
  name: string;
  size?: 'sm' | 'md';
}) {
  const dim = size === 'sm' ? 'h-7 w-7' : 'h-10 w-10';
  const src = `/brands/${slug}.svg`;

  return (
    <img
      src={src}
      alt={`${name} logo`}
      className={`${dim} object-contain`}
      onError={(e) => {
        // Fallback: replace with initial letter
        const target = e.currentTarget;
        const parent = target.parentElement;
        if (parent) {
          const span = document.createElement('span');
          span.className = `flex items-center justify-center rounded-full border border-[#353742] bg-[#25262E] font-extrabold text-white ${dim}`;
          span.textContent = name.charAt(0).toUpperCase();
          parent.replaceChild(span, target);
        }
      }}
    />
  );
}
