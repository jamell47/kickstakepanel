import { initials } from '@/lib/format';

export default function Avatar({ src, name, size = 36 }: { src?: string | null; name?: string | null; size?: number }) {
  if (src) {
    return (
      <img
        src={src}
        alt={name ?? 'avatar'}
        style={{ width: size, height: size }}
        className="rounded-full object-cover ring-2 ring-navy-700"
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size }}
      className="flex items-center justify-center rounded-full bg-gradient-to-br from-royal-500 to-navy-600 text-xs font-bold text-white ring-2 ring-navy-700"
    >
      {initials(name)}
    </div>
  );
}

