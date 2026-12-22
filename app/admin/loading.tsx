export default function AdminLoading() {
  return (
    <div className="space-y-5" aria-label="Завантаження розділу керування" aria-busy="true">
      <div className="skeleton h-56 rounded-3xl" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map(index => <div className="skeleton h-28 rounded-2xl" key={index} />)}
      </div>
      <div className="skeleton h-80 rounded-3xl" />
    </div>
  );
}
