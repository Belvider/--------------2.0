export default function LoadingProfile() {
  return (
    <div className="portal-workspace space-y-4 py-6" aria-label="Завантаження профілю" aria-busy="true">
      <div className="skeleton h-48 rounded-2xl sm:h-40" />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="skeleton h-80 rounded-[28px]" />
        <div className="skeleton h-80 rounded-[28px]" />
      </div>
      <div className="skeleton h-72 rounded-2xl" />
    </div>
  );
}
